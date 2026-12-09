import { useEffect, useState } from 'react'
import type { Calculo } from '../lib/calculo'
import type { Ajustes } from '../lib/tipos'
import type { Acciones } from '../lib/datos'

export default function Regla({ c, ajustes, acciones }: { c: Calculo; ajustes: Ajustes; acciones: Acciones }) {
  const filas: [string, number, number, string][] = [
    ['Necesidades', c.g.nec, 50, 'var(--gastado)'],
    ['Gustos', c.g.gusto, 30, 'var(--lav-fuerte)'],
    ['Ahorro y deudas', c.g.ahorro + c.g.deuda, 20, 'var(--olivo)'],
  ]
  const [fijo, setFijo] = useState(String(ajustes.ingreso_fijo || ''))
  const [colchon, setColchon] = useState(String(ajustes.colchon))
  useEffect(() => { setFijo(String(ajustes.ingreso_fijo || '')); setColchon(String(ajustes.colchon)) }, [ajustes])
  const guardar = () => {
    const nuevo = { ingreso_fijo: Math.max(0, parseFloat(fijo) || 0), colchon: Math.min(50, Math.max(0, parseFloat(colchon) || 0)) }
    if (nuevo.ingreso_fijo !== ajustes.ingreso_fijo || nuevo.colchon !== ajustes.colchon) acciones.guardarAjustes(nuevo)
  }

  return (
    <div className="dos">
      <div>
        <h2>Regla 50/30/20</h2>
        <p className="mute">De lo que te entra: ~50% necesidades, máximo 30% gustos, al menos 20% ahorro y deudas. La rayita es la meta.</p>
        {filas.map(([n, v, meta, color]) => {
          const p = c.inc ? v / c.inc * 100 : 0
          return (
            <div className="regla" key={n}>
              <span>{n}</span>
              <div className="pista"><div style={{ width: `${Math.min(100, p)}%`, background: color }} /><i style={{ left: `${meta}%` }} /></div>
              <span className="monto">{Math.round(p)}%</span>
            </div>
          )
        })}
      </div>
      <div className="card">
        <h2>Ajustes</h2>
        <label htmlFor="aFijo">Ingreso fijo al mes</label>
        <input id="aFijo" type="number" inputMode="decimal" min="0" step="any" value={fijo} onChange={e => setFijo(e.target.value)} onBlur={guardar} />
        <p className="small mute">Se suma solo cada mes. Lo extra regístralo como “Ingreso extra”.</p>
        <label htmlFor="aColchon">Colchón de ahorro (% de tus ingresos)</label>
        <input id="aColchon" type="number" min="0" max="50" step="1" value={colchon} onChange={e => setColchon(e.target.value)} onBlur={guardar} />
      </div>
    </div>
  )
}
