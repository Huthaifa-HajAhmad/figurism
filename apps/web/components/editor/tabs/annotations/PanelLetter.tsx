import React, { useId } from 'react';
import { INPUT_CLASS } from '@/components/ui/field';
import { Panel } from '../../fields/Panel';
import type { StyleControlsProps } from '../types';

export function PanelLetter({ styles, updateStyles }: Pick<StyleControlsProps, 'styles' | 'updateStyles'>) {
  const id = useId();
  return (
    <Panel>
      <label htmlFor={id} className="block text-sm font-semibold">Manuscript Panel Letter</label>
      <input
        id={id}
        type="text"
        value={styles.panelLetter || ''}
        onChange={(e) => updateStyles({ panelLetter: e.target.value })}
        placeholder="e.g. (A), Fig 1B"
        className={INPUT_CLASS}
      />
      <p className="text-caption text-text-secondary">Renders high-impact publication panel lettering at the top-left.</p>
    </Panel>
  );
}
