import React from 'react';
import type { StyleControlsProps } from '../types';

export function PanelLetter({ styles, updateStyles }: Pick<StyleControlsProps, 'styles' | 'updateStyles'>) {
  return (
    <section className="space-y-2 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">
      <label className="text-xs font-semibold text-gray-800 block">Manuscript Panel Letter</label>
      <input
        type="text"
        value={styles.panelLetter || ''}
        onChange={(e) => updateStyles({ panelLetter: e.target.value })}
        placeholder="e.g. (A), Fig 1B"
        className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-[#0D7377]"
      />
      <span className="text-[11px] text-gray-400 block">Renders high-impact publication panel lettering at the top-left.</span>
    </section>
  );
}
