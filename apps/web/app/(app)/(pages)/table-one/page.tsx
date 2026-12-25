import React from 'react';
import { TableOneEditor } from '@/components/table-one/TableOneEditor';

export default function TableOnePage() {
  return (
    <div className="mx-auto max-w-6xl p-8">
      <header className="mb-8">
        <h1 className="mb-1 text-h1 font-semibold">Table 1</h1>
        <p className="max-w-2xl text-text-secondary">
          Describes the participants of a study, for each group. Each row of your data counts as one participant, and everything is calculated in your browser.
        </p>
      </header>
      <TableOneEditor />
    </div>
  );
}
