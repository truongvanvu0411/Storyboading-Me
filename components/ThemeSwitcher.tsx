import React, { useEffect, useRef, useState } from 'react';

interface ThemeSwitcherProps {
  currentColor: string;
  onChange: (newColor: string) => void;
  onReset: () => void;
  onClose: () => void;
}

const presetColors = ['#0052FF', '#0F766E', '#B45309', '#B91C1C', '#6D28D9'];

const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ currentColor, onChange, onReset, onClose }) => {
  const [localColor, setLocalColor] = useState(currentColor);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalColor(currentColor);
  }, [currentColor]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleTextInputBlur = () => {
    if (/^#[0-9a-f]{6}$/i.test(localColor)) {
      onChange(localColor);
      return;
    }

    setLocalColor(currentColor);
  };

  return (
    <div ref={popoverRef} className="absolute right-0 top-full z-20 mt-3 w-72 border border-[var(--border)] bg-[var(--surface)] p-4 shadow-lg">
      <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-2">
        <div className="lab-label">Accent Control</div>
        <button type="button" onClick={onClose} className="font-mono text-[10px] uppercase tracking-tight text-slate-400">
          Close
        </button>
      </div>

      <div className="space-y-4">
        <div className="overflow-hidden border border-[var(--border)] bg-[var(--surface-alt)]">
          <div className="h-16" style={{ background: `linear-gradient(135deg, ${localColor}, rgba(255,255,255,0.55))` }} />
          <div className="px-3 py-3">
            <div className="font-mono text-[9px] font-bold uppercase tracking-tight text-slate-400">Live Preview</div>
            <div className="mt-1 text-sm text-slate-600">The shell and workflow highlights update immediately as you tweak the accent.</div>
          </div>
        </div>

        <div>
          <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-tight text-slate-400">Preset Palette</div>
          <div className="flex gap-2">
            {presetColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => {
                  setLocalColor(color);
                  onChange(color);
                }}
                className={`h-9 w-9 border ${currentColor.toLowerCase() === color.toLowerCase() ? 'border-[var(--text)]' : 'border-[var(--border)]'}`}
                style={{ backgroundColor: color }}
                aria-label={`Use accent color ${color}`}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[48px,1fr] gap-3">
          <div className="relative h-12 w-12 border border-[var(--border)]">
            <input
              type="color"
              value={localColor}
              onChange={(e) => {
                const nextColor = e.target.value;
                setLocalColor(nextColor);
                onChange(nextColor);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              aria-label="Color picker"
            />
            <div className="h-full w-full" style={{ backgroundColor: localColor }} />
          </div>

          <input
            type="text"
            value={localColor}
            onChange={(e) => setLocalColor(e.target.value)}
            onBlur={handleTextInputBlur}
            className="lab-input font-mono text-xs uppercase"
            aria-label="Hex color code"
          />
        </div>

        <button type="button" onClick={onReset} className="lab-button w-full">
          Reset to Blueprint
        </button>
      </div>
    </div>
  );
};

export default ThemeSwitcher;
