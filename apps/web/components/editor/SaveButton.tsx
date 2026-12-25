import React, { useEffect, useState } from 'react';
import { Check, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { SaveResult } from '@/lib/figures/storage';

const SAVED_IN_BROWSER = { text: 'Saved in this browser', icon: Check, iconClass: 'w-4 h-4' };

const STATES = {
  ready: { text: 'Save Figure', icon: Save, iconClass: 'w-4 h-4' },
  saving: { text: 'Saving...', icon: Loader2, iconClass: 'w-4 h-4 animate-spin' },
  account: { text: 'Saved to your account', icon: Check, iconClass: 'w-4 h-4' },
  browser: SAVED_IN_BROWSER,
  'needs-review': SAVED_IN_BROWSER,
  'too-large': { ...SAVED_IN_BROWSER, text: 'Too large for your account, saved in this browser' },
};

export function SaveButton({ onSave, disabled }: { onSave: () => Promise<SaveResult['place'] | null>; disabled: boolean }) {
  const [isSaving, setIsSaving] = useState(false);
  const [savedIn, setSavedIn] = useState<SaveResult['place'] | null>(null);
  const { text, icon: Icon, iconClass } = STATES[isSaving ? 'saving' : savedIn ?? 'ready'];

  useEffect(() => {
    if (!savedIn || isSaving) return;
    const timer = setTimeout(() => setSavedIn(null), 2500);
    return () => clearTimeout(timer);
  }, [savedIn, isSaving]);

  const handleClick = async () => {
    setIsSaving(true);
    try {
      setSavedIn(await onSave());
    } catch (err) {
      console.error('Save error:', err);
      alert((err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Button
      onClick={handleClick}
      disabled={isSaving || disabled}
      className={savedIn ? '!border-success !text-success' : ''}
      title="Save figure to workspace"
      size="md"
    >
      <Icon className={iconClass} />
      <span className="max-tablet:sr-only">{text}</span>
    </Button>
  );
}
