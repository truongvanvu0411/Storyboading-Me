import React, { useEffect, useRef, useState } from 'react';
import { Scene } from '../types';

interface MentionTextareaProps {
  value: string;
  onChange: (value: string) => void;
  scenes: Scene[];
  placeholder?: string;
  rows?: number;
  className?: string;
}

const MentionTextarea: React.FC<MentionTextareaProps> = ({ value, onChange, scenes, placeholder, rows = 3, className }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionQuery, setSuggestionQuery] = useState('');
  const [cursorPosition, setCursorPosition] = useState(0);
  const [suggestionIndex, setSuggestionIndex] = useState(0);

  useEffect(() => {
    setSuggestionIndex(0);
  }, [suggestionQuery]);

  const handleScroll = () => {
    if (textareaRef.current && backdropRef.current) {
      backdropRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const checkTrigger = (text: string, cursorPos: number) => {
    const textBeforeCursor = text.slice(0, cursorPos);
    const match = textBeforeCursor.match(/@([a-zA-Z0-9\s]*)$/);

    if (match && match[1].length < 20 && !match[1].includes('\n')) {
      setSuggestionQuery(match[1]);
      setShowSuggestions(true);
      setCursorPosition(cursorPos);
      return;
    }

    setShowSuggestions(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    checkTrigger(newValue, e.target.selectionStart);
  };

  const filteredScenes = scenes.filter((scene) => {
    const sceneNum = scenes.indexOf(scene) + 1;
    const searchStr = `scene ${sceneNum}`.toLowerCase();
    const queryLower = suggestionQuery.toLowerCase();
    return searchStr.includes(queryLower) || sceneNum.toString().includes(queryLower);
  });

  const handleSelectScene = (scene: Scene) => {
    const sceneNum = scenes.indexOf(scene) + 1;
    const textBeforeAt = value.slice(0, cursorPosition - suggestionQuery.length - 1);
    const textAfterCursor = value.slice(cursorPosition);
    const newValue = `${textBeforeAt}@Scene ${sceneNum} ${textAfterCursor}`;

    onChange(newValue);
    setShowSuggestions(false);

    window.setTimeout(() => {
      if (!textareaRef.current) {
        return;
      }

      textareaRef.current.focus();
      const newCursorPos = textBeforeAt.length + `@Scene ${sceneNum} `.length;
      textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showSuggestions || filteredScenes.length === 0) {
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSuggestionIndex((prev) => (prev + 1) % filteredScenes.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSuggestionIndex((prev) => (prev - 1 + filteredScenes.length) % filteredScenes.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      handleSelectScene(filteredScenes[suggestionIndex]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  const renderHighlights = () => {
    const parts = value.split(/(@(?:Scene\s*)?\d+)/g);
    return parts.map((part, i) => {
      if (part.match(/^@(?:Scene\s*)?\d+$/)) {
        return (
          <span key={i} className="bg-[var(--accent-soft)] px-1 font-semibold text-[var(--accent)]">
            {part}
          </span>
        );
      }

      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className={`relative ${className || ''}`}>
      <div className="relative">
        <div
          ref={backdropRef}
          className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words border border-[var(--border)] bg-[var(--surface-alt)] p-4 font-mono text-[12px] leading-6 text-slate-700"
        >
          {renderHighlights()}
          {value.endsWith('\n') && <br />}
        </div>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          onBlur={() => window.setTimeout(() => setShowSuggestions(false), 150)}
          rows={rows}
          placeholder={placeholder || 'Use @ to reference another scene for continuity.'}
          className="relative w-full resize-y border border-[var(--border)] bg-transparent p-4 font-mono text-[12px] leading-6 text-transparent caret-[var(--text)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-0"
        />
      </div>

      {showSuggestions && filteredScenes.length > 0 && (
        <div className="absolute left-0 z-50 mt-1 w-72 border border-[var(--border)] bg-[var(--surface)] shadow-lg">
          {filteredScenes.map((scene, index) => {
            const sceneNum = scenes.indexOf(scene) + 1;
            const active = index === suggestionIndex;
            return (
              <button
                key={scene.id}
                type="button"
                className={`block w-full border-b border-[var(--border)] px-4 py-3 text-left last:border-b-0 ${active ? 'bg-[var(--accent-soft)]' : 'bg-white hover:bg-[var(--surface-alt)]'}`}
                onClick={() => handleSelectScene(scene)}
                onMouseDown={(e) => e.preventDefault()}
              >
                <div className="font-mono text-[11px] font-bold uppercase tracking-tight text-[var(--text)]">Scene {sceneNum}</div>
                <div className="mt-1 truncate text-sm text-slate-500">{scene.description || 'Untitled scene reference'}</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MentionTextarea;
