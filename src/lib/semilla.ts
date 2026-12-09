/** Las deudas de diciembre 2026, de las capturas de pantalla. Se cargan con un botón, una sola vez. */
export const TARJETAS = [
  { nombre: 'Plata (tarjeta)', saldo: 9154.81, pago_mensual: 1200, dia_pago: 15 },
  { nombre: 'Stori Card', saldo: 1759.53, pago_mensual: 310.7, dia_pago: 17 },
  { nombre: 'Klar (mi parte)', saldo: 1500, pago_mensual: 1500, dia_pago: 28 },
]
export const PRESTAMO = {
  nombre: 'Préstamo de $7,000',
  cuotas: [
    ['2026-12-14', 492.99], ['2026-12-29', 1522.92], ['2027-01-14', 1380.82], ['2027-01-29', 1380.82],
    ['2027-02-15', 1380.82], ['2027-03-01', 1380.82], ['2027-03-15', 1380.82], ['2027-03-29', 1380.82],
    ['2027-04-14', 1380.82], ['2027-04-29', 1380.78], ['2027-05-14', 887.83], ['2027-05-31', 887.83],
    ['2027-06-14', 887.87],
  ] as [string, number][],
}
export const INGRESO_FIJO = 4500
