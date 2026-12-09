import { useState } from 'react'
import type { Calculo, DeudaMes } from '../lib/calculo'
import type { Acciones } from '../lib/datos'
import { money, fechaCorta, hoy } from '../lib/fmt'

export default function Prestamos({ c, acciones, cargando }: { c: Calculo; acciones: Acciones; cargando: boolean }) {
  const prestamos = c.deudas.filter(d => d.tipo === 'prestamo')
  return (
    <>
      <h2>Mis préstamos</h2>
      <p className="mute">Cada vez que pagues una quincena, toca “Ya lo pagué” y la barrita se va llenando.</p>
      {cargando ? <div className="vacio">Cargando…</div>
        : prestamos.length ? <div className="prestamos">{prestamos.map(p => <Prestamo key={p.id} p={p} acciones={acciones} />)}</div>
        : <div className="vacio">Aún no tienes préstamos registrados. Agrégalos abajo, en “Agregar una deuda”.</div>}
    </>
  )
}

function Prestamo({ p, acciones }: { p: DeudaMes; acciones: Acciones }) {
  const [verTodo, setVerTodo] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const total = p.cuotas.length
  const pagadas = p.cuotas.filter(c => c.pagada)
  const pagado = pagadas.reduce((s, c) => s + c.monto, 0)
  const pct = p.totalOriginal ? pagado / p.totalOriginal * 100 : 0
  const siguiente = p.cuotas.find(c => !c.pagada)
  const hoyS = hoy()
  const correr = async (f: () => Promise<boolean>) => { setOcupado(true); await f(); setOcupado(false) }

  return (
    <article className="card prestamo">
      <div className="cabeza">
        <h3>{p.nombre}</h3>
        <span className="pill">{pagadas.length} de {total} pagos</span>
      </div>
      <div className="cifras">
        <div><div className="mute small">Ya pagaste</div><div className="mediano">{money(pagado)}</div></div>
        <div className="der"><div className="mute small">Te falta</div><div className="mediano">{money(p.totalOriginal - pagado)}</div></div>
      </div>
      <div className="barrita" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.nombre}: ${Math.round(pct)}% pagado`}>
        <div style={{ width: `${pct}%` }} />
        {p.cuotas.slice(0, -1).map((_, i) => <span key={i} className="marca" style={{ left: `${p.cuotas.slice(0, i + 1).reduce((s, x) => s + x.monto, 0) / p.totalOriginal * 100}%` }} />)}
      </div>
      <div className="mute small">{Math.round(pct)}% pagado de {money(p.totalOriginal)} en total</div>

      {siguiente ? (
        <div className={`siguiente ${siguiente.fecha < hoyS ? 'vencida' : ''}`}>
          <div>
            <div className="small">{siguiente.fecha < hoyS ? 'Vencido' : 'Siguiente pago'} · {siguiente.numero} de {total}</div>
            <div className="mediano">{money(siguiente.monto)} <span className="small">el {fechaCorta(siguiente.fecha)}</span></div>
          </div>
          <button className="btn" disabled={ocupado} onClick={() => correr(() => acciones.pagarCuota(siguiente, p, total))}>Ya lo pagué ✓</button>
        </div>
      ) : <div className="siguiente listo"><div className="mediano">¡Préstamo liquidado! 🎉</div></div>}

      <button className="link" onClick={() => setVerTodo(v => !v)} aria-expanded={verTodo}>{verTodo ? 'Ocultar calendario' : 'Ver los ' + total + ' pagos'}</button>
      {verTodo && (
        <ol className="cuotas">
          {p.cuotas.map(c => (
            <li key={c.id} className={c.pagada ? 'pagada' : c.fecha < hoyS ? 'vencida' : ''}>
              <label>
                <input type="checkbox" checked={c.pagada} disabled={ocupado}
                  onChange={() => correr(() => c.pagada ? acciones.desmarcarCuota(c) : acciones.pagarCuota(c, p, total))} />
                <span>{c.numero}. {fechaCorta(c.fecha)}</span>
              </label>
              <span className="monto">{money(c.monto)}</span>
            </li>
          ))}
        </ol>
      )}
    </article>
  )
}
