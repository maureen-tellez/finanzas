import { useMemo, useState } from 'react'
import { useDatos } from '../lib/datos'
import { calcular } from '../lib/calculo'
import { money, nombreMes } from '../lib/fmt'
import { supabase } from '../lib/supabase'
import Resumen from './Resumen'
import PuedoGastar from './PuedoGastar'
import Coach from './Coach'
import Prestamos from './Prestamos'
import GastosFijos from './GastosFijos'
import Tarjetas from './Tarjetas'
import Registrar from './Registrar'
import Movimientos from './Movimientos'
import Regla from './Regla'
import Leccion from './Leccion'

export default function Finanzas() {
  const { datos, cargando, error, setError, acciones } = useDatos()
  const n = new Date()
  const [mes, setMes] = useState({ y: n.getFullYear(), m: n.getMonth() })
  const c = useMemo(() => calcular(datos, mes.y, mes.m), [datos, mes])
  const cHoy = useMemo(() => calcular(datos, n.getFullYear(), n.getMonth()), [datos]) // eslint-disable-line
  const mover = (d: number) => setMes(({ y, m }) => { const x = new Date(y, m + d, 1); return { y: x.getFullYear(), m: x.getMonth() } })

  return (
    <>
      <header className="top band"><div className="wrap">
        <div className="barra">
          <h1>Mis finanzas</h1>
          <div className="mnav">
            <button onClick={() => mover(-1)} aria-label="Mes anterior">‹</button>
            <span>{nombreMes(mes.y, mes.m)}</span>
            <button onClick={() => mover(1)} aria-label="Mes siguiente">›</button>
          </div>
        </div>
        {error && <p className="aviso" role="alert">Algo falló: {error} <button onClick={() => setError('')}>Cerrar</button></p>}
        <div className="registrar-top">
          <Registrar deudas={datos.deudas} cuotas={datos.cuotas} acciones={acciones} />
        </div>
        <div className="hero">
          <Resumen c={c} />
          <PuedoGastar c={cHoy} />
        </div>
      </div></header>

      <section className="band"><div className="wrap">
        <Tarjetas c={c} acciones={acciones} cargando={cargando} hayDeudas={datos.deudas.length > 0} />
      </div></section>

      <section className="band lav"><div className="wrap">
        <Prestamos c={c} acciones={acciones} cargando={cargando} />
      </div></section>

      <section className="band"><div className="wrap">
        <GastosFijos c={c} fijos={datos.fijos} deudas={datos.deudas} acciones={acciones} cargando={cargando} sinTabla={!!datos.sinTablaFijos} />
      </div></section>

      <section className="band"><div className="wrap">
        <Coach c={c} cargando={cargando} />
      </div></section>

      <section className="band crema"><div className="wrap">
        <Movimientos movs={c.movs} deudas={datos.deudas} acciones={acciones} cargando={cargando} />
      </div></section>

      <section className="band"><div className="wrap">
        <Regla c={c} ajustes={datos.ajustes} acciones={acciones} />
      </div></section>

      <section className="band crema"><div className="wrap">
        <Leccion />
        <p className="mute small pie">
          Debes en total {money(c.deben)}. Tus datos viven en tu Supabase y solo tú los ves.{' '}
          <button className="link" onClick={() => supabase?.auth.signOut()}>Cerrar sesión</button>
        </p>
      </div></section>
    </>
  )
}
