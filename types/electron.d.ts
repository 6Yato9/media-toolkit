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
  onDownloadProgress: (callback: (data: string) => void) => void;
  removeDownloadProgressListener: () => void;
}

declare global {
  interface Window {
    electron?: ElectronAPI;
  }
}

export {};
