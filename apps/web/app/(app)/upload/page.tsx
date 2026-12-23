'use client';

import React, { useState } from 'react';
import { FileDropzone } from '@/components/upload/FileDropzone';
import { PasteInput } from '@/components/upload/PasteInput';
import { PiiScanner } from '@/components/pii/PiiScanner';
import { DataPreview } from '@/components/upload/DataPreview';
import { SampleDataLoader } from '@/components/upload/SampleDataLoader';
import { useDataStore } from '@/stores/data-store';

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
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border p-6 mb-8">
        <div className="flex space-x-6 border-b mb-6">
          <button
            onClick={() => setActiveTab('upload')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'upload' 
                ? 'border-[#0D7377] text-[#0D7377]' 
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            File Upload
          </button>
          <button
            onClick={() => setActiveTab('paste')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'paste' 
                ? 'border-[#0D7377] text-[#0D7377]' 
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Paste Data
          </button>
        </div>

        {activeTab === 'upload' ? <FileDropzone /> : <PasteInput />}
      </div>

      <SampleDataLoader />

      <DataPreview />
    </div>
  );
}
