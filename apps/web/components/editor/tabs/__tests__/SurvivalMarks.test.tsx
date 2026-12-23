import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MarksTab } from '../MarksTab';

it('lets the user switch the numbers at risk and the log-rank test', () => {
  const updateStyles = vi.fn();
  render(<MarksTab chartType="kaplan-meier" styles={{}} updateStyles={updateStyles} />);
  fireEvent.click(screen.getByLabelText('Numbers at risk'));
  expect(updateStyles).toHaveBeenLastCalledWith({ showRiskTable: false });
  fireEvent.click(screen.getByLabelText('Log-rank test'));
  expect(updateStyles).toHaveBeenLastCalledWith({ showLogRank: true });
});
