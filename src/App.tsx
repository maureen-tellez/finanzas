import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import Login from './components/Login'
import Finanzas from './components/Finanzas'

export default function App() {
  const [sesion, setSesion] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) return (
    <main className="centro"><div className="card">
      <h1>Falta un paso</h1>
      <p>La app no encuentra tu proyecto de Supabase. Copia <code>.env.example</code> como <code>.env.local</code> (o pon las variables en Vercel) y vuelve a cargar. Los pasos están en el README.</p>
    </div></main>
  )
  if (sesion === undefined) return <main className="centro"><p className="mute">Cargando…</p></main>
  if (!sesion) return <Login />
  return <Finanzas />
}
