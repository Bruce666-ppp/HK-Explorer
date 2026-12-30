import { useState, useRef, useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
export function read<T>(k: string, value: T): T {
  try {
    return JSON.parse(localStorage.getItem('hk.' + k) || 'null') ?? value
  } catch {
    return value
  }
}
export function useLocal<T>(key: string, def: T) {
  const [value, set] = useState<T>(() => read(key, def))
  useEffect(() => {
    try {
      localStorage.setItem('hk.' + key, JSON.stringify(value))
    } catch {
      document.body.dataset.storage = 'error'
    }
  }, [key, value])
  return [value, set] as const
}
export function Modal({
  title,
  close,
  children,
  drawer = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={drawer ? 'drawer' : ''}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modalcontent">
        <div className="modalhead row between">
          <strong>{title}</strong>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
