'use client';

import React from 'react';
import { Dialog } from '@/components/ui/Dialog';
import type { SavedFigure } from '@/lib/figures/types';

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
    <Dialog label={title} onClose={onClose} className="max-w-md rounded-xl bg-white shadow-xl">
      <div className="p-6 space-y-4 text-sm text-gray-700">
        <h2 className="font-serif text-lg font-bold text-gray-900">{title}</h2>
        {children}
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">{cancel}</button>
          <button onClick={onConfirm} className="px-4 py-2 font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors">{action}</button>
        </div>
      </div>
    </Dialog>
  );
}

type AnswerProps = Pick<QuestionProps, 'onConfirm' | 'onClose'>;

/** Signing out clears the figures of the account from this browser. These would be lost. */
export function UnsavedFiguresDialog({ figures, ...answers }: AnswerProps & { figures: SavedFigure[] }) {
  return (
    <Question title="Some figures are not in your account" action="Delete and sign out" cancel="Stay signed in" {...answers}>
      <p>These figures are only in this browser. Signing out deletes them:</p>
      <ul className="list-disc ml-5 max-h-40 overflow-y-auto">
        {figures.map(({ id, title }) => <li key={id}>{title}</li>)}
      </ul>
      <p>To keep them, stay signed in, open each figure and save it again.</p>
    </Question>
  );
}

export function DeleteAccountDialog(answers: AnswerProps) {
  return (
    <Question title="Delete your account?" action="Delete account and all figures" cancel="Keep my account" {...answers}>
      <p>This deletes your account and every figure in it, on our server and in this browser. It cannot be undone.</p>
      <p>Export the figures that you still need first.</p>
    </Question>
  );
}
