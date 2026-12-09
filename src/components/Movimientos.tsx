import { useEffect, useRef, useState } from 'react'
import type { Movimiento, Deuda } from '../lib/tipos'
import { esCompraConTarjeta } from '../lib/tipos'
import type { Acciones } from '../lib/datos'
import { money, fechaCorta } from '../lib/fmt'

export default function Movimientos({ movs, deudas, acciones, cargando }: { movs: Movimiento[]; deudas: Deuda[]; acciones: Acciones; cargando: boolean }) {
  const nombre = (id: string | null) => deudas.find(d => d.id === id)?.nombre ?? 'tarjeta'
  const [q, setQ] = useState('')
  const [borrado, setBorrado] = useState<Movimiento | null>(null)
  const timer = useRef<number>(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const lista = movs
    .filter(m => !q || `${m.categoria} ${m.nota}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.created_at.localeCompare(a.created_at))

  async function borrar(m: Movimiento) {
    if (await acciones.borrarMov(m)) {
      setBorrado(m)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setBorrado(null), 6000)
    }
  }
  async function deshacer() {
    if (!borrado) return
    const { id: _id, created_at: _c, ...resto } = borrado
    setBorrado(null)
    await acciones.agregarMov(resto)
  }

  return (
    <div>
      <div className="cabeza">
        <h2>Movimientos del mes</h2>
        <input className="buscar" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar…" aria-label="Buscar movimientos" />
      </div>
      {cargando ? <div className="vacio">Cargando…</div> : lista.length ? (
        <ul className="movs">
          {lista.map(m => (
            <li key={m.id}>
              <div><div>{m.nota || m.categoria}</div><div className="small mute">{fechaCorta(m.fecha)} · {m.categoria}{esCompraConTarjeta(m) && <span className="pill tarjeta-pill">💳 {nombre(m.deuda_id)}</span>}</div></div>
              <div className={`monto ${m.tipo === 'ingreso' ? 'entra' : ''}`}>{m.tipo === 'ingreso' ? '+' : '−'}{money(m.monto)}</div>
              <button className="x" onClick={() => borrar(m)} aria-label={`Borrar ${m.nota || m.categoria}`}>×</button>
            </li>
          ))}
        </ul>
      ) : <div className="vacio">{q ? 'Nada coincide con tu búsqueda.' : 'Aún no hay movimientos este mes. Tu ingreso fijo ya cuenta; registra aquí tus gastos.'}</div>}
      {borrado && <div className="toast" role="status">Movimiento borrado <button onClick={deshacer}>Deshacer</button></div>}
    </div>
  )
}
