'use client';

import { useState } from 'react';
import { Download, Video, Music } from 'lucide-react';

export default function Home() {
  const [url, setUrl] = useState('');
  const [type, setType] = useState<'video' | 'audio'>('video');
  const [quality, setQuality] = useState('720p');
  const [format, setFormat] = useState('mp3');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDownload = async () => {
    if (!url) {
      setError('Please enter a YouTube URL');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Check if running in Electron
      if (window.electron) {
        // Use Electron IPC
        const result = await window.electron.downloadVideo({
          url,
          type,
          quality: type === 'video' ? quality : undefined,
          format: type === 'audio' ? format : undefined,
        });

        if (!result.success) {
          throw new Error(result.error || 'Download failed');
        }

        if (result.filePath && result.fileName) {
          // Ask user where to save the file
          const saveResult = await window.electron.saveFile({
            sourcePath: result.filePath,
            fileName: result.fileName,
          });

          if (!saveResult.success && !saveResult.canceled) {
            throw new Error(saveResult.error || 'Failed to save file');
          }
        }
      } else {
        // Use web API (fallback for development/browser)
        const params = new URLSearchParams({
          url,
          type,
          ...(type === 'video' ? { quality } : { format }),
        });

        const response = await fetch(`/api/download?${params}`);
        
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Download failed');
        }

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `youtube-${type}-${Date.now()}.${type === 'video' ? 'mp4' : format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(downloadUrl);
        document.body.removeChild(a);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">YouTube Downloader</h1>
          <p className="text-gray-600">Download videos or audio from YouTube</p>
        </div>

        <div className="space-y-6">
          {/* URL Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              YouTube URL
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition text-black"
            />
          </div>

          {/* Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Download Type
            </label>
            <div className="flex gap-4">
              <button
                onClick={() => setType('video')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition ${
                  type === 'video'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Video size={20} />
                Video
              </button>
              <button
                onClick={() => setType('audio')}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition ${
                  type === 'audio'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Music size={20} />
                Audio
              </button>
            </div>
          </div>

          {/* Quality/Format Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              {type === 'video' ? 'Video Quality' : 'Audio Format'}
            </label>
            {type === 'video' ? (
              <div className="grid grid-cols-4 gap-2">
                {['1080p', '720p', '480p', '360p'].map((q) => (
                  <button
                    key={q}
                    onClick={() => setQuality(q)}
                    className={`px-4 py-2 rounded-lg font-medium transition ${
                      quality === q
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {['mp3', 'mp4'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`px-4 py-3 rounded-lg font-medium uppercase transition ${
                      format === f
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Download Button */}
          <button
            onClick={handleDownload}
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-semibold py-4 rounded-lg flex items-center justify-center gap-2 transition shadow-lg hover:shadow-xl disabled:cursor-not-allowed"
          >
            <Download size={20} />
            {loading ? 'Downloading...' : 'Download'}
          </button>
        </div>
      </div>
    </div>
  );
}
