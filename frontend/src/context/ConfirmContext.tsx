import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { X } from 'lucide-react'

export interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  tone?: 'danger' | 'teal' | 'rose'
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn | undefined>(undefined)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolverRef = useRef<((value: boolean) => void) | null>(null)

  const closeWith = useCallback((result: boolean) => {
    const resolve = resolverRef.current
    resolverRef.current = null
    setOptions(null)
    resolve?.(result)
  }, [])

  const confirm = useCallback<ConfirmFn>((nextOptions) => {
    if (resolverRef.current) {
      resolverRef.current(false)
      resolverRef.current = null
    }

    setOptions(nextOptions)

    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve
    })
  }, [])

  useEffect(() => {
    if (!options) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeWith(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [options, closeWith])

  const tone = options?.tone ?? 'danger'
  const confirmButtonClass =
    tone === 'teal'
      ? 'confirm-btn confirm-btn-teal'
      : tone === 'rose'
        ? 'confirm-btn confirm-btn-rose'
        : 'confirm-btn confirm-btn-danger'

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      {options && (
        <div
          className="confirm-backdrop"
          onClick={() => closeWith(false)}
          role="presentation"
        >
          <div
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="confirm-modal-header">
              <h2 id="confirm-modal-title">{options.title}</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => closeWith(false)}
                aria-label="Закрыть"
              >
                <X size={18} />
              </button>
            </div>

            <p className="confirm-modal-message">{options.message}</p>

            <div className="confirm-modal-actions">
              <button
                type="button"
                className="confirm-btn confirm-btn-cancel"
                onClick={() => closeWith(false)}
              >
                {options.cancelText ?? 'Отмена'}
              </button>

              <button
                type="button"
                className={confirmButtonClass}
                onClick={() => closeWith(true)}
                autoFocus
              >
                {options.confirmText ?? 'Подтвердить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const context = useContext(ConfirmContext)

  if (!context) {
    throw new Error('useConfirm must be used inside ConfirmProvider')
  }

  return context
}