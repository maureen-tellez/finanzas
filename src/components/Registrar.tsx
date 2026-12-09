import { useState } from 'react'
import type { Deuda, Cuota } from '../lib/tipos'
import { GASTOS, INGRESOS } from '../lib/tipos'
import type { Acciones } from '../lib/datos'
import { hoy, money, fechaCorta } from '../lib/fmt'

type Tipo = 'gasto' | 'ingreso' | 'tarjeta'

export default function Registrar({ deudas, cuotas, acciones }: { deudas: Deuda[]; cuotas: Cuota[]; acciones: Acciones }) {
  const [tipo, setTipo] = useState<Tipo>('gasto')
  const [monto, setMonto] = useState('')
  const [fecha, setFecha] = useState(hoy())
  const [cat, setCat] = useState(GASTOS[1][0])
  const [deudaId, setDeudaId] = useState('')
  const [nota, setNota] = useState('')
  const [pagoCon, setPagoCon] = useState('') // '' = efectivo o débito; si no, id de la tarjeta
  const [msg, setMsg] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Tarjetas con saldo y préstamos con algún pago pendiente.
  const opciones = deudas
    .map(d => {
      const mias = cuotas.filter(c => c.deuda_id === d.id).sort((a, b) => a.numero - b.numero)
      return { d, siguiente: mias.find(c => !c.pagada), total: mias.length }
    })
    .filter(o => o.d.tipo === 'tarjeta' ? o.d.saldo > 0 : !!o.siguiente)
  const elegida = opciones.find(o => o.d.id === deudaId) ?? opciones[0]
  const esPrestamo = elegida?.d.tipo === 'prestamo'

  const cambiarTipo = (t: Tipo) => { setTipo(t); setCat(t === 'ingreso' ? INGRESOS[0] : GASTOS[1][0]); setMsg('') }

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    let ok = false
    setGuardando(true)
    if (tipo === 'tarjeta') {
      if (!elegida) { setGuardando(false); return }
      if (esPrestamo && elegida.siguiente) {
        ok = await acciones.pagarCuota(elegida.siguiente, elegida.d, elegida.total)
      } else {
        const x = parseFloat(monto)
        if (!(x > 0)) { setMsg('Escribe un monto mayor a cero.'); setGuardando(false); return }
        ok = await acciones.agregarMov({ tipo: 'gasto', monto: x, categoria: 'Pago de deuda', nota: nota.trim() || `Abono a ${elegida.d.nombre}`, fecha: fecha || hoy(), deuda_id: elegida.d.id, cuota_id: null })
      }
    } else {
      const x = parseFloat(monto)
      if (!(x > 0)) { setMsg('Escribe un monto mayor a cero.'); setGuardando(false); return }
      const tarjeta = tipo === 'gasto' && deudas.some(d => d.id === pagoCon && d.tipo === 'tarjeta') ? pagoCon : null
      ok = await acciones.agregarMov({ tipo, monto: x, categoria: cat, nota: nota.trim(), fecha: fecha || hoy(), deuda_id: tarjeta, cuota_id: null })
    }
    setGuardando(false)
    if (ok) { setMonto(''); setNota(''); setMsg('Guardado ✓') }
  }

  const boton = tipo === 'gasto' ? 'Guardar gasto' : tipo === 'ingreso' ? 'Guardar ingreso' : esPrestamo ? 'Ya lo pagué ✓' : 'Guardar abono'

  return (
    <form className="card" onSubmit={guardar}>
      <h2>Registrar</h2>
      <div className="tabs" role="group" aria-label="Tipo de movimiento">
        <button type="button" aria-pressed={tipo === 'gasto'} onClick={() => cambiarTipo('gasto')}>Gasto</button>
        <button type="button" aria-pressed={tipo === 'tarjeta'} onClick={() => cambiarTipo('tarjeta')}>Pago a tarjeta</button>
        <button type="button" aria-pressed={tipo === 'ingreso'} onClick={() => cambiarTipo('ingreso')}>Ingreso</button>
      </div>

      {tipo === 'tarjeta' && (
        <>
          <label htmlFor="rTarjeta">Tarjeta o préstamo</label>
          <select id="rTarjeta" value={elegida?.d.id ?? ''} onChange={e => { setDeudaId(e.target.value); setMsg('') }}>
            {opciones.length
              ? opciones.map(o => <option key={o.d.id} value={o.d.id}>{o.d.tipo === 'prestamo' ? `${o.d.nombre} — pago ${o.siguiente?.numero} de ${o.total}` : `${o.d.nombre} — debes ${money(o.d.saldo)}`}</option>)
              : <option value="">(no tienes deudas pendientes)</option>}
          </select>
        </>
      )}

      {tipo === 'tarjeta' && esPrestamo && elegida?.siguiente ? (
        <p className="pagocuota">Pago {elegida.siguiente.numero} de {elegida.total}: <b>{money(elegida.siguiente.monto)}</b> del {fechaCorta(elegida.siguiente.fecha)}. Al guardar se marca como pagado y se llena la barrita.</p>
      ) : (
        <div className="fila">
          <div><label htmlFor="rMonto">Monto</label><input id="rMonto" type="number" inputMode="decimal" min="0" step="any" value={monto} onChange={e => setMonto(e.target.value)} required /></div>
          <div><label htmlFor="rFecha">Fecha</label><input id="rFecha" type="date" value={fecha} onChange={e => setFecha(e.target.value)} required /></div>
        </div>
      )}

      {tipo !== 'tarjeta' && (
        <>
          <label htmlFor="rCat">Categoría</label>
          <select id="rCat" value={cat} onChange={e => setCat(e.target.value)}>
            {(tipo === 'gasto' ? GASTOS.map(g => g[0]).filter(c => c !== 'Pago de deuda') : INGRESOS).map(c => <option key={c}>{c}</option>)}
          </select>
        </>
      )}
      {tipo === 'gasto' && (
        <>
          <label htmlFor="rPagoCon">¿Cómo pagaste?</label>
          <select id="rPagoCon" value={pagoCon} onChange={e => setPagoCon(e.target.value)}>
            <option value="">Efectivo o débito</option>
            {deudas.filter(d => d.tipo === 'tarjeta').map(d => <option key={d.id} value={d.id}>Tarjeta de crédito: {d.nombre}</option>)}
          </select>
          {pagoCon && <p className="small aviso-suave">Con tarjeta no sale dinero hoy, pero lo debes: se suma al saldo de {deudas.find(d => d.id === pagoCon)?.nombre} y a lo que tienes que pagar este mes.</p>}
        </>
      )}
      {tipo === 'ingreso' && <p className="small mute">Tu ingreso fijo ya se suma solo cada mes. Aquí registra solo lo extra.</p>}

      {!(tipo === 'tarjeta' && esPrestamo) && (
        <>
          <label htmlFor="rNota">Nota (opcional)</label>
          <input id="rNota" value={nota} onChange={e => setNota(e.target.value)} placeholder={tipo === 'tarjeta' ? 'p. ej. pago del mínimo' : 'p. ej. súper de la semana'} />
        </>
      )}
      <button className="btn" disabled={guardando || (tipo === 'tarjeta' && !opciones.length)}>{guardando ? 'Guardando…' : boton}</button>
      <p className="small mute" aria-live="polite">{msg}</p>
    </form>
  )
}
