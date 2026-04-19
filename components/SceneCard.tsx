import React, { useState, useEffect } from 'react';
import { Scene } from '../types';
import MentionTextarea from './MentionTextarea';

interface SceneCardProps {
  scene: Scene;
  sceneNumber: number;
  onUpdate: (id: string, field: keyof Scene, value: string) => void;
  onGenerateImage: (id: string) => void;
  onDelete: (id: string) => void;
  styleReferenceImage: string | null;
  characterReferenceImage: string | null;
  onSetStyleReference: (imageUrl: string) => void;
  onSetCharacterReference: (imageUrl: string) => void;
  allScenes?: Scene[];
}

const LoadingSkeleton: React.FC = () => (
  <div className="w-full aspect-video bg-[var(--bg-dark)] rounded-t-lg animate-pulse flex items-center justify-center">
    <svg className="w-10 h-10 text-[var(--text-dark)]" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 18">
      <path d="M18 0H2a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2Zm-5.5 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4.376 10.481A1 1 0 0 1 16 15H4a1 1 0 0 1-.895-1.447l3.5-7A1 1 0 0 1 7.468 6a.965.965 0 0 1 .9.5l2.775 4.757 1.546-1.887a1 1 0 0 1 1.618.1l2.541 4a1 1 0 0 1 .028 1.011Z"/>
    </svg>
  </div>
);

const EditableField: React.FC<{ label: React.ReactNode; field: keyof Scene; value: string; rows?: number; onUpdate: (field: keyof Scene, value: string) => void }> = ({ label, field, value, rows = 2, onUpdate }) => {
    const [localValue, setLocalValue] = useState(value || '');

    useEffect(() => {
        setLocalValue(value || '');
    }, [value]);

    const handleBlur = () => {
        if (localValue !== value) {
            onUpdate(field, localValue);
        }
    };

    return (
        <div>
            <label className="block text-xs font-semibold text-[var(--text-dark)] mb-1">{label}</label>
            <textarea
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                onBlur={handleBlur}
                rows={rows}
                className="w-full p-2 text-sm rounded-md resize-y input-soft shadow-soft-in"
            />
        </div>
    );
};

const EditableInput: React.FC<{ value: string; onChange: (value: string) => void; className: string }> = ({ value, onChange, className }) => {
    const [localValue, setLocalValue] = useState(value || '');

    useEffect(() => {
        setLocalValue(value || '');
    }, [value]);

    const handleBlur = () => {
        if (localValue !== value) {
            onChange(localValue);
        }
    };

    return (
        <input
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlur}
            className={className}
        />
    );
};

const SceneCard: React.FC<SceneCardProps> = ({ 
    scene, sceneNumber, onUpdate, onGenerateImage, onDelete, 
    styleReferenceImage, characterReferenceImage,
    onSetStyleReference, onSetCharacterReference,
    allScenes = []
}) => {
  const handleInputChange = (field: keyof Scene, value: string) => {
    onUpdate(scene.id, field, value);
  };

  const isStyleReference = scene.imageUrl && scene.imageUrl === styleReferenceImage;
  const isCharacterReference = scene.imageUrl && scene.imageUrl === characterReferenceImage;

  const cardBorderClass = isStyleReference && isCharacterReference ? 'ring-2 ring-purple-400 ring-offset-2 ring-offset-[#2A263D]' 
    : isStyleReference ? 'ring-2 ring-yellow-400 ring-offset-2 ring-offset-[#2A263D]'
    : isCharacterReference ? 'ring-2 ring-blue-400 ring-offset-2 ring-offset-[#2A263D]'
    : '';

  return (
    <div className={`bg-[var(--bg-medium)] rounded-xl shadow-soft-out flex flex-col transition-all duration-300 ${cardBorderClass}`}>
      <div className="relative">
        {scene.isGeneratingImage ? (
          <LoadingSkeleton />
        ) : scene.imageUrl ? (
          <img src={scene.imageUrl} alt={scene.description} className="w-full aspect-video object-cover rounded-t-xl" />
        ) : (
          <div className="w-full aspect-video bg-[var(--bg-dark)]/50 rounded-t-xl flex items-center justify-center">
            <p className="text-[var(--text-dark)] text-sm">No image generated</p>
          </div>
        )}
        <div className="absolute top-2 left-2 bg-black bg-opacity-60 text-white text-xs font-bold px-2 py-1 rounded-full">
          SCENE {sceneNumber}
        </div>
      </div>
      <div className="p-4 space-y-3 flex-grow flex flex-col">
        <div className="flex justify-between items-start gap-2">
            <EditableInput 
                value={scene.part}
                onChange={(val) => handleInputChange('part', val)}
                className="bg-transparent text-lg font-bold text-white w-2/3 p-1 focus:ring-0 rounded-md focus:bg-[var(--bg-light)]"
            />
            <EditableInput 
                value={scene.timecode}
                onChange={(val) => handleInputChange('timecode', val)}
                className="bg-transparent text-sm text-[var(--text-dark)] w-1/3 text-right p-1 focus:ring-0 rounded-md focus:bg-[var(--bg-light)]"
            />
        </div>

        <div>
            <label className="block text-xs font-semibold text-[var(--text-dark)] mb-1">
                <span className="flex justify-between items-center">
                    Description
                    <span className="text-[10px] font-normal opacity-60" title="Type '@' to reference another scene">
                        (Type '@' to link scenes)
                    </span>
                </span>
            </label>
            <MentionTextarea 
                value={scene.description} 
                onChange={(val) => handleInputChange('description', val)} 
                scenes={allScenes}
                rows={3}
            />
        </div>
        
        <div className="grid grid-cols-2 gap-2">
            <EditableField label="Camera Movement" field="cameraMovement" value={scene.cameraMovement} rows={2} onUpdate={handleInputChange} />
            <EditableField label="Character Expression" field="characterExpression" value={scene.characterExpression} rows={2} onUpdate={handleInputChange} />
        </div>
        
        <EditableField label="Assets / Props" field="assets" value={scene.assets} rows={2} onUpdate={handleInputChange} />
        
        <div className="grid grid-cols-2 gap-2">
            <EditableField label="Setting / Context" field="setting" value={scene.setting} rows={2} onUpdate={handleInputChange} />
            <EditableField label="Lighting" field="lighting" value={scene.lighting} rows={2} onUpdate={handleInputChange} />
        </div>

        <EditableField label="Lyrics" field="lyrics" value={scene.lyrics} rows={2} onUpdate={handleInputChange} />
        
        <div className="mt-auto pt-3 flex items-center gap-2">
           <button
                onClick={() => onGenerateImage(scene.id)}
                disabled={scene.isGeneratingImage}
                className="flex-grow flex items-center justify-center px-3 py-2 text-sm font-medium rounded-full shadow-soft-out btn-primary"
            >
                {scene.isGeneratingImage ? (
                  <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                  </svg>
                )}
                {scene.imageUrl ? 'Regenerate' : 'Generate'}
            </button>
            
            {scene.imageUrl && (
              <div className="flex gap-2">
                 {/* Style Ref Button */}
                 <button
                    onClick={() => onSetStyleReference(scene.imageUrl!)}
                    className={`p-2 rounded-full shadow-soft-out transition-all duration-200 ${isStyleReference ? 'bg-yellow-400 text-black' : 'text-[var(--text-dark)] bg-[var(--bg-medium)] hover:text-white hover:bg-[var(--bg-light)]'}`}
                    aria-label={isStyleReference ? "Unset as style reference" : "Set as style reference"}
                    title={isStyleReference ? "Unset as style reference" : "Set as style reference"}
                >
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4 2a2 2 0 00-2 2v11a3 3 0 106 0V4a2 2 0 00-2-2H4zm1 14a1 1 0 100-2 1 1 0 000 2zm5-1.757l4.9-4.9a2 2 0 000-2.828L13.485 5.1a2 2 0 00-2.828 0L10 5.757v8.486zM16 18H9.071l6-6H16a2 2 0 012 2v2a2 2 0 01-2 2z" clipRule="evenodd" />
                    </svg>
                 </button>

                 {/* Character Ref Button */}
                 <button
                    onClick={() => onSetCharacterReference(scene.imageUrl!)}
                    className={`p-2 rounded-full shadow-soft-out transition-all duration-200 ${isCharacterReference ? 'bg-blue-400 text-black' : 'text-[var(--text-dark)] bg-[var(--bg-medium)] hover:text-white hover:bg-[var(--bg-light)]'}`}
                    aria-label={isCharacterReference ? "Unset as character reference" : "Set as character reference"}
                    title={isCharacterReference ? "Unset as character reference" : "Set as character reference"}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                 </button>
              </div>
            )}
            
            <button
                onClick={() => onDelete(scene.id)}
                className="p-2 text-[var(--text-dark)] bg-[var(--bg-medium)] hover:text-red-400 hover:bg-[var(--bg-light)] rounded-full shadow-soft-out transition-colors"
                aria-label="Delete scene"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                </svg>
            </button>
        </div>
      </div>
    </div>
  );
};

export default SceneCard;