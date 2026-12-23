import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PinPanel } from '../annotations/PinPanel';

const data = Array.from({ length: 120 }, (_, i) => ({ gene: `GENE${i + 1}`, pvalue: 0.5 }));

function renderPanel() {
  const addAnnotations = vi.fn();
  function Page() {
    const [feature, setFeature] = useState('');
    return (
      <PinPanel
        data={data} headers={['gene', 'pvalue']} mappings={{ label: 'gene', pvalue: 'pvalue' }}
        addAnnotations={addAnnotations} chosenFeature={feature} onChooseFeature={setFeature}
      />
    );
  }
  render(<Page />);
  const button = screen.getByText('+ Pin') as HTMLButtonElement;
  const type = (value: string) => fireEvent.change(screen.getByLabelText('Manual Callout Pin'), { target: { value } });
  return { addAnnotations, button, type };
}

describe('PinPanel', () => {
  it('can pin a feature far down in a long list, also when it is typed in small letters', () => {
    const { addAnnotations, button, type } = renderPanel();
    type('gene117');
    fireEvent.click(button);
    expect(addAnnotations.mock.calls[0]![0][0]).toMatchObject({ type: 'callout', featureId: 'GENE117' });
  });

  it('does not pin a name that the data does not have', () => {
    const { button, type } = renderPanel();
    type('TP53');
    expect(button.disabled).toBe(true);
  });

  it('says how many features there are when the list shows only some of them', () => {
    renderPanel();
    expect(screen.getByText(/first 50 of 120/i)).toBeTruthy();
    expect(document.querySelectorAll('datalist option')).toHaveLength(50);
  });
});
