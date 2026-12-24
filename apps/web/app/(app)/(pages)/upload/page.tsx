'use client';

import React, { useState } from 'react';
import { FileDropzone } from '@/components/upload/FileDropzone';
import { PasteInput } from '@/components/upload/PasteInput';
import { PiiScanner } from '@/components/pii/PiiScanner';
import { DataPreview } from '@/components/upload/DataPreview';
import { SampleDataLoader } from '@/components/upload/SampleDataLoader';
import { Notice } from '@/components/ui/Notice';
import { TabList, TabPanel } from '@/components/ui/Tabs';
import { useDataStore } from '@/stores/data-store';

const SOURCES = [
  { id: 'upload', content: 'File Upload' },
  { id: 'paste', content: 'Paste Data' },
] as const;

export default function UploadPage() {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const { error } = useDataStore();

  return (
    <div className="max-w-6xl mx-auto p-8">
      <header className="mb-8">
        <h1 className="text-h1 font-semibold mb-1">Upload Data</h1>
        <p className="text-text-secondary">Import your experimental or clinical datasets for analysis.</p>
      </header>

      <PiiScanner />

      {error && (
        <Notice tone="error" role="alert" className="mb-6">{error}</Notice>
      )}

      <div className="bg-surface-elevated rounded-lg border border-border p-6 mb-8">
        <TabList
          name="upload"
          label="Source of the data"
          tabs={SOURCES}
          active={activeTab}
          onChange={setActiveTab}
          className="gap-6 mb-6"
          tabClassName="pb-3 text-sm"
        />

        <TabPanel name="upload" active={activeTab}>
          {activeTab === 'upload' ? <FileDropzone /> : <PasteInput />}
        </TabPanel>
      </div>

      <SampleDataLoader />

      <DataPreview />
    </div>
  );
}
