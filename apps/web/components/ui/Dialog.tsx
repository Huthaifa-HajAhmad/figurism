'use client';

import React, { useLayoutEffect, useRef } from 'react';

interface DialogProps {
  /** The name that a screen reader says when the dialog opens. */
  label: string;
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
}

/**
 * A window above the page. Show it only while it is open.
 * The browser itself moves the keyboard focus into the dialog, keeps it there, and gives it back at the end.
 */
export function Dialog({ label, onClose, className = '', children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  // "cancel" is the Escape key. The page removes the dialog, so the browser must not close it a second time.
  const cancel = (event: React.SyntheticEvent) => {
    event.preventDefault();
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={cancel}
      className={`m-auto w-full p-0 overflow-hidden rounded-lg bg-canvas text-text-primary shadow-lg backdrop:bg-text-primary backdrop:opacity-40 ${className}`}
    >
      {children}
    </dialog>
  );
}
