import { useState } from 'react'
import type { Calculo, DeudaMes } from '../lib/calculo'
import type { Acciones, NuevaDeuda } from '../lib/datos'
import { money, hoy, sumar } from '../lib/fmt'

type Props = { c: Calculo; acciones: Acciones; cargando: boolean; hayDeudas: boolean }

export default function Tarjetas({ c, acciones, cargando, hayDeudas }: Props) {
  const tarjetas = c.deudas.filter(d => d.tipo === 'tarjeta')
  const [editando, setEditando] = useState<DeudaMes | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [cargandoSemilla, setCargandoSemilla] = useState(false)

  return (
    <>
      <h2>Mis tarjetas</h2>
      <p className="mute">Cuando abones, toca “Abonar”: baja el saldo y se llena la barrita del mes.</p>
      {!cargando && !hayDeudas && (
        <div className="card semilla">
          <h3>Cargar las deudas de tus capturas</h3>
          <p className="small mute">Plata ($9,154.81, mínimo $1,200 el día 15), Stori ($1,759.53, $310.70 el día 17), Klar (tu parte: $1,500, el día 28) y tu préstamo de $7,000 con sus 13 pagos quincenales. También pone tu ingreso fijo de $4,500.</p>
          <button className="btn acento" disabled={cargandoSemilla} onClick={async () => { setCargandoSemilla(true); await acciones.cargarMisDeudas(); setCargandoSemilla(false) }}>
            {cargandoSemilla ? 'Cargando…' : 'Cargar mis deudas'}
          </button>
        </div>
      )}
      {cargando ? <div className="vacio">Cargando…</div>
        : tarjetas.length ? <div className="tarjetas">{tarjetas.map(t => <Tarjeta key={t.id} t={t} acciones={acciones} editar={() => { setEditando(t); setAbierto(true) }} />)}</div>
        : hayDeudas ? <div className="vacio">Sin tarjetas registradas.</div> : null}

      <details className="agregar" open={abierto} onToggle={e => setAbierto((e.target as HTMLDetailsElement).open)}>
        <summary>{editando ? `Editar ${editando.nombre}` : '+ Agregar una deuda'}</summary>
        {abierto && <FormDeuda key={editando?.id ?? 'nueva'} d={editando} acciones={acciones} listo={() => { setEditando(null); setAbierto(false) }} />}
      </details>
    </>
  )
}

function Tarjeta({ t, acciones, editar }: { t: DeudaMes; acciones: Acciones; editar: () => void }) {
  const [abono, setAbono] = useState('')
  const [abonando, setAbonando] = useState(false)
  const pctMes = t.tocaMes ? Math.min(100, t.pagadoMes / t.tocaMes * 100) : 100
  const pctTotal = t.totalOriginal ? (1 - t.saldo / t.totalOriginal) * 100 : 0
  const urgente = t.dias !== null && t.dias <= 5 && t.falta > 0

  async function abonar(e: React.FormEvent) {
    e.preventDefault()
    const x = parseFloat(abono)
    if (!(x > 0)) return
    if (await acciones.agregarMov({ tipo: 'gasto', monto: x, categoria: 'Pago de deuda', nota: `Abono a ${t.nombre}`, fecha: hoy(), deuda_id: t.id, cuota_id: null })) { setAbono(''); setAbonando(false) }
  }

  return (
    <article className="card tarjeta">
      <div className="cabeza"><h3>{t.nombre}</h3><button className="link" onClick={editar}>Editar</button></div>
      <div className="mediano">{money(t.saldo)}</div>
      <div className="mute small">debes en total · {Math.round(pctTotal)}% pagado</div>
      <div className="mes">
        <div className="small">Este mes: {money(t.pagadoMes)} de {money(t.tocaMes)}</div>
        {t.comprasMes > 0 && <div className="small urgente">💳 Compraste {money(t.comprasMes)} con esta tarjeta este mes</div>}
        <div className="barrita chica"><div style={{ width: `${pctMes}%` }} /></div>
        <div className={`small ${urgente ? 'urgente' : 'mute'}`}>
          {t.saldo <= 0 ? '¡Liquidada! 🎉' : t.falta <= 0 ? 'Pago del mes cubierto ✓' : `Faltan ${money(t.falta)} · día ${t.dia_pago}${t.dias !== null ? (t.dias < 0 ? ' (ya pasó)' : t.dias === 0 ? ' (hoy)' : ` (en ${t.dias} ${t.dias === 1 ? 'día' : 'días'})`) : ''}`}
        </div>
      </div>
      {abonando ? (
        <form className="abono" onSubmit={abonar}>
          <label htmlFor={`ab-${t.id}`} className="sr">Monto del abono</label>
          <input id={`ab-${t.id}`} type="number" inputMode="decimal" min="0" step="any" value={abono} onChange={e => setAbono(e.target.value)} placeholder={t.falta > 0 ? String(Math.round(t.falta * 100) / 100) : ''} autoFocus required />
          <button className="btn">Guardar</button>
          <button type="button" className="btn alt" onClick={() => setAbonando(false)}>Cancelar</button>
        </form>
      ) : <button className="btn alt" onClick={() => setAbonando(true)}>Abonar</button>}
    </article>
  )
}

function FormDeuda({ d, acciones, listo }: { d: DeudaMes | null; acciones: Acciones; listo: () => void }) {
  const [tipo, setTipo] = useState<'tarjeta' | 'prestamo'>(d?.tipo ?? 'tarjeta')
  const [f, setF] = useState({
    nombre: d?.nombre ?? '', saldo: d ? String(d.saldo) : '', pago: d ? String(d.pago_mensual) : '', dia: d ? String(d.dia_pago) : '',
    interes: d?.interes ? String(d.interes) : '', cuota: '', nCuotas: '', primera: hoy(), frecuencia: 'quincenal',
  })
  const [guardando, setGuardando] = useState(false)
  const [seguro, setSeguro] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setGuardando(true)
    const base: NuevaDeuda = { nombre: f.nombre.trim() || 'Deuda', tipo, interes: parseFloat(f.interes) || 0, saldo: 0, saldo_original: 0, pago_mensual: 0, dia_pago: 1 }
    let ok: boolean
    if (tipo === 'tarjeta') {
      const saldo = parseFloat(f.saldo) || 0
      ok = await acciones.guardarDeuda({ ...base, saldo, saldo_original: Math.max(saldo, d?.saldo_original ?? 0), pago_mensual: parseFloat(f.pago) || 0, dia_pago: Math.min(31, Math.max(1, parseInt(f.dia) || 1)) }, d?.id)
    } else if (d) {
      ok = await acciones.guardarDeuda({ ...d, nombre: base.nombre, interes: base.interes }, d.id)
    } else {
      const n = Math.max(1, parseInt(f.nCuotas) || 1), monto = parseFloat(f.cuota) || 0
      const cuotas: [string, number][] = Array.from({ length: n }, (_, i) => [f.frecuencia === 'quincenal' ? sumar(f.primera, i * 15) : sumar(f.primera, 0, i), monto])
      ok = await acciones.guardarDeuda({ ...base, dia_pago: Number(f.primera.slice(8)) }, undefined, cuotas)
    }
    setGuardando(false)
    if (ok) listo()
  }

  return (
    <form className="card" onSubmit={guardar}>
      {!d && (
        <div className="tabs" role="group" aria-label="Tipo de deuda">
          <button type="button" aria-pressed={tipo === 'tarjeta'} onClick={() => setTipo('tarjeta')}>Tarjeta</button>
          <button type="button" aria-pressed={tipo === 'prestamo'} onClick={() => setTipo('prestamo')}>Préstamo con pagos fijos</button>
        </div>
      )}
      <label htmlFor="dNombre">Nombre</label>
      <input id="dNombre" value={f.nombre} onChange={set('nombre')} placeholder={tipo === 'tarjeta' ? 'p. ej. Tarjeta Nu' : 'p. ej. Préstamo de Coppel'} required />
      {tipo === 'tarjeta' ? (
        <div className="fila">
          <div><label htmlFor="dSaldo">Cuánto debo en total</label><input id="dSaldo" type="number" inputMode="decimal" min="0" step="any" value={f.saldo} onChange={set('saldo')} required /></div>
          <div><label htmlFor="dPago">Pago al mes</label><input id="dPago" type="number" inputMode="decimal" min="0" step="any" value={f.pago} onChange={set('pago')} required /></div>
          <div><label htmlFor="dDia">Día de pago</label><input id="dDia" type="number" min="1" max="31" value={f.dia} onChange={set('dia')} required /></div>
          <div><label htmlFor="dInt">Interés anual % (si sabes)</label><input id="dInt" type="number" inputMode="decimal" min="0" step="any" value={f.interes} onChange={set('interes')} /></div>
        </div>
      ) : d ? (
        <div><label htmlFor="dInt">Interés anual % (si sabes)</label><input id="dInt" type="number" inputMode="decimal" min="0" step="any" value={f.interes} onChange={set('interes')} />
          <p className="small mute">Los pagos de un préstamo se marcan arriba, con “Ya lo pagué”.</p></div>
      ) : (
        <div className="fila">
          <div><label htmlFor="dCuota">Monto de cada pago</label><input id="dCuota" type="number" inputMode="decimal" min="0" step="any" value={f.cuota} onChange={set('cuota')} required /></div>
          <div><label htmlFor="dN">Número de pagos</label><input id="dN" type="number" min="1" max="120" value={f.nCuotas} onChange={set('nCuotas')} required /></div>
          <div><label htmlFor="dPrimera">Fecha del primer pago</label><input id="dPrimera" type="date" value={f.primera} onChange={set('primera')} required /></div>
          <div><label htmlFor="dFrec">Cada cuándo</label><select id="dFrec" value={f.frecuencia} onChange={set('frecuencia')}><option value="quincenal">Cada quincena</option><option value="mensual">Cada mes</option></select></div>
        </div>
      )}
      <div className="botones">
        <button className="btn" disabled={guardando}>{guardando ? 'Guardando…' : d ? 'Guardar cambios' : 'Guardar deuda'}</button>
        {d && <button type="button" className="btn alt peligro" onClick={async () => { if (!seguro) { setSeguro(true); return } if (await acciones.borrarDeuda(d.id)) listo() }}>
          {seguro ? `Sí, borrar ${d.nombre} y sus pagos` : `Borrar ${d.nombre}`}</button>}
      </div>
    </form>
  )
}
