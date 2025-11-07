'use client';

import { useState } from 'react';
import { Download, Video, Music, Scissors, RefreshCw, ArrowLeft } from 'lucide-react';
import YouTubeDownload from './components/YouTubeDownload';
import VideoEditor from './components/VideoEditor';
import AudioEditor from './components/AudioEditor';
import FileConverter from './components/FileConverter';

type Page = 'home' | 'youtube' | 'video-edit' | 'audio-edit' | 'converter';

export default function Home() {
  const [currentPage, setCurrentPage] = useState<Page>('home');

  const renderPage = () => {
    switch (currentPage) {
      case 'youtube':
        return <YouTubeDownload />;
      case 'video-edit':
        return <VideoEditor />;
      case 'audio-edit':
        return <AudioEditor />;
      case 'converter':
        return <FileConverter />;
      default:
        return null;
    }
  };

  if (currentPage !== 'home') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
        <div className="max-w-7xl mx-auto">
          <button
            onClick={() => setCurrentPage('home')}
            className="mt-8 mb-6 flex items-center gap-2 text-white hover:text-purple-300 transition"
          >
            <ArrowLeft size={20} />
            Back to Home
          </button>
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            {renderPage()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-5xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">Media Toolkit</h1>
          <p className="text-purple-200 text-lg">All-in-one media editing and conversion tool</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* YouTube Download */}
          <button
            onClick={() => setCurrentPage('youtube')}
            className="group bg-white rounded-2xl p-8 shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 hover:-translate-y-2"
          >
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-pink-500 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition">
                <Download size={40} className="text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">YouTube Download</h2>
              <p className="text-gray-600">
                Download videos and audio from YouTube in multiple formats and quality
              </p>
            </div>
          </button>

          {/* Video Editor */}
          <button
            onClick={() => setCurrentPage('video-edit')}
            className="group bg-white rounded-2xl p-8 shadow-2xl hover:shadow-blue-500/50 transition-all duration-300 hover:-translate-y-2"
          >
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition">
                <Video size={40} className="text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Video Editor</h2>
              <p className="text-gray-600">
                Cut, trim, and edit your videos with an intuitive timeline interface
              </p>
            </div>
          </button>

          {/* Audio Editor */}
          <button
            onClick={() => setCurrentPage('audio-edit')}
            className="group bg-white rounded-2xl p-8 shadow-2xl hover:shadow-green-500/50 transition-all duration-300 hover:-translate-y-2"
          >
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition">
                <Music size={40} className="text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Audio Editor</h2>
              <p className="text-gray-600">
                Edit audio files with precision cutting and trimming tools
              </p>
            </div>
          </button>

          {/* File Converter */}
          <button
            onClick={() => setCurrentPage('converter')}
            className="group bg-white rounded-2xl p-8 shadow-2xl hover:shadow-orange-500/50 transition-all duration-300 hover:-translate-y-2"
          >
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-amber-500 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition">
                <RefreshCw size={40} className="text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">File Converter</h2>
              <p className="text-gray-600">
                Convert between different video and audio formats easily
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
