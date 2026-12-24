import React from 'react';
import { CheckboxField } from '../fields/CheckboxField';
import type { StyleControlsProps } from './types';

/** A summary of fewer values says little about how they are spread. */
const SMALL_GROUP = 10;

interface SingleValuesFieldProps extends Pick<StyleControlsProps, 'styles' | 'updateStyles'> {
  smallestGroup?: number | null;
}

/** Switches the points for the single values on, and suggests them for small groups. */
export function SingleValuesField({ styles, updateStyles, smallestGroup = null }: SingleValuesFieldProps) {
  const isSuggested = !styles.showPoints && smallestGroup !== null && smallestGroup < SMALL_GROUP;
  return (
    <div>
      <CheckboxField
        label="Show every value as a point"
        checked={Boolean(styles.showPoints)}
        onChange={(showPoints) => updateStyles({ showPoints })}
      />
      {isSuggested && (
        <p role="status" className="mt-1 rounded-md bg-warning-light p-2 text-caption text-warning">
          There is a group with fewer than {SMALL_GROUP} values. Many journals ask for the single values then.
        </p>
      )}
    </div>
  );
}
