"use client";

import React, { useState } from "react";
import { Copy, Check, Download, Code2, Terminal } from "lucide-react";
import { CodeTargetLanguage, CodeGeneratorOptions } from "@/lib/export/code-generator/types";
import { generateRggalignScript } from "@/lib/export/code-generator/r-ggalign";
import { generatePythonMarsileaScript } from "@/lib/export/code-generator/python-marsilea";

export interface CodeExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  options: CodeGeneratorOptions;
}

export function CodeExportDialog({ isOpen, onClose, options }: CodeExportDialogProps) {
  const [targetLang, setTargetLang] = useState<CodeTargetLanguage>("r-ggalign");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const code =
    targetLang === "r-ggalign"
      ? generateRggalignScript(options)
      : generatePythonMarsileaScript(options);

  const fileName = targetLang === "r-ggalign" ? "figure_ggalign.R" : "figure_marsilea.py";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy script to clipboard", err);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#0D7377]/10 text-[#0D7377] rounded-lg">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-gray-900 text-lg">
                Export Reproducible Code
              </h2>
              <p className="text-xs text-gray-500">
                Generate standalone, publication-ready visualization scripts
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Framework Selector Tabs */}
        <div className="px-6 pt-4 pb-2 border-b border-gray-100 flex items-center gap-2 bg-white">
          <button
            onClick={() => setTargetLang("r-ggalign")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              targetLang === "r-ggalign"
                ? "bg-[#0D7377] text-white shadow-xs"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            R (ggalign + ggplot2)
          </button>

          <button
            onClick={() => setTargetLang("python-marsilea")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              targetLang === "python-marsilea"
                ? "bg-[#0D7377] text-white shadow-xs"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Python (marsilea + matplotlib)
          </button>
        </div>

        {/* Code View Area */}
        <div className="flex-1 p-6 overflow-y-auto bg-gray-950 font-mono text-xs text-gray-200 leading-relaxed select-text">
          <pre className="whitespace-pre-wrap">{code}</pre>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
          <span className="text-[11px] text-gray-500 font-sans">
            Ready to run in RStudio or JupyterLab
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-50 shadow-2xs transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700 font-semibold">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-gray-500" />
                  <span>Copy Script</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0D7377] text-white text-xs font-semibold rounded-lg hover:bg-[#0A5A5D] shadow-2xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download {fileName}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
