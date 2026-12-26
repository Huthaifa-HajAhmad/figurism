import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Notice } from '@/components/ui/Notice';
import { chooseFolder } from '@/lib/snapshots/folder';
import { turnOnSnapshots } from '@/lib/snapshots/snapshots';

/** Explains the automatic snapshots, and asks for the folder. */
export function SnapshotDialog({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<'ready' | 'working' | 'failed'>('ready');

  const start = async () => {
    setStep('working');
    try {
      const folder = await chooseFolder();
      if (!folder) return setStep('ready');
      await turnOnSnapshots(folder);
      onClose();
    } catch (err) {
      console.warn('The snapshots could not be turned on:', err);
      setStep('failed');
    }
  };

  return (
    <Dialog label="Automatic snapshots" onClose={onClose} className="max-w-md">
      <div className="space-y-4 p-6">
        <h2 className="text-h2 font-semibold">Automatic snapshots</h2>
        <p className="text-sm text-text-secondary">
          While Figurism is open, it saves all your papers, charts, unsaved changes and tables every few minutes into a folder that you choose.
          There is one file for each day, and the last 30 stay. &quot;Open backup&quot; brings the work back.
        </p>
        <Notice tone="warning">
          The files contain your research data and are not encrypted. Everyone who can open the folder can read them. If the folder belongs to OneDrive,
          Google Drive or a similar service, the files are also sent to that company.
        </Notice>
        {step === 'failed' && <Notice tone="error" role="alert">The snapshots could not be turned on. Please try again, or choose another folder.</Notice>}
        <div className="flex justify-end gap-2">
          <Button size="md" onClick={onClose}>Cancel</Button>
          <Button size="md" variant="primary" disabled={step === 'working'} onClick={start}>{step === 'working' ? 'Saving…' : 'Choose a folder'}</Button>
        </div>
      </div>
    </Dialog>
  );
}
