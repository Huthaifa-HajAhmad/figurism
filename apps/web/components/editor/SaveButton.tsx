import React, { useState } from 'react';
import { Check, Loader2, Save } from 'lucide-react';
import type { SaveResult } from '@/lib/figures/storage';

const SAVED_IN_BROWSER = { text: 'Saved in this browser', icon: Check, iconClass: 'w-3.5 h-3.5' };

const STATES = {
  ready: { text: 'Save Figure', icon: Save, iconClass: 'w-3.5 h-3.5' },
  saving: { text: 'Saving...', icon: Loader2, iconClass: 'w-3.5 h-3.5 animate-spin' },
  account: { text: 'Saved to your account', icon: Check, iconClass: 'w-3.5 h-3.5' },
  browser: SAVED_IN_BROWSER,
  'needs-review': SAVED_IN_BROWSER,
  'too-large': { ...SAVED_IN_BROWSER, text: 'Too large for your account, saved in this browser' },
};

export function SaveButton({ onSave, disabled }: { onSave: () => Promise<SaveResult['place']>; disabled: boolean }) {
  const [isSaving, setIsSaving] = useState(false);
  const [savedIn, setSavedIn] = useState<SaveResult['place'] | null>(null);
  const { text, icon: Icon, iconClass } = STATES[isSaving ? 'saving' : savedIn ?? 'ready'];

  const handleClick = async () => {
    setIsSaving(true);
    try {
      setSavedIn(await onSave());
      setTimeout(() => setSavedIn(null), 2500);
    } catch (err) {
      console.error('Save error:', err);
      alert((err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={isSaving || disabled}
      className={`px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50 ${
        savedIn
          ? 'bg-emerald-600 text-white'
          : 'bg-[#0D7377]/10 text-[#0D7377] hover:bg-[#0D7377]/20 border border-[#0D7377]/30'
      }`}
      title="Save figure to workspace"
    >
      <Icon className={iconClass} />
      <span>{text}</span>
    </button>
  );
}
