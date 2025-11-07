export interface ElectronAPI {
  downloadVideo: (params: {
    url: string;
    type: 'video' | 'audio';
    quality?: string;
    format?: string;
  }) => Promise<{
    success: boolean;
    filePath?: string;
    fileName?: string;
    error?: string;
  }>;
  saveFile: (params: {
    sourcePath: string;
    fileName: string;
  }) => Promise<{
    success: boolean;
    filePath?: string;
    canceled?: boolean;
    error?: string;
  }>;
  editVideo: (params: {
    fileBuffer: number[];
    fileName: string;
    cuts: number[];
    trimStart: number;
    trimEnd: number;
  }) => Promise<{
    success: boolean;
    outputPath?: string;
    error?: string;
  }>;
  editAudio: (params: {
    fileBuffer: number[];
    fileName: string;
    cuts: number[];
    trimStart: number;
    trimEnd: number;
  }) => Promise<{
    success: boolean;
    outputPath?: string;
    error?: string;
  }>;
  convertFile: (params: {
    fileBuffer: number[];
    fileName: string;
    targetFormat: string;
    onProgress?: (percent: number) => void;
  }) => Promise<{
    success: boolean;
    outputPath?: string;
    error?: string;
  }>;
  onDownloadProgress: (callback: (data: string) => void) => void;
  removeDownloadProgressListener: () => void;
}

declare global {
  interface Window {
    electron?: ElectronAPI;
  }
}

export {};
