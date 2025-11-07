'use client';

import { useState, useRef } from 'react';
import { Upload, Scissors, Save, Trash2 } from 'lucide-react';

interface Cut {
  id: string;
  time: number;
}

export default function AudioEditor() {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [loading, setLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('audio/')) {
      alert('Please select an audio file');
      return;
    }

    setAudioFile(file);
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    setCuts([]);
    setTrimStart(0);
    setTrimEnd(0);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      const dur = audioRef.current.duration;
      setDuration(dur);
      setTrimEnd(dur);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const addCut = () => {
    const newCut: Cut = {
      id: Date.now().toString(),
      time: currentTime,
    };
    setCuts([...cuts, newCut].sort((a, b) => a.time - b.time));
  };

  const removeCut = (id: string) => {
    setCuts(cuts.filter(cut => cut.id !== id));
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const time = percentage * duration;
    
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSave = async () => {
    if (!audioFile) return;
    
    setLoading(true);
    try {
      if (window.electron) {
        const result = await window.electron.editAudio({
          filePath: audioUrl,
          fileName: audioFile.name,
          cuts: cuts.map(c => c.time),
          trimStart,
          trimEnd,
        });

        if (result.success && result.outputPath) {
          alert('Audio saved successfully!');
        } else {
          alert('Error: ' + (result.error || 'Failed to save audio'));
        }
      }
    } catch (error) {
      console.error('Save error:', error);
      alert('Failed to save audio');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl w-full mx-auto">
      {!audioFile ? (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-4 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-purple-500 transition cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={64} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            Drop your audio file here
          </h3>
          <p className="text-gray-500 mb-4">or click to browse files</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
            className="hidden"
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Audio Player */}
          <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg p-8">
            <audio
              ref={audioRef}
              src={audioUrl}
              controls
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              className="w-full"
            />
            <div className="mt-4 text-white text-center">
              <p className="font-semibold">{audioFile.name}</p>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Timeline</h3>
            
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>

            <div
              onClick={handleTimelineClick}
              className="relative h-20 bg-gray-200 rounded-lg cursor-pointer overflow-hidden"
            >
              <div
                className="absolute top-0 bottom-0 bg-purple-200 opacity-50"
                style={{
                  left: `${(trimStart / duration) * 100}%`,
                  right: `${((duration - trimEnd) / duration) * 100}%`,
                }}
              />

              <div
                className="absolute top-0 bottom-0 w-1 bg-purple-600"
                style={{ left: `${(currentTime / duration) * 100}%` }}
              />

              {cuts.map((cut) => (
                <div
                  key={cut.id}
                  className="absolute top-0 bottom-0 w-0.5 bg-red-500"
                  style={{ left: `${(cut.time / duration) * 100}%` }}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Trim Start: {formatTime(trimStart)}
                </label>
                <input
                  type="range"
                  min="0"
                  max={duration}
                  step="0.1"
                  value={trimStart}
                  onChange={(e) => setTrimStart(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Trim End: {formatTime(trimEnd)}
                </label>
                <input
                  type="range"
                  min="0"
                  max={duration}
                  step="0.1"
                  value={trimEnd}
                  onChange={(e) => setTrimEnd(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          </div>

          {cuts.length > 0 && (
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Cuts ({cuts.length})
              </h3>
              <div className="space-y-2">
                {cuts.map((cut) => (
                  <div
                    key={cut.id}
                    className="flex items-center justify-between bg-gray-50 p-3 rounded-lg"
                  >
                    <span className="text-gray-700">Cut at {formatTime(cut.time)}</span>
                    <button
                      onClick={() => removeCut(cut.id)}
                      className="text-red-500 hover:text-red-700 transition"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-4">
            <button
              onClick={addCut}
              className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2 transition"
            >
              <Scissors size={20} />
              Add Cut at {formatTime(currentTime)}
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2 transition"
            >
              <Save size={20} />
              {loading ? 'Processing...' : 'Save Audio'}
            </button>
            <button
              onClick={() => {
                setAudioFile(null);
                setAudioUrl('');
                setCuts([]);
              }}
              className="bg-gray-500 hover:bg-gray-600 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              New Audio
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
