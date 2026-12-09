const fmt = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 2 })
export const money = (n: number) => fmt.format(Math.round((n || 0) * 100) / 100)

const pad = (n: number) => String(n).padStart(2, '0')
/** Fecha local YYYY-MM-DD (nunca toISOString, que usa UTC). */
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const hoy = () => ymd(new Date())
export const mesKey = (y: number, m: number) => `${y}-${pad(m + 1)}`
export const nombreMes = (y: number, m: number) => {
  const t = new Date(y, m, 1).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}
/** "14 dic" a partir de YYYY-MM-DD, sin pasar por UTC. */
export const fechaCorta = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }).replace('.', '')
}
/** Suma días/meses a una fecha YYYY-MM-DD. */
export const sumar = (s: string, dias: number, meses = 0) => {
  const [y, m, d] = s.split('-').map(Number)
  return ymd(new Date(y, m - 1 + meses, d + dias))
}
