import React, { useState, useRef, useEffect } from 'react';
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

    // Sync scroll
    const handleScroll = () => {
        if (textareaRef.current && backdropRef.current) {
            backdropRef.current.scrollTop = textareaRef.current.scrollTop;
        }
    };

    // Handle input changes
    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newValue = e.target.value;
        onChange(newValue);
        checkTrigger(newValue, e.target.selectionStart);
    };

    // Check if we should show suggestions
    const checkTrigger = (text: string, cursorPos: number) => {
        const textBeforeCursor = text.slice(0, cursorPos);
        // Match last @...
        const match = textBeforeCursor.match(/@([a-zA-Z0-9\s]*)$/);
        
        if (match) {
            const query = match[1];
            // Only show if query looks like it could be a scene reference
            // e.g. empty, "S", "Scene", "1", "Scene 1"
            if (query.length < 20 && !query.includes('\n')) {
                setSuggestionQuery(query);
                setShowSuggestions(true);
                setCursorPosition(cursorPos);
                return;
            }
        }
        setShowSuggestions(false);
    };

    // Filter scenes
    const filteredScenes = scenes.filter(scene => {
        const sceneNum = scenes.indexOf(scene) + 1;
        const searchStr = `Scene ${sceneNum}`.toLowerCase();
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
        
        // Restore focus and cursor
        setTimeout(() => {
            if (textareaRef.current) {
                textareaRef.current.focus();
                const newCursorPos = textBeforeAt.length + `@Scene ${sceneNum} `.length;
                textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
            }
        }, 0);
    };

    // Handle keys for navigation
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (showSuggestions && filteredScenes.length > 0) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSuggestionIndex(prev => (prev + 1) % filteredScenes.length);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSuggestionIndex(prev => (prev - 1 + filteredScenes.length) % filteredScenes.length);
            } else if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                handleSelectScene(filteredScenes[suggestionIndex]);
            } else if (e.key === 'Escape') {
                setShowSuggestions(false);
            }
        }
    };

    // Highlight logic
    const renderHighlights = () => {
        // Split by @Scene N or @N
        // Regex: /(@(?:Scene\s*)?\d+)/g
        const parts = value.split(/(@(?:Scene\s*)?\d+)/g);
        return parts.map((part, i) => {
            if (part.match(/^@(?:Scene\s*)?\d+$/)) {
                // Check if valid scene? Optional, but good for color
                return <span key={i} className="text-blue-500 font-semibold bg-blue-500/10 rounded px-0.5 mx-[-2px]">{part}</span>;
            }
            return <span key={i}>{part}</span>;
        });
    };

    return (
        <div className={`relative ${className || ''}`}>
            <div className="relative w-full h-full">
                {/* Backdrop for highlighting */}
                <div 
                    ref={backdropRef}
                    className="absolute inset-0 p-2 text-sm font-sans whitespace-pre-wrap break-words pointer-events-none overflow-hidden"
                    style={{ 
                        color: 'var(--text-dark)', // Base color
                        lineHeight: '1.5', // Must match textarea
                    }}
                >
                    {renderHighlights()}
                    {/* Add a space at the end to prevent layout jump if last char is newline */}
                    {value.endsWith('\n') && <br />}
                </div>

                {/* Actual Textarea */}
                <textarea
                    ref={textareaRef}
                    value={value}
                    onChange={handleChange}
                    onScroll={handleScroll}
                    onKeyDown={handleKeyDown}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    rows={rows}
                    placeholder={placeholder}
                    className="relative w-full p-2 text-sm font-sans bg-transparent rounded-md resize-y input-soft shadow-soft-in focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/50"
                    style={{
                        color: 'transparent',
                        caretColor: 'var(--text-dark)',
                        lineHeight: '1.5', // Must match backdrop
                    }}
                />
            </div>

            {/* Suggestions Dropdown */}
            {showSuggestions && filteredScenes.length > 0 && (
                <div className="absolute z-50 w-64 mt-1 bg-[var(--bg-medium)] border border-[var(--bg-light)] rounded-lg shadow-lg max-h-48 overflow-y-auto left-0">
                    {filteredScenes.map((scene, index) => {
                         const sceneNum = scenes.indexOf(scene) + 1;
                         return (
                            <div
                                key={scene.id}
                                className={`p-2 text-sm cursor-pointer hover:bg-[var(--primary)]/10 ${index === suggestionIndex ? 'bg-[var(--primary)]/20' : ''}`}
                                onClick={() => handleSelectScene(scene)}
                                onMouseDown={(e) => e.preventDefault()} // Prevent blur
                            >
                                <div className="font-semibold text-[var(--text-light)]">Scene {sceneNum}</div>
                                <div className="text-xs text-[var(--text-dark)] truncate">{scene.description.slice(0, 50)}...</div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default MentionTextarea;
