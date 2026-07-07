import { useState, useRef, useEffect, useMemo } from 'react'
import type { KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { inputClass } from './ModalParts'
import { useDebounce } from '../../hooks/ui/useDebounce'

export interface ComboboxOption {
  value: number | string
  label: string
  searchText?: string
}

interface ComboboxInputProps {
  options: ComboboxOption[]
  value: number | string | undefined | null
  onChange: (value: number | string | undefined) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  loading?: boolean
  disabled?: boolean
}

const DROPDOWN_MAX_H = 260

interface Pos {
  left: number
  width: number
  top?: number
  bottom?: number
}

const DIACRITICS_RE = new RegExp('[\\u0300-\\u036f]', 'g')

const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(DIACRITICS_RE, '')

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none shrink-0 transition-transform"
      style={{ color: 'var(--color-stone-text)', transform: open ? 'translateY(-50%) rotate(180deg)' : 'translateY(-50%)' }}
      xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
    </svg>
  )
}

export function ComboboxInput({
  options,
  value,
  onChange,
  placeholder = 'Seleccionar...',
  searchPlaceholder = 'Buscar...',
  emptyText = 'Sin resultados',
  loading = false,
  disabled = false,
}: ComboboxInputProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [pos, setPos] = useState<Pos | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const portalRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const selected = options.find(o => String(o.value) === String(value))

  const debouncedQuery = useDebounce(query, 300)

  const filtered = useMemo(() => {
    const q = normalize(debouncedQuery.trim())
    if (!q) return options
    return options.filter(o => normalize(o.searchText ?? o.label).includes(q))
  }, [options, debouncedQuery])

  const calcPos = () => {
    if (!wrapperRef.current) return
    const rect  = wrapperRef.current.getBoundingClientRect()
    const above = window.innerHeight - rect.bottom < DROPDOWN_MAX_H + 60
    setPos({
      left:  rect.left,
      width: rect.width,
      ...(above
        ? { bottom: window.innerHeight - rect.top + 4 }
        : { top: rect.bottom + 4 }),
    })
  }

  const openDropdown = () => {
    if (disabled) return
    setOpen(true)
  }

  useEffect(() => {
    if (!open) { setPos(null); setQuery(''); return }
    calcPos()
    setActiveIndex(0)
    window.addEventListener('scroll', calcPos, true)
    window.addEventListener('resize', calcPos)
    return () => {
      window.removeEventListener('scroll', calcPos, true)
      window.removeEventListener('resize', calcPos)
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node) && !portalRef.current?.contains(e.target as Node))
        setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  useEffect(() => { setActiveIndex(0) }, [query])

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const commit = (opt: ComboboxOption) => {
    onChange(opt.value)
    setOpen(false)
    inputRef.current?.blur()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!open) { openDropdown(); return }
      const opt = filtered[activeIndex]
      if (opt) commit(opt)
      return
    }
    if (e.key === 'Escape') { setOpen(false); return }
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openDropdown() }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(i => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(i => Math.max(i - 1, 0))
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        autoComplete="off"
        disabled={disabled}
        value={open ? query : (selected?.label ?? '')}
        onFocus={openDropdown}
        onClick={openDropdown}
        onChange={(e) => { setQuery(e.target.value); if (!open) setOpen(true) }}
        onKeyDown={onKeyDown}
        placeholder={loading ? 'Cargando...' : (open ? searchPlaceholder : placeholder)}
        className={`${inputClass} pr-10 disabled:opacity-60 disabled:cursor-not-allowed`}
      />
      <Chevron open={open} />

      {open && pos && createPortal(
        <div
          ref={portalRef}
          style={{
            position: 'fixed',
            zIndex: 9999,
            left: pos.left,
            width: pos.width,
            top: pos.top,
            bottom: pos.bottom,
            backgroundColor: 'var(--color-surface-1)',
            border: '1px solid var(--color-border-strong)',
            boxShadow: '0 16px 40px rgba(0,0,0,0.35), 0 4px 12px rgba(0,0,0,0.20)',
          }}
          className="rounded-lg overflow-hidden flex flex-col"
        >
          <div ref={listRef} className="overflow-y-auto py-1" style={{ maxHeight: DROPDOWN_MAX_H }} role="listbox">
            {filtered.length === 0 && (
              <div className="px-4 py-3 text-[13px]" style={{ color: 'var(--color-stone-text)' }}>{emptyText}</div>
            )}
            {filtered.map((opt, i) => {
              const isSelected = String(opt.value) === String(value)
              return (
                <div
                  key={opt.value}
                  data-idx={i}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => { e.preventDefault(); commit(opt) }}
                  onMouseEnter={() => setActiveIndex(i)}
                  className="px-4 py-2.5 text-[13px] cursor-pointer truncate"
                  style={{
                    backgroundColor: i === activeIndex ? 'var(--color-surface-2)' : 'transparent',
                    color: isSelected ? 'var(--color-brand)' : 'var(--color-stone-dark)',
                    fontWeight: isSelected ? 600 : 400,
                  }}
                >
                  {opt.label}
                </div>
              )
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
