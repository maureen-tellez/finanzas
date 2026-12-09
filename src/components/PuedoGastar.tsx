import { useState } from 'react'
import { puedoGastar, type Calculo, type Veredicto } from '../lib/calculo'
import { money } from '../lib/fmt'

export default function PuedoGastar({ c }: { c: Calculo }) {
  const [monto, setMonto] = useState('')
  const [tipo, setTipo] = useState<'gusto' | 'nec'>('gusto')
  const [v, setV] = useState<Veredicto | null>(null)

  function revisar(e: React.FormEvent) {
    e.preventDefault()
    const x = parseFloat(monto)
    if (x > 0) setV(puedoGastar(c, x, tipo, money))
  }

  return (
    <div className="card">
      <h2>¿Puedo gastar?</h2>
      <p className="mute small">Antes de comprar, pregúntame aquí.</p>
      <form onSubmit={revisar}>
        <div className="fila">
          <div><label htmlFor="pgMonto">¿Cuánto?</label>
            <input id="pgMonto" type="number" inputMode="decimal" min="0" step="any" value={monto} onChange={e => { setMonto(e.target.value); setV(null) }} required /></div>
          <div><label htmlFor="pgTipo">¿Qué tipo de gasto?</label>
            <select id="pgTipo" value={tipo} onChange={e => { setTipo(e.target.value as 'gusto' | 'nec'); setV(null) }}>
              <option value="gusto">Gusto (lo quiero)</option><option value="nec">Necesidad (lo necesito)</option>
            </select></div>
        </div>
        <button className="btn">Revisar</button>
      </form>
      {v && <div className={`veredicto v-${v.clase}`} aria-live="polite"><div className="palabra">{v.palabra}</div><p>{v.porque}</p></div>}
    </div>
  )
}
