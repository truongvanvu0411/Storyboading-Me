import React, { useState, useRef } from 'react';

interface ProjectSetupProps {
  onGenerate: (lyrics: string, concept: string, storyIdea: string, audioFile: File | null, language: string) => void;
  onImport: (file: File) => void;
  isLoading: boolean;
}

const ProjectSetup: React.FC<ProjectSetupProps> = ({ onGenerate, onImport, isLoading }) => {
  const [lyrics, setLyrics] = useState('');
  const [concept, setConcept] = useState('');
  const [storyIdea, setStoryIdea] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [language, setLanguage] = useState('Vietnamese');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lyrics.trim() || !concept.trim()) {
      setError('Please fill in both lyrics and the overall concept.');
      return;
    }
    setError('');
    onGenerate(lyrics, concept, storyIdea, audioFile, language);
  };

  const handleAudioFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setAudioFile(file);
    }
    if(event.target) {
      event.target.value = '';
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImport(file);
    }
    // Reset file input value to allow importing the same file again
    if(event.target) {
      event.target.value = '';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: 'var(--bg-dark)' }}>
      <div className="w-full max-w-2xl mx-auto bg-[var(--bg-medium)] rounded-2xl p-8 space-y-8 shadow-soft-out">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-[var(--text-light)] tracking-tight">MV Storyboard AI</h1>
          <p className="mt-2 text-lg text-[var(--text-dark)]">Bring your music video vision to life.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="lyrics" className="block text-sm font-medium text-[var(--text-dark)] mb-2">
              Song Lyrics
            </label>
            <textarea
              id="lyrics"
              rows={8}
              className="w-full rounded-lg p-3 placeholder-[var(--text-dark)]/50 input-soft shadow-soft-in"
              placeholder="Paste the full lyrics of your song here..."
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              disabled={isLoading}
            />
          </div>
          <div>
            <label htmlFor="concept" className="block text-sm font-medium text-[var(--text-dark)] mb-2">
              Overall Concept / Vibe
            </label>
            <input
              id="concept"
              type="text"
              className="w-full rounded-lg p-3 placeholder-[var(--text-dark)]/50 input-soft shadow-soft-in"
              placeholder="e.g., '80s sci-fi retro, melancholic, neon lights'"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              disabled={isLoading}
            />
          </div>
          <div>
            <label htmlFor="storyIdea" className="block text-sm font-medium text-[var(--text-dark)] mb-2">
              Story Idea / Plot (Optional)
            </label>
            <textarea
              id="storyIdea"
              rows={4}
              className="w-full rounded-lg p-3 placeholder-[var(--text-dark)]/50 input-soft shadow-soft-in"
              placeholder="Briefly describe the story or plot points you want to include..."
              value={storyIdea}
              onChange={(e) => setStoryIdea(e.target.value)}
              disabled={isLoading}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
                <label className="block text-sm font-medium text-[var(--text-dark)] mb-2">
                Song Audio (Optional)
                </label>
                <input
                type="file"
                ref={audioInputRef}
                onChange={handleAudioFileChange}
                className="hidden"
                accept="audio/mpeg,audio/wav,audio/ogg,audio/flac"
                disabled={isLoading}
                />
                {audioFile ? (
                <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-dark)] shadow-soft-in">
                    <div className="flex items-center space-x-3 overflow-hidden">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[var(--primary)] flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M18 3a1 1 0 00-1.196-.98l-10 2A1 1 0 006 5v9.114A4.369 4.369 0 005 14c-1.657 0-3 1.343-3 3s1.343 3 3 3 3-1.343 3-3V7.82l8-1.6v5.894A4.37 4.37 0 0015 12c-1.657 0-3 1.343-3 3s1.343 3 3 3 3-1.343 3-3V3z" />
                    </svg>
                    <p className="text-sm text-ellipsis overflow-hidden whitespace-nowrap text-[var(--text-light)]" title={audioFile.name}>{audioFile.name}</p>
                    </div>
                    <button
                    type="button"
                    onClick={() => setAudioFile(null)}
                    disabled={isLoading}
                    className="p-1 rounded-full hover:bg-[var(--bg-light)] text-[var(--text-dark)] hover:text-red-400"
                    aria-label="Remove audio file"
                    >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    </button>
                </div>
                ) : (
                <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    disabled={isLoading}
                    className="w-full flex items-center justify-center p-3 rounded-lg text-sm font-medium border-2 border-dashed border-[var(--bg-light)] hover:border-[var(--primary)] text-[var(--text-dark)] hover:text-[var(--text-light)] transition"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                    </svg>
                    Upload Song
                </button>
                )}
            </div>

            <div>
                <label className="block text-sm font-medium text-[var(--text-dark)] mb-2">Output Language</label>
                <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full p-3 rounded-lg input-soft shadow-soft-in appearance-none cursor-pointer"
                    disabled={isLoading}
                >
                    <option value="Vietnamese">Vietnamese (Tiếng Việt)</option>
                    <option value="English">English</option>
                    <option value="Japanese">Japanese (日本語)</option>
                </select>
            </div>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center py-3 px-4 rounded-full shadow-soft-out text-sm font-medium btn-primary"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </>
              ) : (
                'Generate Storyboard'
              )}
            </button>
          </div>
        </form>
        <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-[var(--bg-light)]"></div>
            <span className="flex-shrink mx-4 text-[var(--text-dark)] text-sm">Or</span>
            <div className="flex-grow border-t border-[var(--bg-light)]"></div>
        </div>
        <div>
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept=".zip"
                disabled={isLoading}
            />
            <button
                onClick={handleImportClick}
                disabled={isLoading}
                className="w-full flex justify-center items-center py-3 px-4 rounded-full shadow-soft-out text-sm font-medium btn-primary border-[var(--primary-dark)]"
            >
                Import Project (.zip)
            </button>
        </div>
      </div>
    </div>
  );
};

export default ProjectSetup;