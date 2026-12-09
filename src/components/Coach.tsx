import { consejos, type Calculo } from '../lib/calculo'
import { money } from '../lib/fmt'

export default function Coach({ c, cargando }: { c: Calculo; cargando: boolean }) {
  const lista = cargando ? [] : consejos(c, money)
  return (
    <>
      <h2>Lo que te diría tu coach</h2>
      <p className="mute">Se actualiza con cada cosa que registras.</p>
      {cargando ? <div className="vacio">Cargando…</div> :
        <ul className="consejos">{lista.map((t, i) => <li key={i} className={t.tono}>{t.texto}</li>)}</ul>}
    </>
  )
}
