import React, { useState, useEffect, useRef } from 'react';

interface ThemeSwitcherProps {
  currentColor: string;
  onChange: (newColor: string) => void;
  onReset: () => void;
  onClose: () => void;
}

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
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  const handleColorInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newColor = e.target.value;
    setLocalColor(newColor);
    onChange(newColor); // Live update from color picker
  };
  
  const handleTextInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalColor(e.target.value);
  };
  
  const handleTextInputBlur = () => {
    // Validate and apply color from text input on blur
    if (/^#[0-9a-f]{6}$/i.test(localColor)) {
        onChange(localColor);
    } else {
        // Revert to last valid color if input is invalid
        setLocalColor(currentColor);
    }
  }

  return (
    <div
      ref={popoverRef}
      className="absolute top-14 right-0 z-20 w-64 bg-[var(--bg-medium)] rounded-lg shadow-soft-out p-4 border border-[var(--bg-light)]"
      onClick={(e) => e.stopPropagation()}
    >
      <p className="text-sm font-semibold text-[var(--text-light)] mb-2">Theme Color</p>
      <div className="flex items-center space-x-2">
        <div className="relative w-10 h-10">
          <input
            type="color"
            value={localColor}
            onChange={handleColorInputChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            aria-label="Color picker"
          />
          <div
            className="w-full h-full rounded-md border-2 border-[var(--bg-light)]"
            style={{ backgroundColor: localColor }}
          />
        </div>
        <input
          type="text"
          value={localColor}
          onChange={handleTextInputChange}
          onBlur={handleTextInputBlur}
          className="w-full p-2 rounded-md input-soft shadow-soft-in uppercase font-mono text-sm"
          aria-label="Hex color code"
        />
      </div>
      <button
        onClick={onReset}
        className="w-full mt-4 py-2 px-3 rounded-full shadow-soft-out text-xs font-medium btn-primary"
      >
        Reset to Default
      </button>
    </div>
  );
};

export default ThemeSwitcher;