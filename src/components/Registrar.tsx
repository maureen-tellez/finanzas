import { useState } from 'react'
import type { Deuda } from '../lib/tipos'
import { GASTOS, INGRESOS } from '../lib/tipos'
import type { Acciones } from '../lib/datos'
import { hoy } from '../lib/fmt'

export default function Registrar({ deudas, acciones }: { deudas: Deuda[]; acciones: Acciones }) {
  const [tipo, setTipo] = useState<'gasto' | 'ingreso'>('gasto')
  const [monto, setMonto] = useState('')
  const [fecha, setFecha] = useState(hoy())
  const [cat, setCat] = useState(GASTOS[1][0])
  const [deuda, setDeuda] = useState('')
  const [nota, setNota] = useState('')
  const [msg, setMsg] = useState('')
  const tarjetas = deudas.filter(d => d.tipo === 'tarjeta' && d.saldo > 0)

  const cambiarTipo = (t: 'gasto' | 'ingreso') => { setTipo(t); setCat(t === 'gasto' ? GASTOS[1][0] : INGRESOS[0]); setMsg('') }

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    const x = parseFloat(monto)
    if (!(x > 0)) { setMsg('Escribe un monto mayor a cero.'); return }
    const deudaId = tipo === 'gasto' && cat === 'Pago de deuda' ? (deuda || tarjetas[0]?.id || null) : null
    const ok = await acciones.agregarMov({ tipo, monto: x, categoria: cat, nota: nota.trim(), fecha: fecha || hoy(), deuda_id: deudaId, cuota_id: null })
    if (ok) { setMonto(''); setNota(''); setMsg('Guardado ✓') }
  }

  return (
    <form className="card" onSubmit={guardar}>
      <h2>Registrar</h2>
      <div className="tabs" role="group" aria-label="Tipo de movimiento">
        <button type="button" aria-pressed={tipo === 'gasto'} onClick={() => cambiarTipo('gasto')}>Gasto</button>
        <button type="button" aria-pressed={tipo === 'ingreso'} onClick={() => cambiarTipo('ingreso')}>Ingreso extra</button>
      </div>
      <div className="fila">
        <div><label htmlFor="rMonto">Monto</label><input id="rMonto" type="number" inputMode="decimal" min="0" step="any" value={monto} onChange={e => setMonto(e.target.value)} required /></div>
        <div><label htmlFor="rFecha">Fecha</label><input id="rFecha" type="date" value={fecha} onChange={e => setFecha(e.target.value)} required /></div>
      </div>
      <label htmlFor="rCat">Categoría</label>
      <select id="rCat" value={cat} onChange={e => setCat(e.target.value)}>
        {(tipo === 'gasto' ? GASTOS.map(g => g[0]) : INGRESOS).map(c => <option key={c}>{c}</option>)}
      </select>
      {tipo === 'gasto' && cat === 'Pago de deuda' && (
        <>
          <label htmlFor="rDeuda">¿A qué tarjeta?</label>
          <select id="rDeuda" value={deuda} onChange={e => setDeuda(e.target.value)}>
            {tarjetas.length ? tarjetas.map(d => <option key={d.id} value={d.id}>{d.nombre}</option>) : <option value="">(sin tarjetas)</option>}
          </select>
          <p className="small mute">Los pagos de préstamos se marcan en “Mis préstamos” con “Ya lo pagué”.</p>
        </>
      )}
      {tipo === 'ingreso' && <p className="small mute">Tu ingreso fijo ya se suma solo cada mes. Aquí registra solo lo extra.</p>}
      <label htmlFor="rNota">Nota (opcional)</label>
      <input id="rNota" value={nota} onChange={e => setNota(e.target.value)} placeholder="p. ej. súper de la semana" />
      <button className="btn">{tipo === 'gasto' ? 'Guardar gasto' : 'Guardar ingreso'}</button>
      <p className="small mute" aria-live="polite">{msg}</p>
    </form>
  )
}
