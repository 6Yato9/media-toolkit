const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electron', {
  downloadVideo: (params) => ipcRenderer.invoke('download-video', params),
  saveFile: (params) => ipcRenderer.invoke('save-file', params),
  editVideo: (params) => ipcRenderer.invoke('edit-video', params),
  editAudio: (params) => ipcRenderer.invoke('edit-audio', params),
  convertFile: (params) => ipcRenderer.invoke('convert-file', params),
  onDownloadProgress: (callback) => ipcRenderer.on('download-progress', (event, data) => callback(data)),
  removeDownloadProgressListener: () => ipcRenderer.removeAllListeners('download-progress'),
});
