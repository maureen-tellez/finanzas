export type Deuda = {
  id: string
  nombre: string
  tipo: 'tarjeta' | 'prestamo'
  saldo: number
  saldo_original: number
  pago_mensual: number
  dia_pago: number
  interes: number
}
export type Cuota = { id: string; deuda_id: string; numero: number; fecha: string; monto: number; pagada: boolean; pagada_en: string | null }
export type Movimiento = {
  id: string
  tipo: 'ingreso' | 'gasto'
  monto: number
  categoria: string
  nota: string
  fecha: string
  deuda_id: string | null
  cuota_id: string | null
  created_at: string
}
export type Ajustes = { ingreso_fijo: number; colchon: number }
export type Fijo = {
  id: string
  nombre: string
  monto: number
  dia: number
  categoria: string
  deuda_id: string | null // null = efectivo o débito
  inicio: string
  cancelado_en: string | null
}
export type Datos = { deudas: Deuda[]; cuotas: Cuota[]; movs: Movimiento[]; ajustes: Ajustes; fijos: Fijo[]; sinTablaFijos?: boolean }

export type Grupo = 'nec' | 'gusto' | 'deuda' | 'ahorro'
export const GASTOS: [string, Grupo][] = [
  ['Renta / vivienda', 'nec'], ['Súper / comida', 'nec'], ['Transporte', 'nec'], ['Luz, agua, internet, cel', 'nec'],
  ['Salud', 'nec'], ['Escuela / hijos', 'nec'],
  ['Restaurantes / comida fuera', 'gusto'], ['Ropa y cosas', 'gusto'], ['Salidas / entretenimiento', 'gusto'],
  ['Antojos', 'gusto'], ['Suscripciones', 'gusto'], ['Otro gusto', 'gusto'],
  ['Pago de deuda', 'deuda'], ['Ahorro', 'ahorro'],
]
export const INGRESOS = ['Ingreso extra', 'Sueldo', 'Otro ingreso']
/** Gasto hecho con tarjeta (no es abono): sube lo que debes en esa tarjeta, no sale efectivo. */
export const esCompraConTarjeta = (m: { tipo: string; categoria: string; deuda_id: string | null; cuota_id: string | null }) =>
  m.tipo === 'gasto' && !!m.deuda_id && !m.cuota_id && m.categoria !== 'Pago de deuda'
export const grupoDe = (c: string): Grupo => (GASTOS.find(g => g[0] === c) || ['', 'gusto'])[1]
