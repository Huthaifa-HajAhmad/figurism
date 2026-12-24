import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import UploadPage from '@/app/(app)/(pages)/upload/page';
import { useDataStore } from '@/stores/data-store';
import { makeXlsx } from '@/lib/parser/__tests__/make-xlsx';

const upload = (container: HTMLElement, file: File) =>
  fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });

describe('uploading an Excel file', () => {
  beforeEach(() => useDataStore.getState().resetData());
  afterEach(cleanup);

  it('shows the first sheet, and another one when the user picks it', async () => {
    const { container } = render(<UploadPage />);
    upload(container, makeXlsx({ Doses: [['dose'], [1], [2]], Weights: [['weight'], [70]] }));
    const picker = (await screen.findByLabelText('Sheet')) as HTMLSelectElement;
    expect([...picker.options].map((option) => option.text)).toEqual(['Doses', 'Weights']);
    expect(useDataStore.getState().parsedData?.headers).toEqual(['dose']);

    fireEvent.change(picker, { target: { value: '1' } });
    expect(useDataStore.getState().parsedData?.headers).toEqual(['weight']);
    expect(picker.value).toBe('1');
  });

  it('looks for personal data in every sheet that is opened', async () => {
    const { container } = render(<UploadPage />);
    upload(container, makeXlsx({ Doses: [['dose'], [1]], People: [['email'], ['ana@example.org']] }));
    const picker = await screen.findByLabelText('Sheet');
    expect(useDataStore.getState().piiScanResult).toBeNull();
    fireEvent.change(picker, { target: { value: '1' } });
    expect(useDataStore.getState().piiScanResult?.matches[0].columnName).toBe('email');
  });

  it('does not ask for a sheet when there is only one', async () => {
    const { container } = render(<UploadPage />);
    upload(container, makeXlsx({ Only: [['dose'], [1]] }));
    await waitFor(() => expect(useDataStore.getState().parsedData).not.toBeNull());
    expect(screen.queryByLabelText('Sheet')).toBeNull();
  });

  it('leaves out a sheet that has only column names, because there is nothing to draw', async () => {
    const { container } = render(<UploadPage />);
    upload(container, makeXlsx({ Empty: [['dose']], Weights: [['weight'], [70]] }));
    await waitFor(() => expect(useDataStore.getState().parsedData?.headers).toEqual(['weight']));
  });

  it('explains what to do with an old .xls file', async () => {
    const { container } = render(<UploadPage />);
    upload(container, new File(['x'], 'old.xls', { type: 'application/vnd.ms-excel' }));
    expect(await screen.findByText(/save it as \.xlsx/i)).toBeTruthy();
  });
});
