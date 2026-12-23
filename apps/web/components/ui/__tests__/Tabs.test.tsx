import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TabList, TabPanel } from '../Tabs';

const TABS = [
  { id: 'a', content: 'First' },
  { id: 'b', content: 'Second' },
  { id: 'c', content: 'Third' },
];

function Example() {
  const [active, setActive] = useState('a');
  return (
    <>
      <TabList name="example" label="Examples" tabs={TABS} active={active} onChange={setActive} />
      <TabPanel name="example" active={active}>Content of {active}</TabPanel>
    </>
  );
}

const tab = (name: string) => screen.getByRole('tab', { name });
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

afterEach(cleanup);

describe('a list of tabs', () => {
  it('says which tab is open and which content belongs to it', () => {
    render(<Example />);
    fireEvent.click(tab('Second'));
    expect(screen.getAllByRole('tab').map((item) => item.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
    expect(screen.getByRole('tabpanel', { name: 'Second' }).textContent).toBe('Content of b');
  });

  it('moves with the arrow keys, Home and End, and starts again after the last tab', () => {
    render(<Example />);
    tab('First').focus();
    const visited = ['ArrowRight', 'End', 'ArrowRight', 'ArrowLeft', 'Home'].map((key) => {
      press(key);
      return `${document.activeElement!.textContent}/${screen.getByRole('tabpanel').textContent}`;
    });
    expect(visited).toEqual(['Second/Content of b', 'Third/Content of c', 'First/Content of a', 'Third/Content of c', 'First/Content of a']);
  });

  it('is one single stop for the Tab key', () => {
    render(<Example />);
    expect(screen.getAllByRole('tab').map((item) => item.tabIndex)).toEqual([0, -1, -1]);
  });
});
