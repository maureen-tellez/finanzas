import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { Datos, Deuda, Cuota, Movimiento, Ajustes, Fijo } from './tipos'
import { esCompraConTarjeta } from './tipos'
import { hoy } from './fmt'
import { TARJETAS, PRESTAMO, INGRESO_FIJO } from './semilla'

const VACIO: Datos = { deudas: [], cuotas: [], movs: [], ajustes: { ingreso_fijo: 0, colchon: 10 }, fijos: [] }
const num = (v: unknown) => Number(v) || 0

function sb() {
  if (!supabase) throw new Error('Falta configurar Supabase')
  return supabase
}
/** Lanza el error de Supabase para que la pantalla lo muestre. */
function ok<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message)
  return r.data
}

export type NuevoMov = Omit<Movimiento, 'id' | 'created_at'>
export type NuevaDeuda = Omit<Deuda, 'id'>

export function useDatos() {
  const [datos, setDatos] = useState<Datos>(VACIO)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    try {
      const s = sb()
      const [d, c, m, a, f] = await Promise.all([
        s.from('deudas').select('*').order('created_at'),
        s.from('cuotas').select('*').order('numero'),
        s.from('movimientos').select('*').order('fecha', { ascending: false }),
        s.from('ajustes').select('*').maybeSingle(),
        s.from('fijos').select('*').order('dia'),
      ])
      // Si aún no corres cambios/002_gastos_fijos.sql, la app sigue funcionando sin esa sección.
      const sinTablaFijos = !!f.error
      setDatos({
        deudas: (ok(d) ?? []).map((x: Deuda) => ({ ...x, saldo: num(x.saldo), saldo_original: num(x.saldo_original), pago_mensual: num(x.pago_mensual), interes: num(x.interes) })),
        cuotas: (ok(c) ?? []).map((x: Cuota) => ({ ...x, monto: num(x.monto) })),
        movs: (ok(m) ?? []).map((x: Movimiento) => ({ ...x, monto: num(x.monto) })),
        ajustes: a.data ? { ingreso_fijo: num(a.data.ingreso_fijo), colchon: num(a.data.colchon) } : VACIO.ajustes,
        fijos: sinTablaFijos ? [] : (f.data ?? []).map((x: Fijo) => ({ ...x, monto: num(x.monto) })),
        sinTablaFijos,
      })
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => { cargar() }, [cargar])

  /** Corre una acción y vuelve a leer todo. Devuelve false si falló. */
  const hacer = useCallback(async (f: () => Promise<void>) => {
    try { await f(); await cargar(); return true }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); return false }
  }, [cargar])

  const deudaDe = (id: string | null) => datos.deudas.find(d => d.id === id)

  const acciones = {
    agregarMov: (m: NuevoMov) => hacer(async () => {
      ok(await sb().from('movimientos').insert(m))
      const d = deudaDe(m.deuda_id)
      if (d && d.tipo === 'tarjeta' && m.tipo === 'gasto') {
        // Compra con tarjeta: debes más. Abono: debes menos.
        const saldo = esCompraConTarjeta(m) ? d.saldo + m.monto : Math.max(0, d.saldo - m.monto)
        ok(await sb().from('deudas').update({ saldo, saldo_original: Math.max(d.saldo_original, saldo) }).eq('id', d.id))
      }
      if (m.cuota_id) ok(await sb().from('cuotas').update({ pagada: true, pagada_en: m.fecha }).eq('id', m.cuota_id))
    }),
    borrarMov: (m: Movimiento) => hacer(async () => {
      ok(await sb().from('movimientos').delete().eq('id', m.id))
      const d = deudaDe(m.deuda_id)
      if (d && d.tipo === 'tarjeta' && m.tipo === 'gasto') {
        if (esCompraConTarjeta(m)) {
          const saldo = Math.max(0, d.saldo - m.monto)
          ok(await sb().from('deudas').update({ saldo, saldo_original: Math.max(saldo, d.saldo_original - m.monto) }).eq('id', d.id))
        } else ok(await sb().from('deudas').update({ saldo: d.saldo + m.monto }).eq('id', d.id))
      }
      if (m.cuota_id) ok(await sb().from('cuotas').update({ pagada: false, pagada_en: null }).eq('id', m.cuota_id))
    }),
    /** “Ya lo pagué” en una cuota: registra el pago como gasto y llena la barrita. */
    pagarCuota: (c: Cuota, deuda: Deuda, total: number) => hacer(async () => {
      ok(await sb().from('movimientos').insert({ tipo: 'gasto', monto: c.monto, categoria: 'Pago de deuda', nota: `${deuda.nombre} · pago ${c.numero} de ${total}`, fecha: hoy(), deuda_id: deuda.id, cuota_id: c.id }))
      ok(await sb().from('cuotas').update({ pagada: true, pagada_en: hoy() }).eq('id', c.id))
    }),
    desmarcarCuota: (c: Cuota) => hacer(async () => {
      ok(await sb().from('movimientos').delete().eq('cuota_id', c.id))
      ok(await sb().from('cuotas').update({ pagada: false, pagada_en: null }).eq('id', c.id))
    }),
    guardarDeuda: (d: NuevaDeuda, id?: string, cuotas?: [string, number][]) => hacer(async () => {
      if (id) { ok(await sb().from('deudas').update(d).eq('id', id)); return }
      const nueva = ok(await sb().from('deudas').insert(d).select('id').single()) as { id: string }
      if (cuotas?.length) ok(await sb().from('cuotas').insert(cuotas.map(([fecha, monto], i) => ({ deuda_id: nueva.id, numero: i + 1, fecha, monto }))))
    }),
    guardarFijo: (f: Omit<Fijo, 'id' | 'inicio' | 'cancelado_en'>, id?: string) => hacer(async () => {
      if (id) ok(await sb().from('fijos').update(f).eq('id', id))
      else ok(await sb().from('fijos').insert(f))
    }),
    cancelarFijo: (id: string, cancelado: boolean) => hacer(async () => {
      ok(await sb().from('fijos').update({ cancelado_en: cancelado ? hoy() : null }).eq('id', id))
    }),
    borrarFijo: (id: string) => hacer(async () => { ok(await sb().from('fijos').delete().eq('id', id)) }),
    borrarDeuda: (id: string) => hacer(async () => { ok(await sb().from('deudas').delete().eq('id', id)) }),
    guardarAjustes: (a: Ajustes) => hacer(async () => {
      const { data } = await sb().auth.getUser()
      ok(await sb().from('ajustes').upsert({ user_id: data.user?.id, ...a }))
    }),
    cargarMisDeudas: () => hacer(async () => {
      for (const t of TARJETAS) ok(await sb().from('deudas').insert({ ...t, tipo: 'tarjeta', saldo_original: t.saldo, interes: 0 }))
      const p = ok(await sb().from('deudas').insert({ nombre: PRESTAMO.nombre, tipo: 'prestamo', saldo: 0, saldo_original: 0, pago_mensual: 0, dia_pago: 14, interes: 0 }).select('id').single()) as { id: string }
      ok(await sb().from('cuotas').insert(PRESTAMO.cuotas.map(([fecha, monto], i) => ({ deuda_id: p.id, numero: i + 1, fecha, monto }))))
      const { data } = await sb().auth.getUser()
      if (!datos.ajustes.ingreso_fijo) ok(await sb().from('ajustes').upsert({ user_id: data.user?.id, ingreso_fijo: INGRESO_FIJO, colchon: datos.ajustes.colchon }))
    }),
  }

  return { datos, cargando, error, setError, acciones }
}
export type Acciones = ReturnType<typeof useDatos>['acciones']
