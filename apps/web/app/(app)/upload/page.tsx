'use client';

import React, { useState } from 'react';
import { FileDropzone } from '@/components/upload/FileDropzone';
import { PasteInput } from '@/components/upload/PasteInput';
import { PiiScanner } from '@/components/pii/PiiScanner';
import { DataPreview } from '@/components/upload/DataPreview';
import { SampleDataLoader } from '@/components/upload/SampleDataLoader';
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
    <div className="max-w-6xl mx-auto px-4 py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold font-serif text-gray-900 mb-2">Upload Data</h1>
        <p className="text-gray-600">Import your experimental or clinical datasets for analysis.</p>
      </header>

      <PiiScanner />

      {error && (
        <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border p-6 mb-8">
        <TabList
          name="upload"
          label="Source of the data"
          tabs={SOURCES}
          active={activeTab}
          onChange={setActiveTab}
          className="space-x-6 mb-6"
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
