import { useState } from 'react'
import { LECCIONES } from '../lib/lecciones'

export default function Leccion() {
  const [i, setI] = useState(() => Math.floor(Date.now() / 6048e5) % LECCIONES.length)
  const [titulo, texto] = LECCIONES[i]
  return (
    <>
      <h2>Lección de la semana</h2>
      <div className="leccion"><h3>{titulo}</h3><p>{texto}</p></div>
      <button className="btn alt" onClick={() => setI((i + 1) % LECCIONES.length)}>Siguiente lección</button>
    </>
  )
}
