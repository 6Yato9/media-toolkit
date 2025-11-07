'use client';

import { useState, useRef } from 'react';
import { Upload, RefreshCw, Download } from 'lucide-react';

const VIDEO_FORMATS = ['mp4', 'avi', 'mov', 'mkv', 'webm', 'flv', 'wmv', 'mpeg', 'mpg', '3gp'];
const AUDIO_FORMATS = ['mp3', 'wav', 'aac', 'm4a', 'flac', 'ogg', 'wma', 'opus'];
const IMAGE_FORMATS = ['jpg', 'png', 'gif', 'webp', 'bmp', 'tiff', 'svg', 'ico'];
const DOCUMENT_FORMATS = ['pdf', 'docx', 'txt', 'rtf'];

export default function FileConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [targetFormat, setTargetFormat] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setProgress(0);
    setTargetFormat(''); // Clear previous selection
    
    // Auto-suggest format based on file type
    if (selectedFile.type.startsWith('video/')) {
      setTargetFormat('mp4');
    } else if (selectedFile.type.startsWith('audio/')) {
      setTargetFormat('mp3');
    } else if (selectedFile.type.startsWith('image/')) {
      setTargetFormat('png');
    } else if (selectedFile.type.includes('document') || selectedFile.type.includes('text') || selectedFile.name.match(/\.(docx|pdf|txt|rtf)$/i)) {
      setTargetFormat('pdf');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFileSelect(droppedFile);
  };

  const getAvailableFormats = () => {
    if (!file) return [];
    
    // Strict format matching - only show relevant conversions
    if (file.type.startsWith('video/')) {
      // Videos can be converted to other video formats OR audio formats (extract audio)
      return [...VIDEO_FORMATS, ...AUDIO_FORMATS];
    } else if (file.type.startsWith('audio/')) {
      return AUDIO_FORMATS;
    } else if (file.type.startsWith('image/')) {
      return IMAGE_FORMATS;
    } else if (file.type.includes('document') || file.type.includes('text') || file.type.includes('pdf') || file.name.match(/\.(docx|pdf|txt|rtf)$/i)) {
      return DOCUMENT_FORMATS;
    }
    
    // Fallback: return empty array instead of all formats
    return [];
  };

  const handleConvert = async () => {
    if (!file || !targetFormat) return;

    setLoading(true);
    setProgress(0);

    try {
      if (window.electron) {
        // Read the file as ArrayBuffer
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Array.from(new Uint8Array(arrayBuffer));
        
        const result = await window.electron.convertFile({
          fileBuffer: buffer,
          fileName: file.name,
          targetFormat,
          onProgress: (percent: number) => setProgress(percent),
        });

        if (result.success && result.outputPath) {
          alert('File converted successfully!');
          setProgress(100);
        } else {
          alert('Error: ' + (result.error || 'Conversion failed'));
        }
      }
    } catch (error) {
      console.error('Conversion error:', error);
      alert('Failed to convert file');
    } finally {
      setLoading(false);
    }
  };

  const getFileIcon = () => {
    if (!file) return null;
    
    if (file.type.startsWith('video/')) return '🎬';
    if (file.type.startsWith('audio/')) return '🎵';
    if (file.type.startsWith('image/')) return '🖼️';
    if (file.type.includes('document') || file.type.includes('text') || file.type.includes('pdf') || file.name.match(/\.(docx|pdf|txt|rtf)$/i)) return '📄';
    return '📄';
  };

  return (
    <div className="max-w-3xl w-full mx-auto">
      {!file ? (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-4 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-purple-500 transition cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={64} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            Drop your file here
          </h3>
          <p className="text-gray-500 mb-4">
            Supports video, audio, image, and document files
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,audio/*,image/*,.pdf,.docx,.txt,.rtf"
            onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
            className="hidden"
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* File Info */}
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <div className="flex items-center gap-4">
              <div className="text-6xl">{getFileIcon()}</div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-800">
                  {file.name}
                </h3>
                <p className="text-gray-600">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
                <p className="text-sm text-gray-500">
                  {file.type || 'Unknown type'}
                </p>
              </div>
            </div>
          </div>

          {/* Format Selection */}
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Convert to:
            </h3>
            {getAvailableFormats().length > 0 ? (
              <div>
                {file?.type.startsWith('video/') ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-600 mb-2">Video Formats</p>
                      <div className="flex flex-wrap gap-2">
                        {VIDEO_FORMATS.map((format) => (
                          <button
                            key={format}
                            onClick={() => setTargetFormat(format)}
                            className={`px-4 py-2 rounded-lg font-medium uppercase transition ${
                              targetFormat === format
                                ? 'bg-purple-600 text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                          >
                            {format}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600 mb-2">Extract Audio</p>
                      <div className="flex flex-wrap gap-2">
                        {AUDIO_FORMATS.map((format) => (
                          <button
                            key={format}
                            onClick={() => setTargetFormat(format)}
                            className={`px-4 py-2 rounded-lg font-medium uppercase transition ${
                              targetFormat === format
                                ? 'bg-purple-600 text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                          >
                            {format}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {getAvailableFormats().map((format) => (
                      <button
                        key={format}
                        onClick={() => setTargetFormat(format)}
                        className={`px-4 py-2 rounded-lg font-medium uppercase transition ${
                          targetFormat === format
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {format}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-sm text-red-800">
                  This file type is not supported for conversion. Please upload a video, audio, image, or document file.
                </p>
              </div>
            )}
          </div>

          {/* Progress */}
          {loading && (
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-700 font-medium">Converting...</span>
                <span className="text-purple-600 font-semibold">{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-purple-600 h-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            <button
              onClick={handleConvert}
              disabled={!targetFormat || loading || getAvailableFormats().length === 0}
              className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-semibold py-4 rounded-lg flex items-center justify-center gap-2 transition shadow-lg"
            >
              <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Converting...' : targetFormat ? `Convert to ${targetFormat.toUpperCase()}` : 'Select a format'}
            </button>
            <button
              onClick={() => {
                setFile(null);
                setTargetFormat('');
                setProgress(0);
              }}
              className="bg-gray-500 hover:bg-gray-600 text-white font-semibold py-4 px-6 rounded-lg transition"
            >
              New File
            </button>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Tip:</strong> The conversion process happens locally on your device. 
              No files are uploaded to any server.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
