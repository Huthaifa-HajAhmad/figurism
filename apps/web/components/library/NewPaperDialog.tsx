import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { Dialog } from '@/components/ui/Dialog';
import { INPUT_CLASS, LABEL_CLASS } from '@/components/ui/field';
import { JOURNALS, type Journal } from '@/lib/papers/paper';

interface NewPaperDialogProps {
  onCreate: (title: string, journal: Journal) => Promise<void>;
  onClose: () => void;
}

export function NewPaperDialog({ onCreate, onClose }: NewPaperDialogProps) {
  const [title, setTitle] = useState('');
  const [journal, setJournal] = useState<Journal>('nature_genetics');
  const [isCreating, setIsCreating] = useState(false);
  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsCreating(true);
    await onCreate(title.trim(), journal);
    setIsCreating(false);
  };
  return (
    <Dialog label="New paper" onClose={onClose} className="max-w-md">
      <form onSubmit={create} className="space-y-4 p-6">
        <h2 className="text-h2 font-semibold">New paper</h2>
        <div>
          <label htmlFor="paper-title" className={LABEL_CLASS}>Title</label>
          <input id="paper-title" autoFocus required pattern=".*\S.*" maxLength={500} value={title} onChange={(event) => setTitle(event.target.value)} className={INPUT_CLASS} />
        </div>
        <div>
          <label htmlFor="paper-journal" className={LABEL_CLASS}>Journal</label>
          <CustomSelect id="paper-journal" value={journal} onChange={(value) => setJournal(value as Journal)} options={JOURNALS} />
          <p className="mt-1 text-xs text-text-secondary">The journal decides how wide the figures are. You can change it later.</p>
        </div>
        <div className="flex justify-end gap-2">
          <Button size="md" onClick={onClose}>Cancel</Button>
          <Button size="md" type="submit" variant="primary" disabled={isCreating}>Create the paper</Button>
        </div>
      </form>
    </Dialog>
  );
}
