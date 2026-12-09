import type { Datos, Deuda, Cuota } from './tipos'
import { grupoDe, esCompraConTarjeta } from './tipos'
import { mesKey, hoy } from './fmt'

export type DeudaMes = Deuda & {
  pagadoMes: number   // lo que abonaste este mes
  comprasMes: number  // lo que compraste con esta tarjeta este mes
  tocaMes: number     // lo que te toca pagar este mes
  falta: number       // lo que falta pagar este mes
  dia: number | null  // día del siguiente pago pendiente del mes
  dias: number | null // días que faltan (solo en el mes actual)
  saldoHoy: number    // préstamos: suma de cuotas sin pagar
  totalOriginal: number
  cuotas: Cuota[]
  vencidas: Cuota[]
}

export function calcular(d: Datos, y: number, m: number) {
  const mk = mesKey(y, m)
  const now = new Date()
  const actual = y === now.getFullYear() && m === now.getMonth()
  const hoyS = hoy()
  const movs = d.movs.filter(x => x.fecha.slice(0, 7) === mk)

  let inc = d.ajustes.ingreso_fijo || 0
  let out = 0, conTarjeta = 0
  const g = { nec: 0, gusto: 0, deuda: 0, ahorro: 0 }
  for (const x of movs) {
    if (x.tipo === 'ingreso') inc += x.monto
    else if (esCompraConTarjeta(x)) { conTarjeta += x.monto; g[grupoDe(x.categoria)] += x.monto }
    else { out += x.monto; g[grupoDe(x.categoria)] += x.monto }
  }

  // Gastos fijos que tocan este mes: ya empezaron y no se cancelaron antes del día de cobro.
  const fijos = d.fijos.filter(f => {
    const cobro = `${mk}-${String(f.dia).padStart(2, '0')}`
    return f.inicio.slice(0, 7) <= mk && (!f.cancelado_en || f.cancelado_en > cobro)
  })
  let fijosEfectivo = 0
  for (const f of fijos) {
    g[grupoDe(f.categoria)] += f.monto
    if (!f.deuda_id) fijosEfectivo += f.monto
  }
  const fijosTotal = fijos.reduce((s, f) => s + f.monto, 0)

  const deudas: DeudaMes[] = d.deudas.map(de => {
    const deEsta = movs.filter(x => x.deuda_id === de.id && x.tipo === 'gasto')
    const pagadoMes = deEsta.filter(x => !esCompraConTarjeta(x)).reduce((s, x) => s + x.monto, 0)
    // Lo que compraste con la tarjeta este mes también se tiene que pagar (si no, genera intereses).
    // Los gastos fijos cargados a esta tarjeta no están en su saldo guardado: se suman aparte.
    const fijosTarjeta = fijos.filter(f => f.deuda_id === de.id).reduce((s, f) => s + f.monto, 0)
    const comprasMes = deEsta.filter(esCompraConTarjeta).reduce((s, x) => s + x.monto, 0) + fijosTarjeta
    const cuotas = d.cuotas.filter(c => c.deuda_id === de.id).sort((a, b) => a.numero - b.numero)
    let tocaMes: number, falta: number, dia: number | null, saldoHoy: number, totalOriginal: number
    let vencidas: Cuota[] = []
    if (de.tipo === 'prestamo') {
      const enMes = cuotas.filter(c => c.fecha.slice(0, 7) === mk)
      tocaMes = enMes.reduce((s, c) => s + c.monto, 0)
      // En el mes actual, una cuota vencida de antes también cuenta como pendiente.
      vencidas = actual ? cuotas.filter(c => !c.pagada && c.fecha < hoyS) : []
      const pend = enMes.filter(c => !c.pagada)
      const extra = vencidas.filter(c => c.fecha.slice(0, 7) !== mk)
      falta = pend.reduce((s, c) => s + c.monto, 0) + extra.reduce((s, c) => s + c.monto, 0)
      dia = pend.length ? Number(pend[0].fecha.slice(8)) : null
      saldoHoy = cuotas.filter(c => !c.pagada).reduce((s, c) => s + c.monto, 0)
      totalOriginal = cuotas.reduce((s, c) => s + c.monto, 0)
    } else {
      tocaMes = Math.min(de.pago_mensual + comprasMes, de.saldo + pagadoMes + fijosTarjeta)
      falta = Math.max(0, tocaMes - pagadoMes)
      if (falta < 0.5) falta = 0
      dia = falta > 0 ? de.dia_pago : null
      saldoHoy = de.saldo
      totalOriginal = Math.max(de.saldo_original, de.saldo)
    }
    const dias = actual && dia !== null ? dia - now.getDate() : null
    return { ...de, pagadoMes, comprasMes, tocaMes, falta, dia, dias, saldoHoy, totalOriginal, cuotas, vencidas }
  })

  const pendiente = deudas.reduce((s, x) => s + x.falta, 0)
  const colchon = Math.max(0, inc * (d.ajustes.colchon || 0) / 100 - g.ahorro)
  const libre = inc - out - fijosEfectivo - pendiente - colchon
  const pagosDeudaMes = deudas.reduce((s, x) => s + x.tocaMes, 0)
  const deben = deudas.reduce((s, x) => s + x.saldoHoy, 0)
  return { movs, inc, out, fijos, fijosEfectivo, fijosTotal, conTarjeta, g, deudas, pendiente, colchon, libre, pagosDeudaMes, deben, actual }
}
export type Calculo = ReturnType<typeof calcular>

export type Consejo = { tono: 'mal' | 'ojo' | 'bien'; texto: string }

export function consejos(c: Calculo, money: (n: number) => string): Consejo[] {
  const t: Consejo[] = []
  if (c.inc === 0) t.push({ tono: 'ojo', texto: 'Aún no hay ingresos este mes. Pon tu ingreso fijo abajo, en “Ajustes”, o registra lo que te entró.' })
  const sinGustos = c.inc - c.out - c.fijosEfectivo - c.pendiente
  if (c.inc > 0 && c.fijosTotal / c.inc > 0.15) t.push({ tono: 'ojo', texto: `Tus gastos fijos (suscripciones) suman ${money(c.fijosTotal)} al mes: el ${Math.round(c.fijosTotal / c.inc * 100)}% de tus ingresos, ${money(c.fijosTotal * 12)} al año. Revisa si todas valen lo que cuestan.` })
  if (c.inc > 0 && c.out > c.inc) t.push({ tono: 'mal', texto: `Este mes ya gastaste ${money(c.out - c.inc)} más de lo que te entró. Hoy no toca gastar en gustos: solo lo indispensable.` })
  else if (c.inc > 0 && sinGustos < 0) t.push({ tono: 'mal', texto: `Aunque no gastaras nada más, a tus ingresos de este mes les faltan ${money(-sinGustos)} para cubrir todos tus pagos. Hoy no toca ningún gusto: busca un ingreso extra o habla con quien te prestó antes de la fecha.` })
  else if (c.inc > 0 && c.libre < 0) t.push({ tono: 'ojo', texto: 'Tus pagos sí alcanzan, pero no queda para tu colchón de ahorro. Cuida cada peso que queda.' })

  if (c.conTarjeta > 0) {
    const cuales = c.deudas.filter(d => d.comprasMes > 0).map(d => `${d.nombre} (${money(d.comprasMes)})`).join(', ')
    t.push({ tono: 'mal', texto: `Este mes compraste ${money(c.conTarjeta)} con tarjeta: ${cuales}. Eso no es dinero gratis: ya lo sumé a lo que tienes que pagar. Mientras tengas deudas, mejor paga en efectivo o débito.` })
  }
  for (const d of c.deudas) {
    for (const v of d.vencidas) t.push({ tono: 'mal', texto: `El pago ${v.numero} de ${d.nombre} (${money(v.monto)}) ya venció. Págalo lo antes posible y márcalo con “Ya lo pagué”.` })
    if (d.falta <= 0 || d.dias === null || d.vencidas.length) continue
    if (d.dias < 0) t.push({ tono: 'mal', texto: `Tu pago de ${d.nombre} (${money(d.falta)}) ya pasó su fecha. Págalo lo antes posible: cada día atrasado suma intereses.` })
    else if (d.dias <= 5) t.push({ tono: 'ojo', texto: `Tu pago de ${d.nombre} vence ${d.dias === 0 ? 'hoy' : `en ${d.dias} ${d.dias === 1 ? 'día' : 'días'}`}. Apártalo ya, antes de que se te vaya en otra cosa.` })
  }
  if (c.inc > 0 && c.pagosDeudaMes / c.inc > 0.4) t.push({ tono: 'mal', texto: `Los pagos de tus deudas este mes (${money(c.pagosDeudaMes)}) se comen el ${Math.round(c.pagosDeudaMes / c.inc * 100)}% de tus ingresos. Lo sano es menos de 30–40%. Mientras sea así: cero compras a crédito y cero préstamos nuevos.` })
  if (c.inc > 0 && c.g.gusto / c.inc > 0.3) t.push({ tono: 'ojo', texto: `Los gustos ya son el ${Math.round(c.g.gusto / c.inc * 100)}% de tus ingresos (la meta es máximo 30%). Lo que queda del mes, bájale.` })
  if (c.inc > 0 && c.deben > c.inc * 3) t.push({ tono: 'ojo', texto: `Debes en total ${money(c.deben)}, más de ${Math.floor(c.deben / c.inc)} meses de tus ingresos. La prioridad es no sumar deuda nueva.` })
  const conInteres = c.deudas.filter(d => d.saldoHoy > 0 && d.interes > 0).sort((a, b) => b.interes - a.interes)
  if (conInteres.length && c.libre > 0) t.push({ tono: 'bien', texto: `Si te sobra algo, abónalo a ${conInteres[0].nombre} (${conInteres[0].interes}% anual, la que más rápido crece).` })
  if (c.inc > 0 && c.g.ahorro === 0 && c.libre >= 0) t.push({ tono: 'ojo', texto: 'Todavía no apartas nada para ti este mes. Aunque sean $100, regístralo como “Ahorro”: el hábito importa más que la cantidad.' })
  if (c.inc > 0 && !t.some(x => x.tono !== 'bien')) t.push({ tono: 'bien', texto: `Vas bien: pagos cubiertos y ${money(c.libre)} libres. Puedes darte un gusto sin culpa, dentro de eso.` })
  return t
}

export type Veredicto = { clase: 'si' | 'piensalo' | 'no'; palabra: string; porque: string }

export function puedoGastar(c: Calculo, x: number, tipo: 'gusto' | 'nec', money: (n: number) => string): Veredicto {
  const despues = c.libre - x
  const pend = c.deudas.filter(d => d.falta > 0).sort((a, b) => (a.dia ?? 99) - (b.dia ?? 99))
  if (c.inc === 0) return { clase: 'piensalo', palabra: 'Aún no sé', porque: 'Primero pon tu ingreso del mes; sin eso no puedo saber si alcanza.' }
  if (despues < 0) {
    const porque = pend.length
      ? `Si lo compras te faltarían ${money(-despues)}, y todavía tienes que pagar ${money(c.pendiente)} (${pend.map(d => `${d.nombre}${d.dia ? `, día ${d.dia}` : ''}`).join('; ')}). Primero cumple con eso.`
      : `Te pasarías ${money(-despues)} de lo que tienes libre este mes. ${tipo === 'nec' ? 'Si de verdad lo necesitas, busca la opción más barata o espera a tu siguiente ingreso.' : 'Déjalo para el próximo mes.'}`
    return { clase: 'no', palabra: 'No', porque }
  }
  const pasaGustos = tipo === 'gusto' && (c.g.gusto + x) / c.inc > 0.3
  if (x > c.libre * 0.5 || pasaGustos) {
    return { clase: 'piensalo', palabra: 'Piénsalo', porque: `Sí alcanza, pero te comerías el ${Math.round(x / c.libre * 100)}% de lo que te queda libre (te quedarían ${money(despues)}).${pasaGustos ? ' Además tus gustos pasarían del 30% de tus ingresos.' : ''} Espera 24 horas y, si lo sigues queriendo, adelante.` }
  }
  return { clase: 'si', palabra: 'Sí', porque: `Alcanza: te quedarían ${money(despues)} libres, con tus pagos ya apartados.` }
}
