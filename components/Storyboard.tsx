import React, { useState } from 'react';
import {
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Scene } from '../types';
import SceneCard from './SceneCard';
import ThemeSwitcher from './ThemeSwitcher';

interface StoryboardProps {
  scenes: Scene[];
  setScenes: React.Dispatch<React.SetStateAction<Scene[]>>;
  onGenerateImage: (id: string) => void;
  onReset: () => void;
  onExport: () => void;
  styleReferenceImage: string | null;
  characterReferenceImage: string | null;
  onSetStyleReference: (imageUrl: string) => void;
  onSetCharacterReference: (imageUrl: string) => void;
  onPasteStyleReference: (base64Image: string) => void;
  onPasteCharacterReference: (base64Image: string) => void;
  themeColor: string;
  onThemeColorChange: (color: string) => void;
}

const ReferenceUploader: React.FC<{ 
    onPaste: (base64: string) => void, 
    title: string, 
    subtitle: string, 
    icon?: React.ReactNode 
}> = ({ onPaste, title, subtitle, icon }) => {
    const [isPasting, setIsPasting] = useState(false);
    const [error, setError] = useState('');
  
    const handlePaste = async (event: React.ClipboardEvent<HTMLDivElement>) => {
      event.preventDefault();
      setError('');
      setIsPasting(true);
  
      const items = event.clipboardData.items;
      let imageFile: File | null = null;
  
      for (const index in items) {
        const item = items[index];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          imageFile = item.getAsFile();
          break;
        }
      }
  
      if (imageFile) {
        const reader = new FileReader();
        reader.onloadend = () => {
          onPaste(reader.result as string);
          setIsPasting(false);
        };
        reader.onerror = () => {
          setError('Could not read the pasted image.');
          setIsPasting(false);
        };
        reader.readAsDataURL(imageFile);
      } else {
        setError('No image found on clipboard. Please copy an image first.');
        setIsPasting(false);
        setTimeout(() => setError(''), 3000);
      }
    };
  
    return (
      <div
        onPaste={handlePaste}
        tabIndex={0}
        className="h-full p-6 bg-[var(--bg-dark)] border-2 border-dashed border-[var(--bg-light)] rounded-xl text-center cursor-pointer hover:border-[var(--primary)] hover:bg-[var(--bg-medium)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2 focus:ring-offset-[var(--bg-dark)] transition-all flex flex-col items-center justify-center"
        aria-label={`Paste area for ${title}`}
      >
        {icon || (
             <svg className="mx-auto h-12 w-12 text-[var(--text-dark)]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
        )}
        <h3 className="mt-2 text-sm font-medium text-white">{title}</h3>
        <p className="mt-1 text-xs text-[var(--text-dark)]">{subtitle}</p>
        <p className="mt-1 text-[10px] text-[var(--text-dark)] opacity-70">(Click & Paste Ctrl+V)</p>
        {isPasting && <p className="mt-2 text-xs text-[var(--primary)]">Processing image...</p>}
        {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
      </div>
    );
};

const ActiveReferenceCard: React.FC<{
    image: string,
    title: string,
    onClear: () => void
}> = ({ image, title, onClear }) => (
    <div className="h-full p-4 bg-[var(--bg-medium)] rounded-xl shadow-soft-out flex items-center gap-4">
        <img src={image} alt={title} className="w-24 h-auto aspect-video object-cover rounded-lg shadow-soft-out" />
        <div className="flex-grow min-w-0">
            <h3 className="font-semibold text-lg text-white truncate">{title}</h3>
            <p className="text-sm text-[var(--text-dark)] line-clamp-2">Reference active.</p>
        </div>
        <button
            onClick={onClear}
            className="flex-shrink-0 p-2 text-[var(--text-dark)] bg-[var(--bg-dark)] hover:text-red-400 hover:bg-[var(--bg-light)] rounded-full shadow-soft-in transition-colors"
            aria-label={`Clear ${title}`}
            title={`Clear ${title}`}
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>
    </div>
);

interface SortableSceneCardProps {
  scene: Scene;
  index: number;
  onUpdate: (id: string, field: keyof Scene, value: string) => void;
  onGenerateImage: (id: string) => void;
  onDelete: (id: string) => void;
  styleReferenceImage: string | null;
  characterReferenceImage: string | null;
  onSetStyleReference: (imageUrl: string) => void;
  onSetCharacterReference: (imageUrl: string) => void;
  allScenes: Scene[];
}

const SortableSceneCard: React.FC<SortableSceneCardProps> = ({ scene, index, ...props }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: scene.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 'auto',
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <SceneCard
        scene={scene}
        sceneNumber={index + 1}
        {...props}
      />
    </div>
  );
};

const Storyboard: React.FC<StoryboardProps> = ({ 
    scenes, setScenes, onGenerateImage, onReset, onExport, 
    styleReferenceImage, characterReferenceImage,
    onSetStyleReference, onSetCharacterReference,
    onPasteStyleReference, onPasteCharacterReference,
    themeColor, onThemeColorChange 
}) => {
  const [isThemeSwitcherOpen, setIsThemeSwitcherOpen] = useState(false);
  
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setScenes((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };
  
  const handleUpdateScene = (id: string, field: keyof Scene, value: string) => {
    setScenes(prevScenes =>
      prevScenes.map(s => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleDeleteScene = (id: string) => {
    setScenes(prevScenes => prevScenes.filter(s => s.id !== id));
  };

  const handleAddScene = () => {
    const newScene: Scene = {
      id: self.crypto.randomUUID(),
      part: 'New Scene',
      timecode: '0:00 - 0:00',
      description: 'A new scene description.',
      cameraMovement: '',
      assets: '',
      characterExpression: '',
      setting: '',
      lighting: '',
      lyrics: 'New lyrics.',
      imageUrl: undefined,
      isGeneratingImage: false,
    };
    setScenes(prevScenes => [...prevScenes, newScene]);
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap justify-between items-center mb-8 gap-4">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-light)]">Your Storyboard</h1>
        <div className="flex items-center space-x-2 sm:space-x-4">
          <button
            onClick={handleAddScene}
            className="px-4 py-2 rounded-full shadow-soft-out text-sm font-medium btn-primary"
          >
            + Add Scene
          </button>
          <button
            onClick={onExport}
            className="px-4 py-2 rounded-full shadow-soft-out text-sm font-medium btn-primary"
          >
            Export Project
          </button>
          <div className="relative">
                <button
                    onClick={() => setIsThemeSwitcherOpen(prev => !prev)}
                    className="p-2.5 rounded-full shadow-soft-out text-sm font-medium btn-primary"
                    aria-label="Change theme color"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M17.293 3.293A1 1 0 0118 4v12a1 1 0 01-1.707.707L13 13.414V17a1 1 0 01-2 0v-5a1 1 0 011-1 1 1 0 100-2h-3a1 1 0 00-1 1v5a1 1 0 11-2 0v-3.586L3.293 16.707A1 1 0 012 16V4a1 1 0 011.707-.707L8 8.586 11.707 4.88A1 1 0 0113 4h4.293z" />
                    </svg>
                </button>
                {isThemeSwitcherOpen && (
                    <ThemeSwitcher 
                        currentColor={themeColor}
                        onChange={onThemeColorChange}
                        onReset={() => onThemeColorChange('#9D94FF')}
                        onClose={() => setIsThemeSwitcherOpen(false)}
                    />
                )}
            </div>
          <button
            onClick={onReset}
            className="px-4 py-2 rounded-full shadow-soft-out text-sm font-medium btn-primary bg-[var(--bg-light)] border-[var(--bg-light)] hover:bg-red-500/80"
          >
            Start Over
          </button>
        </div>
      </header>
      
      {/* References Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Style Reference */}
          <div>
            {styleReferenceImage ? (
                <ActiveReferenceCard 
                    image={styleReferenceImage} 
                    title="Style Reference" 
                    onClear={() => onSetStyleReference(styleReferenceImage)} 
                />
            ) : (
                <ReferenceUploader 
                    onPaste={onPasteStyleReference} 
                    title="Set Style Reference"
                    subtitle="Paste an image to control the artistic style"
                    icon={
                        <svg className="mx-auto h-12 w-12 text-[var(--text-dark)]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                        </svg>
                    }
                />
            )}
          </div>

          {/* Character Reference */}
          <div>
            {characterReferenceImage ? (
                <ActiveReferenceCard 
                    image={characterReferenceImage} 
                    title="Character Reference" 
                    onClear={() => onSetCharacterReference(characterReferenceImage)} 
                />
            ) : (
                <ReferenceUploader 
                    onPaste={onPasteCharacterReference} 
                    title="Set Character Reference"
                    subtitle="Paste an image to keep the main character consistent"
                    icon={
                        <svg className="mx-auto h-12 w-12 text-[var(--text-dark)]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                    }
                />
            )}
          </div>
      </div>

      {scenes.length === 0 ? (
        <div className="text-center py-20">
            <p className="text-[var(--text-dark)]">No scenes yet. Click "+ Add Scene" to get started!</p>
        </div>
      ) : (
        <DndContext 
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext 
            items={scenes.map(s => s.id)}
            strategy={rectSortingStrategy}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {scenes.map((scene, index) => (
                <SortableSceneCard
                    key={scene.id}
                    scene={scene}
                    index={index}
                    onUpdate={handleUpdateScene}
                    onGenerateImage={onGenerateImage}
                    onDelete={handleDeleteScene}
                    styleReferenceImage={styleReferenceImage}
                    characterReferenceImage={characterReferenceImage}
                    onSetStyleReference={onSetStyleReference}
                    onSetCharacterReference={onSetCharacterReference}
                    allScenes={scenes}
                />
                ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
};

export default Storyboard;