import type { PagoRead } from '../types/api'

export type PagoDisplayItem =
  | { kind: 'single'; pago: PagoRead }
  | { kind: 'combo'; alquiler: PagoRead; garantia: PagoRead }

const keyOf = (p: PagoRead) => `${p.contrato?.id}|${p.fecha_vencimiento}`

/**
 * Agrupa en una sola tarjeta el pago de alquiler y la cuota de garantía
 * que vencen el mismo día para el mismo contrato, para evitar que el
 * cliente pague uno y pase por alto el otro.
 */
export function groupPagos(pagos: PagoRead[]): PagoDisplayItem[] {
  const alquilerByKey = new Map<string, PagoRead>()
  const garantiaByKey = new Map<string, PagoRead>()
  for (const p of pagos) {
    if (p.tipo === 'alquiler') alquilerByKey.set(keyOf(p), p)
    if (p.tipo === 'garantia') garantiaByKey.set(keyOf(p), p)
  }

  const used = new Set<number>()
  const items: PagoDisplayItem[] = []

  for (const p of pagos) {
    if (used.has(p.id)) continue

    const partner = p.tipo === 'alquiler'
      ? garantiaByKey.get(keyOf(p))
      : p.tipo === 'garantia'
        ? alquilerByKey.get(keyOf(p))
        : undefined

    if (partner && !used.has(partner.id) && partner.id !== p.id) {
      used.add(p.id)
      used.add(partner.id)
      items.push(p.tipo === 'alquiler'
        ? { kind: 'combo', alquiler: p, garantia: partner }
        : { kind: 'combo', alquiler: partner, garantia: p })
      continue
    }

    used.add(p.id)
    items.push({ kind: 'single', pago: p })
  }

  return items
}
