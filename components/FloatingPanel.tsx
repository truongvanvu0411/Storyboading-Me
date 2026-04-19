import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

interface FloatingPanelProps {
  title: string;
  eyebrow?: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  widthClassName?: string;
}

const FloatingPanel: React.FC<FloatingPanelProps> = ({
  title,
  eyebrow,
  description,
  onClose,
  children,
  footer,
  widthClassName = 'max-w-3xl',
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/40 p-4 sm:items-center sm:p-6">
      <div className="absolute inset-0" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`relative flex max-h-[88vh] w-full flex-col overflow-hidden border border-[var(--border)] bg-[var(--surface)] shadow-2xl outline-none ${widthClassName}`}
      >
        <div className="flex justify-center border-b border-[var(--border)] bg-[var(--surface-alt)] py-3 sm:hidden">
          <div className="h-1.5 w-14 rounded-full bg-slate-300" />
        </div>
        <div className="border-b border-[var(--border)] bg-[var(--surface-alt)] px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              {eyebrow && <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-tight text-[var(--accent)]">{eyebrow}</div>}
              <h3 id={titleId} className="text-2xl font-extrabold uppercase tracking-[-0.06em] text-[var(--text)] sm:text-3xl">{title}</h3>
              {description && <p id={descriptionId} className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{description}</p>}
            </div>
            <button type="button" onClick={onClose} className="lab-button px-3 py-2">
              Close
            </button>
          </div>
        </div>

        <div className="overflow-y-auto bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(238,243,246,0.78))] px-5 py-5 sm:px-6 sm:py-6">
          {children}
        </div>

        {footer && <div className="border-t border-[var(--border)] bg-[var(--surface-alt)] px-5 py-4 sm:px-6">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

export default FloatingPanel;
