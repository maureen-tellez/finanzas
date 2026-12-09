import { useState } from 'react'
import type { Calculo } from '../lib/calculo'
import type { Acciones } from '../lib/datos'
import type { Deuda, Fijo } from '../lib/tipos'
import { GASTOS } from '../lib/tipos'
import { money } from '../lib/fmt'

const SUGERENCIAS = ['Claude Pro', 'Google One 2 TB', 'CapCut', 'Amazon Prime', 'Spotify', 'Rappi']

type Props = { c: Calculo; fijos: Fijo[]; deudas: Deuda[]; acciones: Acciones; cargando: boolean; sinTabla: boolean }

export default function GastosFijos({ c, fijos, deudas, acciones, cargando, sinTabla }: Props) {
  const [editando, setEditando] = useState<Fijo | null>(null)
  const [nuevoNombre, setNuevoNombre] = useState<string | null>(null)
  const activos = fijos.filter(f => !f.cancelado_en)
  const cancelados = fijos.filter(f => f.cancelado_en)
  const total = activos.reduce((s, f) => s + f.monto, 0)
  const ahorro = cancelados.reduce((s, f) => s + f.monto, 0)
  const nombreTarjeta = (id: string | null) => id ? `💳 ${deudas.find(d => d.id === id)?.nombre ?? 'tarjeta'}` : 'Efectivo o débito'
  const sugeridas = SUGERENCIAS.filter(s => !fijos.some(f => f.nombre.toLowerCase() === s.toLowerCase()))
  const abrir = (nombre: string) => { setEditando(null); setNuevoNombre(nombre) }
  const cerrar = () => { setEditando(null); setNuevoNombre(null) }

  if (sinTabla) return (
    <>
      <h2>Gastos fijos del mes</h2>
      <div className="vacio">Para usar esta sección, corre el archivo <code>supabase/cambios/002_gastos_fijos.sql</code> en el SQL Editor de Supabase y recarga.</div>
    </>
  )

  return (
    <>
      <h2>Gastos fijos del mes</h2>
      <p className="mute">Tus suscripciones y cargos que se repiten. Se descuentan solos cada mes: no los registres también como gasto.</p>

      {!cargando && activos.length > 0 && (
        <div className="totalfijos">
          <div><div className="mute small">Al mes</div><div className="mediano">{money(total)}</div></div>
          <div><div className="mute small">De tu sueldo</div><div className="mediano">{c.inc ? Math.round(total / c.inc * 100) : 0}%</div></div>
          <div><div className="mute small">Al año</div><div className="mediano">{money(total * 12)}</div></div>
        </div>
      )}

      {cargando ? <div className="vacio">Cargando…</div> : activos.length ? (
        <ul className="fijos">
          {activos.map(f => (
            <li key={f.id}>
              <div>
                <div className="nombre">{f.nombre}</div>
                <div className="small mute">Día {f.dia} · {nombreTarjeta(f.deuda_id)} · {f.categoria}</div>
              </div>
              <div className="monto">{money(f.monto)}</div>
              <div className="acciones">
                <button className="link" onClick={() => { setNuevoNombre(null); setEditando(f) }}>Editar</button>
                <button className="link" onClick={() => acciones.cancelarFijo(f.id, true)}>Cancelé</button>
              </div>
            </li>
          ))}
        </ul>
      ) : <div className="vacio">Aún no tienes gastos fijos. Toca uno de abajo para agregarlo y ponerle su monto.</div>}

      {!cargando && sugeridas.length > 0 && (
        <div className="chips" aria-label="Agregar rápido">
          {sugeridas.map(s => <button key={s} className="chip" onClick={() => abrir(s)}>+ {s}</button>)}
          <button className="chip" onClick={() => abrir('')}>+ Otro</button>
        </div>
      )}
      {!cargando && !sugeridas.length && !editando && nuevoNombre === null && <button className="btn alt" onClick={() => abrir('')}>+ Agregar gasto fijo</button>}

      {(editando || nuevoNombre !== null) && (
        <FormFijo key={editando?.id ?? 'n-' + nuevoNombre} f={editando} nombreInicial={nuevoNombre ?? ''} deudas={deudas} acciones={acciones} listo={cerrar} />
      )}

      {cancelados.length > 0 && (
        <div className="cancelados">
          <h3>Canceladas 🎉 <span className="small mute">te ahorras {money(ahorro)} al mes · {money(ahorro * 12)} al año</span></h3>
          <ul className="fijos">
            {cancelados.map(f => (
              <li key={f.id} className="cancelado">
                <div><div className="nombre">{f.nombre}</div><div className="small mute">Cancelada</div></div>
                <div className="monto">{money(f.monto)}</div>
                <div className="acciones">
                  <button className="link" onClick={() => acciones.cancelarFijo(f.id, false)}>Reactivar</button>
                  <button className="link" onClick={() => acciones.borrarFijo(f.id)}>Quitar</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

function FormFijo({ f, nombreInicial, deudas, acciones, listo }: { f: Fijo | null; nombreInicial: string; deudas: Deuda[]; acciones: Acciones; listo: () => void }) {
  const [nombre, setNombre] = useState(f?.nombre ?? nombreInicial)
  const [monto, setMonto] = useState(f ? String(f.monto) : '')
  const [dia, setDia] = useState(f ? String(f.dia) : '')
  const [pagoCon, setPagoCon] = useState(f?.deuda_id ?? '')
  const [categoria, setCategoria] = useState(f?.categoria ?? 'Suscripciones')
  const [guardando, setGuardando] = useState(false)
  const [seguro, setSeguro] = useState(false)

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setGuardando(true)
    const ok = await acciones.guardarFijo({
      nombre: nombre.trim() || 'Gasto fijo', monto: Math.max(0, parseFloat(monto) || 0),
      dia: Math.min(31, Math.max(1, parseInt(dia) || 1)), categoria, deuda_id: pagoCon || null,
    }, f?.id)
    setGuardando(false)
    if (ok) listo()
  }

  return (
    <form className="card formfijo" onSubmit={guardar}>
      <h3>{f ? `Editar ${f.nombre}` : 'Nuevo gasto fijo'}</h3>
      <label htmlFor="fNombre">Nombre</label>
      <input id="fNombre" value={nombre} onChange={e => setNombre(e.target.value)} required autoFocus={!nombreInicial} />
      <div className="fila">
        <div><label htmlFor="fMonto">Cuánto al mes</label><input id="fMonto" type="number" inputMode="decimal" min="0" step="any" value={monto} onChange={e => setMonto(e.target.value)} required autoFocus={!!nombreInicial} /></div>
        <div><label htmlFor="fDia">Día que se cobra</label><input id="fDia" type="number" min="1" max="31" value={dia} onChange={e => setDia(e.target.value)} required /></div>
      </div>
      <label htmlFor="fPago">¿Con qué se paga?</label>
      <select id="fPago" value={pagoCon} onChange={e => setPagoCon(e.target.value)}>
        <option value="">Efectivo o débito</option>
        {deudas.filter(d => d.tipo === 'tarjeta').map(d => <option key={d.id} value={d.id}>Tarjeta de crédito: {d.nombre}</option>)}
      </select>
      {pagoCon && <p className="small aviso-suave">Cada mes se suma a lo que tienes que pagar de esa tarjeta.</p>}
      <label htmlFor="fCat">Categoría</label>
      <select id="fCat" value={categoria} onChange={e => setCategoria(e.target.value)}>
        {GASTOS.map(g => g[0]).filter(x => x !== 'Pago de deuda' && x !== 'Ahorro').map(x => <option key={x}>{x}</option>)}
      </select>
      <div className="botones">
        <button className="btn" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" className="btn alt" onClick={listo}>Cancelar</button>
        {f && <button type="button" className="btn alt peligro" onClick={async () => { if (!seguro) { setSeguro(true); return } if (await acciones.borrarFijo(f.id)) listo() }}>
          {seguro ? `Sí, quitar ${f.nombre}` : 'Quitar'}</button>}
      </div>
    </form>
  )
}
