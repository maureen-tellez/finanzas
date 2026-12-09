import type { Calculo } from '../lib/calculo'
import { money } from '../lib/fmt'

export default function Resumen({ c }: { c: Calculo }) {
  const partes: [string, number, string][] = [
    ['Gastado', c.out, 'var(--gastado)'],
    ['Gastos fijos', c.fijosEfectivo, 'var(--fijos)'],
    ['Por pagar de deudas', c.pendiente, 'var(--lav)'],
    ['Colchón (ahorro)', c.colchon, 'var(--colchon)'],
    ['Libre', Math.max(0, c.libre), 'var(--crema)'],
  ]
  const total = Math.max(c.inc, partes.reduce((s, p) => s + p[1], 0)) || 1
  const nota = c.inc === 0 ? 'Pon tu ingreso para calcularlo.'
    : c.libre < 0 ? 'No alcanza para todo lo comprometido. Hoy no es día de gustos.'
    : 'Ya descontado lo que debes pagar y tu colchón de ahorro.'
  return (
    <div>
      <div className="suave">Libre de verdad para gastar este mes</div>
      <div className={`grande ${c.libre < 0 ? 'rojo' : ''}`}>{c.libre < 0 ? '−' + money(-c.libre) : money(c.libre)}</div>
      <div className="suave small">{nota}</div>
      <div className="sobre" aria-hidden="true">
        {partes.map(p => <div key={p[0]} style={{ width: `${p[1] / total * 100}%`, background: p[2] }} />)}
      </div>
      <div className="leyenda">
        <div><span><i style={{ background: 'transparent', border: '2px solid var(--crema)' }} />Entró</span><b>{money(c.inc)}</b></div>
        {partes.map(p => <div key={p[0]}><span><i style={{ background: p[2] }} />{p[0]}</span><b>{money(p[1])}</b></div>)}
        {c.conTarjeta > 0 && <div><span>💳 Comprado con tarjeta <small>(ya va en “por pagar”)</small></span><b>{money(c.conTarjeta)}</b></div>}
      </div>
    </div>
  )
}
