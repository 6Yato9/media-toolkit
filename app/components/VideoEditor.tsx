"use client";

import { useState, useRef, useEffect } from "react";
import { Upload, Scissors, Save, Trash2 } from "lucide-react";

interface CutRange {
  id: string;
  startTime: number;
  endTime: number;
}

export default function VideoEditor() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [cutRanges, setCutRanges] = useState<CutRange[]>([]);
  const [cutStartTime, setCutStartTime] = useState<number | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [loading, setLoading] = useState(false);
  const [draggingEdge, setDraggingEdge] = useState<"start" | "end" | null>(
    null
  );
  const [draggingCut, setDraggingCut] = useState<{
    id: string;
    edge: "start" | "end";
  } | null>(null);
  const [waveformData, setWaveformData] = useState<number[]>([]);
  const [timelineWidth, setTimelineWidth] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const yato = null;

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith("video/")) {
      alert("Please select a video file");
      return;
    }

    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setCutRanges([]);
    setCutStartTime(null);
    setTrimStart(0);
    setTrimEnd(0);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleLoadedMetadata = async () => {
    if (videoRef.current) {
      const dur = videoRef.current.duration;
      setDuration(dur);
      setTrimEnd(dur);

      // Get timeline width
      const width = timelineRef.current?.offsetWidth || 1000;
      setTimelineWidth(width);

      // Generate waveform data
      try {
        const audioContext = new (window.AudioContext ||
          (window as any).webkitAudioContext)();
        const response = await fetch(videoUrl);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

        const rawData = audioBuffer.getChannelData(0);
        const samples = width; // One bar per pixel
        const blockSize = Math.floor(rawData.length / samples);
        const filteredData = [];

        for (let i = 0; i < samples; i++) {
          let blockStart = blockSize * i;
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(rawData[blockStart + j]);
          }
          filteredData.push(sum / blockSize);
        }

        // Normalize
        const maxValue = Math.max(...filteredData);
        const normalized = filteredData.map((n) => n / maxValue);
        setWaveformData(normalized);
      } catch (error) {
        console.error("Error generating waveform:", error);
      }
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleCutButton = () => {
    if (cutStartTime === null) {
      // Start a new cut
      setCutStartTime(currentTime);
    } else {
      // End the cut
      const newRange: CutRange = {
        id: Date.now().toString(),
        startTime: Math.min(cutStartTime, currentTime),
        endTime: Math.max(cutStartTime, currentTime),
      };
      setCutRanges([...cutRanges, newRange]);
      setCutStartTime(null);
    }
  };

  const removeCutRange = (id: string) => {
    setCutRanges(cutRanges.filter((range) => range.id !== id));
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (draggingEdge || draggingCut) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const time = percentage * duration;

    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!timelineRef.current || duration === 0) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const percentage = x / rect.width;
    const time = percentage * duration;

    if (draggingEdge === "start") {
      setTrimStart(Math.min(time, trimEnd - 0.1));
    } else if (draggingEdge === "end") {
      setTrimEnd(Math.max(time, trimStart + 0.1));
    } else if (draggingCut) {
      setCutRanges(
        cutRanges.map((range) => {
          if (range.id === draggingCut.id) {
            if (draggingCut.edge === "start") {
              return {
                ...range,
                startTime: Math.max(
                  trimStart,
                  Math.min(time, range.endTime - 0.1)
                ),
              };
            } else {
              return {
                ...range,
                endTime: Math.max(
                  range.startTime + 0.1,
                  Math.min(time, trimEnd)
                ),
              };
            }
          }
          return range;
        })
      );
    }
  };

  const handleMouseUp = () => {
    setDraggingEdge(null);
    setDraggingCut(null);
  };

  // Proper event listener management
  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  });

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSave = async () => {
    if (!videoFile) return;

    setLoading(true);
    try {
      if (window.electron) {
        // Read the file as ArrayBuffer
        const arrayBuffer = await videoFile.arrayBuffer();
        const buffer = Array.from(new Uint8Array(arrayBuffer));

        // Convert cut ranges to cut times
        const cutTimes = cutRanges
          .flatMap((range) => [range.startTime, range.endTime])
          .sort((a, b) => a - b);

        const result = await window.electron.editVideo({
          fileBuffer: buffer,
          fileName: videoFile.name,
          cuts: cutTimes,
          trimStart,
          trimEnd,
        });

        if (result.success && result.outputPath) {
          alert("Video saved successfully!");
        } else {
          alert("Error: " + (result.error || "Failed to save video"));
        }
      }
    } catch (error) {
      console.error("Save error:", error);
      alert("Failed to save video");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl w-full mx-auto">
      {!videoFile ? (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-4 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-purple-500 transition cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={64} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            Drop your video here
          </h3>
          <p className="text-gray-500 mb-4">or click to browse files</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={(e) =>
              e.target.files?.[0] && handleFileSelect(e.target.files[0])
            }
            className="hidden"
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Video Preview */}
          <div className="bg-black rounded-lg overflow-hidden">
            <video
              ref={videoRef}
              src={videoUrl}
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              className="w-full"
              onClick={() => {
                if (videoRef.current) {
                  if (videoRef.current.paused) {
                    videoRef.current.play();
                  } else {
                    videoRef.current.pause();
                  }
                }
              }}
            />
          </div>

          {/* Timeline with Controls */}
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => {
                    if (videoRef.current) {
                      if (videoRef.current.paused) {
                        videoRef.current.play();
                      } else {
                        videoRef.current.pause();
                      }
                    }
                  }}
                  className="w-12 h-12 bg-purple-600 hover:bg-purple-700 text-white rounded-full flex items-center justify-center transition shadow-lg"
                >
                  {videoRef.current?.paused !== false ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="w-6 h-6"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="w-6 h-6"
                    >
                      <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                    </svg>
                  )}
                </button>
                <div className="text-sm font-medium text-gray-700">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </div>
              </div>
            </div>

            {/* Timeline bar */}
            <div
              ref={timelineRef}
              onClick={handleTimelineClick}
              className="relative h-20 bg-white border-2 border-gray-200 rounded-lg cursor-pointer overflow-hidden"
            >
              {/* Dark grey overlay - left side (before trim start) */}
              <div
                className="absolute top-0 bottom-0 bg-gray-700 opacity-60 pointer-events-none"
                style={{
                  left: 0,
                  width: `${(trimStart / duration) * 100}%`,
                }}
              />

              {/* Dark grey overlay - right side (after trim end) */}
              <div
                className="absolute top-0 bottom-0 bg-gray-700 opacity-60 pointer-events-none"
                style={{
                  left: `${(trimEnd / duration) * 100}%`,
                  right: 0,
                }}
              />

              {/* Waveform visualization */}
              {waveformData.length > 0 && (
                <div className="absolute inset-0 flex items-center pointer-events-none">
                  {waveformData.map((amplitude, i) => (
                    <div
                      key={i}
                      className="bg-purple-600 flex-shrink-0"
                      style={{
                        width: "1px",
                        height: `${Math.max(amplitude * 80, 2)}%`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Active region (between trim points) */}
              <div
                className="absolute top-0 bottom-0 bg-purple-300 opacity-20 pointer-events-none"
                style={{
                  left: `${(trimStart / duration) * 100}%`,
                  right: `${((duration - trimEnd) / duration) * 100}%`,
                }}
              />

              {/* Draggable trim start edge */}
              <div
                className="absolute top-0 bottom-0 w-3 bg-purple-500 hover:bg-purple-600 cursor-ew-resize z-10 rounded-l-lg"
                style={{ left: `${(trimStart / duration) * 100}%` }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setDraggingEdge("start");
                }}
                title="Drag to trim start"
              />

              {/* Draggable trim end edge */}
              <div
                className="absolute top-0 bottom-0 w-3 bg-purple-500 hover:bg-purple-600 cursor-ew-resize z-10 rounded-r-lg"
                style={{ left: `calc(${(trimEnd / duration) * 100}% - 12px)` }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setDraggingEdge("end");
                }}
                title="Drag to trim end"
              />

              {/* Cut ranges with red tint and draggable edges */}
              {cutRanges.map((range) => (
                <div key={range.id}>
                  {/* Red tint background */}
                  <div
                    className="absolute top-0 bottom-0 bg-red-500 opacity-40 pointer-events-none"
                    style={{
                      left: `${(range.startTime / duration) * 100}%`,
                      width: `${
                        ((range.endTime - range.startTime) / duration) * 100
                      }%`,
                    }}
                    title={`Cut: ${formatTime(range.startTime)} - ${formatTime(
                      range.endTime
                    )}`}
                  />
                  {/* Draggable left edge */}
                  <div
                    className="absolute top-0 bottom-0 w-3 bg-red-600 hover:bg-red-700 cursor-ew-resize z-10 rounded-l"
                    style={{ left: `${(range.startTime / duration) * 100}%` }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setDraggingCut({ id: range.id, edge: "start" });
                    }}
                    title="Drag to adjust cut start"
                  />
                  {/* Draggable right edge */}
                  <div
                    className="absolute top-0 bottom-0 w-3 bg-red-600 hover:bg-red-700 cursor-ew-resize z-10 rounded-r"
                    style={{
                      left: `calc(${(range.endTime / duration) * 100}% - 12px)`,
                    }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setDraggingCut({ id: range.id, edge: "end" });
                    }}
                    title="Drag to adjust cut end"
                  />
                </div>
              ))}

              {/* Active cut preview (red tint between start and current time) */}
              {cutStartTime !== null && (
                <div
                  className="absolute top-0 bottom-0 bg-red-500 opacity-50 pointer-events-none"
                  style={{
                    left: `${
                      (Math.min(cutStartTime, currentTime) / duration) * 100
                    }%`,
                    width: `${
                      (Math.abs(currentTime - cutStartTime) / duration) * 100
                    }%`,
                  }}
                />
              )}

              {/* Playhead - clamped between trim edges */}
              <div
                className="absolute top-0 bottom-0 w-1 bg-purple-600 pointer-events-none z-20"
                style={{
                  left: `${
                    (Math.max(trimStart, Math.min(currentTime, trimEnd)) /
                      duration) *
                    100
                  }%`,
                }}
              />
            </div>

            <div className="mt-2 text-xs text-gray-500">
              <p>
                💡 Drag the purple edges to trim • Drag the red edges to adjust
                cuts
              </p>
            </div>
          </div>

          {/* Cuts list */}
          {cutRanges.length > 0 && (
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Cut Sections ({cutRanges.length})
              </h3>
              <div className="space-y-2">
                {cutRanges.map((range) => (
                  <div
                    key={range.id}
                    className="flex items-center justify-between bg-red-50 p-3 rounded-lg border border-red-200"
                  >
                    <span className="text-gray-700">
                      {formatTime(range.startTime)} →{" "}
                      {formatTime(range.endTime)}
                      <span className="text-xs text-gray-500 ml-2">
                        ({formatTime(range.endTime - range.startTime)} will be
                        removed)
                      </span>
                    </span>
                    <button
                      onClick={() => removeCutRange(range.id)}
                      className="text-red-500 hover:text-red-700 transition"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            <button
              onClick={handleCutButton}
              className={`flex-1 font-semibold py-3 rounded-lg flex items-center justify-center gap-2 transition ${
                cutStartTime === null
                  ? "bg-red-500 hover:bg-red-600 text-white"
                  : "bg-orange-500 hover:bg-orange-600 text-white animate-pulse"
              }`}
            >
              <Scissors size={20} />
              {cutStartTime === null
                ? `Start Cut at ${formatTime(currentTime)}`
                : `End Cut at ${formatTime(currentTime)}`}
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2 transition"
            >
              <Save size={20} />
              {loading ? "Processing..." : "Save Video"}
            </button>
            <button
              onClick={() => {
                setVideoFile(null);
                setVideoUrl("");
                setCutRanges([]);
                setCutStartTime(null);
              }}
              className="bg-gray-500 hover:bg-gray-600 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              New Video
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
