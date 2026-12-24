import React, { useId } from 'react';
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
      <label htmlFor={id} className="text-xs font-medium text-gray-600 block mb-1">Protein Domains</label>
      <textarea
        id={id}
        rows={3}
        value={styles.proteinDomains ?? ''}
        onChange={(event) => updateStyles({ proteinDomains: event.target.value })}
        placeholder="DNA binding 102-292"
        className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:border-[#0D7377]"
      />
      <p className="text-[11px] text-gray-600">One domain in each line: its name, then its first and last amino acid.</p>
      {unreadable.length > 0 && <p role="status" className="text-[11px] text-red-700">Not drawn, because the borders are missing: {unreadable.join(', ')}</p>}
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
