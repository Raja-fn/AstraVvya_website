"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, type ReactNode } from "react";

import { PrimaryButton, SecondaryButton, IconButton } from "./buttons";

/**
 * A bottom sheet on phones and a centred dialog on larger screens. The
 * browser's own <dialog> keeps focus inside and closes on Escape.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  wide = false,
  locked = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  wide?: boolean;
  /** Can't be closed while something is being saved. */
  locked?: boolean;
}) {
  const t = useTranslations();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={title ? titleId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
      onClose={() => open && onClose()}
      onClick={(e) => {
        if (e.target === e.currentTarget && !locked) onClose();
      }}
      className={`m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-sheet bg-background p-0 text-text-body open:animate-sheet-up md:m-auto md:rounded-card ${wide ? "md:max-w-[720px]" : "md:max-w-[480px]"}`}
    >
      {open && (
        <div className="px-5 pt-3 pb-6 md:pt-5">
          <div
            aria-hidden
            className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-input md:hidden"
          />
          {title && (
            <div className="mb-3.5 flex items-start justify-between gap-3">
              <h2 id={titleId} className="t-section pt-2.5 text-text-primary">
                {title}
              </h2>
              {!locked && (
                <IconButton
                  icon="close"
                  label={t("commonClose")}
                  onClick={onClose}
                  className="-mr-2"
                />
              )}
            </div>
          )}
          {children}
        </div>
      )}
    </dialog>
  );
}

/** "Are you sure?" with a cancel and a confirm button. */
export function ConfirmSheet({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  danger = false,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const t = useTranslations();
  return (
    <Sheet open={open} onClose={onClose} title={title} locked={busy}>
      {body && <div className="t-body mb-5 text-text-body">{body}</div>}
      <div className="flex gap-3">
        <SecondaryButton
          label={cancelLabel ?? t("commonCancel")}
          onClick={onClose}
          disabled={busy}
        />
        {danger ? (
          <SecondaryButton
            tone="danger"
            label={confirmLabel}
            onClick={onConfirm}
            isLoading={busy}
          />
        ) : (
          <PrimaryButton
            label={confirmLabel}
            onClick={onConfirm}
            isLoading={busy}
          />
        )}
      </div>
    </Sheet>
  );
}
