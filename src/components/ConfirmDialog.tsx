"use client";

import { useEffect } from "react";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  /** Bouton d'annulation : masqué si absent. */
  cancelLabel?: string;
  onCancel?: () => void;
}

/** Fenêtre de confirmation par-dessus la page. */
export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  cancelLabel = "Annuler",
  onCancel,
}: ConfirmDialogProps) {
  const canCancel = Boolean(onCancel);

  useEffect(() => {
    if (!onCancel) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[color-mix(in_srgb,var(--ink)_50%,transparent)] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
    >
      <div className="w-full max-w-md leaf p-6 rounded-lg shadow-xl">
        <h2
          id="confirm-dialog-title"
          className="mb-2 text-lg font-semibold text-[var(--ink)]"
        >
          {title}
        </h2>
        <p
          id="confirm-dialog-message"
          className="mb-6 text-[var(--ink-soft)]"
        >
          {message}
        </p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {canCancel && (
            <button type="button" onClick={onCancel} className="btn-secondary">
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            autoFocus
            className="btn-primary"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
