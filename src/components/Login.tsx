import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [entrando, setEntrando] = useState(false)

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    setEntrando(true); setError('')
    const { error } = await supabase!.auth.signInWithPassword({ email: correo.trim(), password: clave })
    if (error) setError('No pudimos entrar con ese correo y contraseña. Revísalos e inténtalo otra vez.')
    setEntrando(false)
  }

  return (
    <main className="centro">
      <form className="card login" onSubmit={entrar}>
        <h1>Mis finanzas</h1>
        <p className="mute">Entra con tu cuenta.</p>
        <label htmlFor="correo">Correo</label>
        <input id="correo" type="email" autoComplete="email" value={correo} onChange={e => setCorreo(e.target.value)} required />
        <label htmlFor="clave">Contraseña</label>
        <input id="clave" type="password" autoComplete="current-password" value={clave} onChange={e => setClave(e.target.value)} required />
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={entrando}>{entrando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  )
}
