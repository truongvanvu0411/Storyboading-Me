import React, { useState } from 'react';
import JSZip from 'jszip';
import { Scene } from './types';
import { generateStoryboardStructure, generateSceneImage } from './services/geminiService';
import { applyTheme } from './utils/colorUtils';
import ProjectSetup from './components/ProjectSetup';
import Storyboard from './components/Storyboard';

function App() {
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'setup' | 'storyboard'>('setup');
  
  const [styleReferenceImage, setStyleReferenceImage] = useState<string | null>(null);
  const [characterReferenceImage, setCharacterReferenceImage] = useState<string | null>(null);

  const [themeColor, setThemeColor] = useState<string>(
    () => localStorage.getItem('themeColor') || '#9D94FF'
  );

  // Apply theme whenever the color changes
  React.useEffect(() => {
    try {
      applyTheme(themeColor);
      localStorage.setItem('themeColor', themeColor);
    } catch (e) { console.error("Failed to apply theme", e); }
  }, [themeColor]);


  const handleGenerateStoryboard = async (lyrics: string, concept: string, storyIdea: string, audioFile: File | null, language: string) => {
    if (audioFile && audioFile.size > 10 * 1024 * 1024) {
      setError("Audio file is too large (max 10MB). Please use a smaller file or shorter clip for faster processing.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const sceneSuggestions = await generateStoryboardStructure(lyrics, concept, storyIdea, audioFile, language);
      const newScenes: Scene[] = sceneSuggestions.map(s => ({
        ...s,
        id: self.crypto.randomUUID(),
        cameraMovement: s.cameraMovement || '',
        assets: s.assets || '',
        setting: s.setting || '',
        lighting: s.lighting || '',
        characterExpression: s.characterExpression || '',
        imageUrl: undefined,
        isGeneratingImage: false,
      }));
      setScenes(newScenes);
      setView('storyboard');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
      setView('setup'); // Stay on setup view if error
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateImage = async (id: string) => {
    const sceneIndex = scenes.findIndex(s => s.id === id);
    const scene = scenes[sceneIndex];
    if (!scene) return;

    // Parse description for references like @1, @Scene 1
    let referencedSceneImage: string | null = null;
    // Match @1, @Scene 1, @Scene1, etc.
    const match = scene.description.match(/@(?:Scene\s*)?(\d+)/i);
    if (match) {
        const refSceneNum = parseInt(match[1], 10);
        // User sees 1-based index
        const refSceneIndex = refSceneNum - 1;
        if (refSceneIndex >= 0 && refSceneIndex < scenes.length && refSceneIndex !== sceneIndex) {
            const refScene = scenes[refSceneIndex];
            if (refScene.imageUrl) {
                referencedSceneImage = refScene.imageUrl;
                console.log(`Found reference to Scene ${refSceneNum} for context.`);
            }
        }
    }

    setScenes(prev => prev.map(s => (s.id === id ? { ...s, isGeneratingImage: true } : s)));
    try {
      const imageUrl = await generateSceneImage(
        scene.description, 
        scene.cameraMovement,
        scene.assets,
        scene.setting,
        scene.lighting,
        scene.characterExpression,
        styleReferenceImage, 
        characterReferenceImage,
        referencedSceneImage
      );
      setScenes(prev => prev.map(s => (s.id === id ? { ...s, imageUrl, isGeneratingImage: false } : s)));
    } catch (e) {
      console.error("Image generation failed for scene", id, e);
      setScenes(prev => prev.map(s => (s.id === id ? { ...s, isGeneratingImage: false } : s)));
      // Optionally, show a toast notification for image generation failure
    }
  };

  const handleSetStyleReference = (imageUrl: string) => {
    // If clicking the same image that is already the reference, unset it.
    if (styleReferenceImage === imageUrl) {
      setStyleReferenceImage(null);
    } else {
      setStyleReferenceImage(imageUrl);
    }
  };

  const handleSetCharacterReference = (imageUrl: string) => {
      if (characterReferenceImage === imageUrl) {
          setCharacterReferenceImage(null);
      } else {
          setCharacterReferenceImage(imageUrl);
      }
  };

  const handlePasteStyleReference = (base64Image: string) => {
    setStyleReferenceImage(base64Image);
  }

  const handlePasteCharacterReference = (base64Image: string) => {
      setCharacterReferenceImage(base64Image);
  }
  
  const handleReset = () => {
    setScenes([]);
    setError(null);
    setIsLoading(false);
    setStyleReferenceImage(null);
    setCharacterReferenceImage(null);
    setView('setup');
  }

  const handleExport = async () => {
    if (scenes.length === 0) {
        setError("There's nothing to export yet!");
        return;
    }

    try {
        const zip = new JSZip();
        const imagesFolder = zip.folder("images");
        if (!imagesFolder) {
            throw new Error("Could not create images folder in zip.");
        }

        const scenesForExport = JSON.parse(JSON.stringify(scenes));

        for (const scene of scenesForExport) {
            if (scene.imageUrl) {
                const [header, base64Data] = scene.imageUrl.split(',');
                if (!base64Data) continue;

                const mimeTypeMatch = header.match(/:(.*?);/);
                const extension = mimeTypeMatch ? mimeTypeMatch[1].split('/')[1] : 'jpg';
                const filename = `images/${scene.id}.${extension}`;
                
                imagesFolder.file(filename.replace('images/', ''), base64Data, { base64: true });
                scene.imageUrl = filename; // Replace data URL with file path
            }
        }

        zip.file("storyboard.json", JSON.stringify({ scenes: scenesForExport, styleReferenceImage: null }, null, 2));

        const blob = await zip.generateAsync({ type: "blob" });
        
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `storyboard-export-${new Date().toISOString().split('T')[0]}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);

    } catch(e) {
        setError(e instanceof Error ? e.message : "Failed to export project.");
    }
  };

    const handleImport = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
        const zip = await JSZip.loadAsync(file);
        const storyboardFile = zip.file("storyboard.json");
        if (!storyboardFile) {
            throw new Error("Invalid project file: storyboard.json not found.");
        }
        const content = await storyboardFile.async("string");
        const data = JSON.parse(content);

        const importedScenes: Scene[] = data.scenes;
        
        for (const scene of importedScenes) {
            if (scene.imageUrl) { // e.g., "images/scene-id.jpg"
                const imageFile = zip.file(scene.imageUrl);
                if (imageFile) {
                    const base64Data = await imageFile.async("base64");
                    const extension = scene.imageUrl.split('.').pop() || 'jpeg';
                    scene.imageUrl = `data:image/${extension};base64,${base64Data}`;
                }
            }
        }

        setScenes(importedScenes);
        setStyleReferenceImage(null); 
        setCharacterReferenceImage(null);
        setView('storyboard');

    } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to import project. The file might be corrupted or in the wrong format.");
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="App">
       {error && (
        <div className="bg-red-500/20 border border-red-500/50 text-red-300 p-4 fixed top-5 left-1/2 -translate-x-1/2 z-50 rounded-lg shadow-lg max-w-md w-full">
          <p><strong>Error:</strong> {error}</p>
          <button onClick={() => setError(null)} className="absolute top-1/2 right-4 -translate-y-1/2 font-bold text-2xl text-red-300 hover:text-white">&times;</button>
        </div>
      )}
      {view === 'setup' ? (
        <ProjectSetup onGenerate={handleGenerateStoryboard} onImport={handleImport} isLoading={isLoading} />
      ) : (
        <Storyboard 
          scenes={scenes} 
          setScenes={setScenes} 
          onGenerateImage={handleGenerateImage} 
          onReset={handleReset}
          onExport={handleExport}
          styleReferenceImage={styleReferenceImage}
          characterReferenceImage={characterReferenceImage}
          onSetStyleReference={handleSetStyleReference}
          onSetCharacterReference={handleSetCharacterReference}
          onPasteStyleReference={handlePasteStyleReference}
          onPasteCharacterReference={handlePasteCharacterReference}
          themeColor={themeColor}
          onThemeColorChange={setThemeColor}
        />
      )}
    </div>
  );
}

export default App;