import React from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

interface LeaveDialogProps {
  onSave: () => void;
  onLeave: () => void;
  onStay: () => void;
}

export function LeaveDialog({ onSave, onLeave, onStay }: LeaveDialogProps) {
  return (
    <Dialog label="Save this figure first?" onClose={onStay} className="max-w-md">
      <div className="grid gap-3 p-6">
        <h2 className="text-h2 font-semibold">Save this figure first?</h2>
        <p className="text-sm text-text-secondary">It has changes that are not saved. This browser keeps them, if it has space. You find them on the page “Your papers”.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button variant="primary" size="md" onClick={onSave}>Save and leave</Button>
          <Button size="md" onClick={onLeave}>Leave without saving</Button>
          <Button variant="quiet" size="md" onClick={onStay}>Stay here</Button>
        </div>
      </div>
    </Dialog>
  );
}
