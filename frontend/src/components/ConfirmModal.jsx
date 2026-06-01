/**
 * Reusable confirmation dialog.
 * Props:
 *   open        – boolean
 *   title       – string
 *   message     – string
 *   confirmLabel – string (default "Confirmar")
 *   danger      – boolean (red confirm button)
 *   onConfirm   – () => void
 *   onCancel    – () => void
 */
export default function ConfirmModal({
  open, title, message,
  confirmLabel = 'Confirmar',
  danger = false,
  onConfirm, onCancel,
}) {
  if (!open) return null

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <p className="modal-title">{title}</p>
        <p className="modal-body">{message}</p>
        <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onCancel}>Cancelar</button>
          <button
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
