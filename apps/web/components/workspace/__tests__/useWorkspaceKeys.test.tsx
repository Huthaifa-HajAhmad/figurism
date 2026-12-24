import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useWorkspaceKeys } from '../useWorkspaceKeys';

const actions = { t: vi.fn(), '/': vi.fn() };
const onEscape = vi.fn();

function Page({ isOn = true }: { isOn?: boolean }) {
  useWorkspaceKeys({ actions, onEscape, isOn });
  return <><input aria-label="Name" /><input type="range" aria-label="Size" /><dialog open aria-label="Question"><button>Yes</button></dialog></>;
}

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

it('opens a tool with one key', () => {
  render(<Page />);
  fireEvent.keyDown(document.body, { key: 't' });
  fireEvent.keyDown(document.body, { key: 'T' });
  fireEvent.keyDown(document.body, { key: '/' });
  expect(actions.t).toHaveBeenCalledTimes(2);
  expect(actions['/']).toHaveBeenCalledTimes(1);
});

it('leaves the keys to a field that the user types in, to a dialog and to the browser', () => {
  render(<Page />);
  fireEvent.keyDown(screen.getByLabelText('Name'), { key: 't' });
  fireEvent.keyDown(screen.getByText('Yes'), { key: 't' });
  fireEvent.keyDown(document.body, { key: 't', ctrlKey: true });
  fireEvent.keyDown(document.body, { key: 't', altKey: true });
  expect(actions.t).not.toHaveBeenCalled();
  fireEvent.keyDown(screen.getByLabelText('Size'), { key: 't' });
  expect(actions.t).toHaveBeenCalledTimes(1);
});

it('can be switched off, but Escape still closes things', () => {
  render(<Page isOn={false} />);
  fireEvent.keyDown(document.body, { key: 't' });
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(actions.t).not.toHaveBeenCalled();
  expect(onEscape).toHaveBeenCalledTimes(1);
});
