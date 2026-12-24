'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Pencil, Check } from 'lucide-react';

interface EditableTitleProps {
  title: string;
  onChange: (newTitle: string) => void;
  className?: string;
}

export function EditableTitle({ title, onChange, className = '' }: EditableTitleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempTitle, setTempTitle] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTempTitle(title);
  }, [title]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    const trimmed = tempTitle.trim();
    const finalTitle = trimmed || 'Untitled Figure';
    // The page shows "New Figure" for a figure without a title. That text must not become its title by itself.
    if (finalTitle !== title) onChange(finalTitle);
    setTempTitle(finalTitle);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      setTempTitle(title);
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <div className={`flex items-center gap-1.5 ${className}`}>
        <input
          ref={inputRef}
          type="text"
          aria-label="Figure title"
          value={tempTitle}
          onChange={(e) => setTempTitle(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="font-serif text-lg font-bold text-[#0D7377] bg-white border border-[#0D7377] rounded px-2 py-0.5 shadow-sm focus:ring-2 focus:ring-[#0D7377]/20 min-w-[200px]"
          placeholder="Figure Title..."
        />
        <button 
          onClick={handleSave} 
          className="p-1 hover:bg-[#0D7377]/10 text-[#0D7377] rounded cursor-pointer"
          title="Save title"
        >
          <Check className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setIsEditing(true)}
      className={`group flex items-center gap-2 text-left font-serif text-lg font-bold text-[#0D7377] hover:text-[#0b5a5d] px-1.5 py-0.5 rounded hover:bg-[#0D7377]/5 transition-colors cursor-pointer ${className}`}
      title="Click to rename figure"
    >
      <span className="truncate max-w-[320px]">{title || 'Untitled Figure'}</span>
      <Pencil className="w-3.5 h-3.5 opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60 transition-opacity text-gray-600" />
    </button>
  );
}
