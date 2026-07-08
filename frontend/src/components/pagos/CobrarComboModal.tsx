import { useState } from 'react'
import type { PagoRead, MetodoPago } from '../../types/api'
import { formatGs, formatDate } from '../../utils/format'
import { Modal } from '../ui/Modal'
import { DatePickerInput } from '../ui/DatePickerInput'
import { FormField, FormSection, SelectInput } from '../ui/ModalParts'
import { Button } from '../ui/Button'

interface CobrarComboModalProps {
  alquiler: PagoRead | null
  garantia: PagoRead | null
  onConfirm: (data: { fecha_pago: string; metodo_pago: MetodoPago }) => void
  onCancel: () => void
  isLoading?: boolean
  apiError?: string
}

export function CobrarComboModal({ alquiler, garantia, onConfirm, onCancel, isLoading, apiError }: CobrarComboModalProps) {
  const today = new Date().toISOString().slice(0, 10)
  const [fechaPago, setFechaPago] = useState(today)
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('efectivo')

  if (!alquiler || !garantia) return null
  const total = alquiler.monto + garantia.monto

  return (
    <Modal isOpen title="Registrar cobro" onClose={onCancel} size="lg">
      <div className="flex flex-col gap-6">
        <FormSection label="Detalle">
          <div className="flex flex-col gap-2 text-[13px]">
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--color-stone-text)' }}>Alquiler</span>
              <span className="font-medium text-fg">{formatGs(alquiler.monto)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ color: 'var(--color-stone-text)' }}>{garantia.observacion || 'Garantía'}</span>
              <span className="font-medium text-fg">{formatGs(garantia.monto)}</span>
            </div>
            <div className="flex items-center justify-between pt-2 font-bold text-fg" style={{ borderTop: '1px solid var(--color-border)' }}>
              <span>Total</span>
              <span>{formatGs(total)}</span>
            </div>
            <p className="text-[12px]" style={{ color: 'var(--color-stone-text)' }}>Vence {formatDate(alquiler.fecha_vencimiento)}</p>
          </div>
        </FormSection>

        <FormSection label="Cobro">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Fecha de pago">
              <DatePickerInput value={fechaPago} onChange={setFechaPago} />
            </FormField>
            <FormField label="Método de pago">
              <SelectInput value={metodoPago} onChange={(e) => setMetodoPago(e.target.value as MetodoPago)}>
                <option value="efectivo">Efectivo</option>
                <option value="transferencia">Transferencia</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="qr">QR</option>
              </SelectInput>
            </FormField>
          </div>
        </FormSection>

        {apiError && (
          <p
            className="text-[13px] font-medium px-3 py-2 rounded-lg"
            style={{ color: 'var(--color-red-text)', backgroundColor: 'var(--color-red-bg)', border: '1px solid var(--color-red-border)' }}
          >
            {apiError}
          </p>
        )}

        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
          <Button
            type="button"
            disabled={isLoading}
            onClick={() => onConfirm({ fecha_pago: fechaPago, metodo_pago: metodoPago })}
          >
            {isLoading ? 'Guardando...' : 'Confirmar cobro'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
