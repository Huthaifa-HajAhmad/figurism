import React, { useState } from 'react';
import { Check, Loader2, Save } from 'lucide-react';

const STATES = {
  ready: { text: 'Save Figure', icon: Save, iconClass: 'w-3.5 h-3.5' },
  saving: { text: 'Saving...', icon: Loader2, iconClass: 'w-3.5 h-3.5 animate-spin' },
  saved: { text: 'Saved!', icon: Check, iconClass: 'w-3.5 h-3.5' },
};

export function SaveButton({ onSave, disabled }: { onSave: () => Promise<void>; disabled: boolean }) {
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const { text, icon: Icon, iconClass } = STATES[isSaving ? 'saving' : isSaved ? 'saved' : 'ready'];

  const handleClick = async () => {
    setIsSaving(true);
    try {
      await onSave();
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2500);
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
        isSaved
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
