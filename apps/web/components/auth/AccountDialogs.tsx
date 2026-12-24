'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

interface QuestionProps {
  title: string;
  /** The name of the button that deletes something. */
  action: string;
  cancel: string;
  onConfirm: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

function Question({ title, action, cancel, onConfirm, onClose, children }: QuestionProps) {
  return (
    <Dialog label={title} onClose={onClose} className="max-w-md">
      <div className="p-6 space-y-4 text-sm text-text-secondary">
        <h2 className="text-h2 font-semibold text-text-primary">{title}</h2>
        {children}
        <div className="flex justify-end gap-3">
          <Button size="md" onClick={onClose}>{cancel}</Button>
          <Button size="md" variant="danger" onClick={onConfirm}>{action}</Button>
        </div>
      </div>
    </Dialog>
  );
}

type AnswerProps = Pick<QuestionProps, 'onConfirm' | 'onClose'>;

/** Signing out clears the figures and papers of the account from this browser. These would be lost. */
export function UnsavedWorkDialog({ work, ...answers }: AnswerProps & { work: { id: string; title: string }[] }) {
  return (
    <Question title="Some work is not in your account" action="Delete and sign out" cancel="Stay signed in" {...answers}>
      <p>These figures and papers are only in this browser. Signing out deletes them:</p>
      <ul className="list-disc ml-5 max-h-40 overflow-y-auto">
        {work.map(({ id, title }) => <li key={id}>{title}</li>)}
      </ul>
      <p>To keep them, stay signed in, open each figure and save it again. A paper saves itself when you open it.</p>
    </Question>
  );
}

export function DeleteAccountDialog(answers: AnswerProps) {
  return (
    <Question title="Delete your account?" action="Delete account and all my work" cancel="Keep my account" {...answers}>
      <p>This deletes your account and every figure and paper in it, on our server and in this browser. It cannot be undone.</p>
      <p>Export the figures that you still need first.</p>
    </Question>
  );
}
