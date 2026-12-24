import React, { useId } from 'react';
import { FIELD_CLASS, LABEL_CLASS } from '@/components/ui/field';
import { readDomainList } from '@/lib/charts/protein';
import { CheckboxField } from '../fields/CheckboxField';
import { LineWidthField } from '../fields/LineWidthField';
import { NumberField } from '../fields/NumberField';
import { SliderField } from '../fields/SliderFields';
import type { StyleControlsProps } from './types';

type Props = Omit<StyleControlsProps, 'chartType'>;

function DomainList({ styles, updateStyles }: Props) {
  const id = useId();
  const { unreadable } = readDomainList(styles.proteinDomains ?? '');
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>Protein Domains</label>
      <textarea
        id={id}
        rows={3}
        value={styles.proteinDomains ?? ''}
        onChange={(event) => updateStyles({ proteinDomains: event.target.value })}
        placeholder="DNA binding 102-292"
        className={`${FIELD_CLASS} px-2.5 py-1.5`}
      />
      <p className="text-caption text-text-secondary">One domain in each line: its name, then its first and last amino acid.</p>
      {unreadable.length > 0 && <p role="status" className="text-caption text-error">Not drawn, because the borders are missing: {unreadable.join(', ')}</p>}
    </div>
  );
}

/** The mutations of a lollipop figure, and the protein below them. */
export function LollipopMarks({ styles, updateStyles }: Props) {
  return (
    <>
      <SliderField
        label="Lollipop Head Size"
        min={3}
        max={10}
        value={styles.pointRadius || 4}
        onChange={(pointRadius) => updateStyles({ pointRadius })}
      />
      <LineWidthField label="Pin Thickness" max={4} styles={styles} updateStyles={updateStyles} />
      <CheckboxField
        label="Set the protein length"
        checked={styles.proteinLength !== undefined}
        onChange={(isOn) => updateStyles({ proteinLength: isOn ? 500 : undefined })}
      />
      {styles.proteinLength !== undefined && (
        <NumberField label="Length in amino acids" value={styles.proteinLength} onChange={(proteinLength) => proteinLength > 0 && updateStyles({ proteinLength })} />
      )}
      <DomainList styles={styles} updateStyles={updateStyles} />
    </>
  );
}
