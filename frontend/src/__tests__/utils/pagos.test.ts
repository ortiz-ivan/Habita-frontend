import { describe, it, expect } from 'vitest'
import { groupPagos } from '../../utils/pagos'
import type { PagoRead } from '../../types/api'

function makePago(overrides: Partial<PagoRead>): PagoRead {
  return {
    id: 1,
    contrato: { id: 73, inquilino_nombre: 'Núñez, Valentina', habitacion_numero: '314', monto_mensual: 600000 },
    monto: 600000,
    fecha_vencimiento: '2026-07-07',
    fecha_pago: '2026-07-07',
    metodo_pago: 'efectivo',
    estado: 'por_vencer',
    tipo: 'alquiler',
    observacion: '',
    ...overrides,
  }
}

describe('groupPagos', () => {
  it('groups an alquiler and garantia pago with the same contrato and fecha_vencimiento into a combo', () => {
    const alquiler = makePago({ id: 427, tipo: 'alquiler', monto: 600000 })
    const garantia  = makePago({ id: 425, tipo: 'garantia', monto: 300000, observacion: 'Garantía — Cuota 1/2' })

    const items = groupPagos([garantia, alquiler])

    expect(items).toEqual([
      { kind: 'combo', alquiler, garantia },
    ])
  })

  it('leaves pagos ungrouped when fecha_vencimiento differs', () => {
    const alquiler = makePago({ id: 427, tipo: 'alquiler', fecha_vencimiento: '2026-07-07' })
    const garantia  = makePago({ id: 425, tipo: 'garantia', fecha_vencimiento: '2026-07-10' })

    const items = groupPagos([alquiler, garantia])

    expect(items).toEqual([
      { kind: 'single', pago: alquiler },
      { kind: 'single', pago: garantia },
    ])
  })

  it('leaves pagos ungrouped when they belong to different contratos', () => {
    const alquiler = makePago({ id: 427, tipo: 'alquiler', contrato: { id: 73, inquilino_nombre: 'A', habitacion_numero: '1', monto_mensual: 1 } })
    const garantia  = makePago({ id: 425, tipo: 'garantia', contrato: { id: 99, inquilino_nombre: 'B', habitacion_numero: '2', monto_mensual: 1 } })

    const items = groupPagos([alquiler, garantia])

    expect(items).toEqual([
      { kind: 'single', pago: alquiler },
      { kind: 'single', pago: garantia },
    ])
  })

  it('leaves a lone garantia pago (no matching alquiler) ungrouped', () => {
    const garantia = makePago({ id: 425, tipo: 'garantia' })
    expect(groupPagos([garantia])).toEqual([{ kind: 'single', pago: garantia }])
  })

  it('leaves an already-paid pair grouped so both remain visible together', () => {
    const alquiler = makePago({ id: 427, tipo: 'alquiler', estado: 'pagado' })
    const garantia  = makePago({ id: 425, tipo: 'garantia', estado: 'pagado' })
    expect(groupPagos([alquiler, garantia])).toEqual([{ kind: 'combo', alquiler, garantia }])
  })

  it('does not group two garantia pagos together (no partner tipo)', () => {
    const g1 = makePago({ id: 1, tipo: 'garantia' })
    const g2 = makePago({ id: 2, tipo: 'garantia' })
    expect(groupPagos([g1, g2])).toEqual([
      { kind: 'single', pago: g1 },
      { kind: 'single', pago: g2 },
    ])
  })
})
