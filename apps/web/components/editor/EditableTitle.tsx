'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Pencil, Check } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';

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
          className="h-8 min-w-[200px] rounded-md border border-border-strong bg-surface-elevated px-2 text-base font-semibold"
          placeholder="Figure Title..."
        />
        <IconButton label="Save title" onClick={handleSave}>
          <Check className="w-4 h-4" />
        </IconButton>
      </div>
    );
  }

  return (
    <button
      onClick={() => setIsEditing(true)}
      className={`group flex items-center h-8 gap-2 rounded-md px-2 text-left text-base font-semibold transition-colors hover:bg-accent-light ${className}`}
      title="Click to rename figure"
    >
      <span className="truncate">{title || 'Untitled Figure'}</span>
      <Pencil className="w-3.5 h-3.5 flex-shrink-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity text-text-secondary" />
    </button>
  );
}
