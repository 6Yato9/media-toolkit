const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 10, y: 10 },
  });

  // In development, load from Next.js dev server
  // In production, load from built files
  const isDev = process.env.NODE_ENV === 'development';
  
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../out/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Handle download requests from renderer process
ipcMain.handle('download-video', async (event, { url, type, quality, format }) => {
  try {
    const timestamp = Date.now();
    const extension = type === 'video' ? 'mp4' : (format || 'mp3');
    const outputTemplate = path.join(os.tmpdir(), `youtube-${timestamp}.%(ext)s`);

    // Build yt-dlp arguments
    const args = [url, '-o', outputTemplate, '--no-playlist'];

    if (type === 'video') {
      const qualityMap = {
        '1080p': 'bestvideo[height<=1080]+bestaudio/best[height<=1080]',
        '720p': 'bestvideo[height<=720]+bestaudio/best[height<=720]',
        '480p': 'bestvideo[height<=480]+bestaudio/best[height<=480]',
        '360p': 'bestvideo[height<=360]+bestaudio/best[height<=360]',
      };
      
      args.push('-f', qualityMap[quality || '720p']);
      args.push('--merge-output-format', 'mp4');
    } else {
      args.push('-x');
      args.push('--audio-format', format || 'mp3');
      args.push('--audio-quality', '0');
    }

    // Download using yt-dlp
    await new Promise((resolve, reject) => {
      const ytdlp = spawn('yt-dlp', args);
      
      let errorOutput = '';
      let stdoutOutput = '';
      
      ytdlp.stdout.on('data', (data) => {
        stdoutOutput += data.toString();
        // Send progress to renderer
        mainWindow?.webContents.send('download-progress', data.toString());
      });
      
      ytdlp.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });
      
      ytdlp.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`yt-dlp exited with code ${code}: ${errorOutput}`));
        } else {
          resolve();
        }
      });
      
      ytdlp.on('error', (err) => {
        reject(err);
      });
    });

    // Find the downloaded file
    const tmpDir = os.tmpdir();
    const files = fs.readdirSync(tmpDir);
    const downloadedFile = files.find(f => f.startsWith(`youtube-${timestamp}.`));
    
    if (!downloadedFile) {
      throw new Error('Downloaded file not found');
    }
    
    const outputPath = path.join(tmpDir, downloadedFile);
    
    return { success: true, filePath: outputPath, fileName: downloadedFile };
  } catch (error) {
    console.error('Download error:', error);
    return { success: false, error: error.message };
  }
});

// Handle saving file to user's chosen location
ipcMain.handle('save-file', async (event, { sourcePath, fileName }) => {
  const { dialog } = require('electron');
  
  try {
    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      defaultPath: fileName,
      filters: [
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (canceled || !filePath) {
      return { success: false, canceled: true };
    }

    // Copy file to chosen location
    fs.copyFileSync(sourcePath, filePath);
    
    // Clean up temporary file
    fs.unlinkSync(sourcePath);
    
    return { success: true, filePath };
  } catch (error) {
    console.error('Save error:', error);
    return { success: false, error: error.message };
  }
});

// Handle video editing
ipcMain.handle('edit-video', async (event, { fileBuffer, fileName, cuts, trimStart, trimEnd }) => {
  try {
    // Write the buffer to a temporary file
    const tmpDir = os.tmpdir();
    const timestamp = Date.now();
    const tempInputPath = path.join(tmpDir, `input_${timestamp}_${fileName}`);
    
    // Convert array back to Buffer and write to file
    fs.writeFileSync(tempInputPath, Buffer.from(fileBuffer));
    
    const baseName = fileName.replace(/\.[^/.]+$/, '');
    const outputFileName = `${baseName}_edited_${timestamp}.mp4`;
    
    const { dialog } = require('electron');
    const { filePath: savePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      defaultPath: outputFileName,
      filters: [
        { name: 'Video Files', extensions: ['mp4'] }
      ]
    });

    if (canceled || !savePath) {
      // Clean up temp file
      fs.unlinkSync(tempInputPath);
      return { success: false, canceled: true };
    }

    // Build ffmpeg command for trimming and cutting
    let ffmpegArgs = ['-i', tempInputPath];
    
    if (cuts.length > 0) {
      // cuts array contains pairs: [cutStart1, cutEnd1, cutStart2, cutEnd2, ...]
      // We need to keep segments BETWEEN trim points and OUTSIDE cut ranges
      cuts.sort((a, b) => a - b);
      
      // Build segments to keep (everything except the cut ranges)
      let segments = [];
      let currentStart = trimStart;
      
      // Process cuts in pairs (start, end)
      for (let i = 0; i < cuts.length; i += 2) {
        const cutStart = cuts[i];
        const cutEnd = cuts[i + 1] || cutStart;
        
        // Keep segment before this cut
        if (currentStart < cutStart) {
          segments.push({ start: currentStart, end: cutStart });
        }
        
        // Skip the cut section and continue after it
        currentStart = cutEnd;
      }
      
      // Add final segment after last cut to trim end
      if (currentStart < trimEnd) {
        segments.push({ start: currentStart, end: trimEnd });
      }
      
      if (segments.length === 0) {
        throw new Error('No segments to keep - entire video is cut out');
      }
      
      if (segments.length === 1) {
        // Simple case: just one segment, use simple trim
        ffmpegArgs.push('-ss', segments[0].start.toString(), '-to', segments[0].end.toString());
      } else {
        // Multiple segments: need complex filter
        let filterComplex = '';
        
        for (let i = 0; i < segments.length; i++) {
          const seg = segments[i];
          filterComplex += `[0:v]trim=start=${seg.start}:end=${seg.end},setpts=PTS-STARTPTS[v${i}];`;
          filterComplex += `[0:a]atrim=start=${seg.start}:end=${seg.end},asetpts=PTS-STARTPTS[a${i}];`;
        }
        
        for (let i = 0; i < segments.length; i++) {
          filterComplex += `[v${i}][a${i}]`;
        }
        filterComplex += `concat=n=${segments.length}:v=1:a=1[outv][outa]`;
        
        ffmpegArgs.push('-filter_complex', filterComplex, '-map', '[outv]', '-map', '[outa]');
      }
    } else {
      // No cuts, simple trim (only if trim is actually needed)
      ffmpegArgs.push('-ss', trimStart.toString(), '-to', trimEnd.toString());
    }
    
    ffmpegArgs.push('-c:v', 'libx264', '-c:a', 'aac', savePath);

    await new Promise((resolve, reject) => {
      const ffmpeg = spawn('ffmpeg', ffmpegArgs);
      
      let errorOutput = '';
      
      ffmpeg.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });
      
      ffmpeg.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`ffmpeg exited with code ${code}: ${errorOutput}`));
        } else {
          resolve();
        }
      });
      
      ffmpeg.on('error', (err) => {
        reject(err);
      });
    });

    // Clean up temp file
    fs.unlinkSync(tempInputPath);

    return { success: true, outputPath: savePath };
  } catch (error) {
    console.error('Video edit error:', error);
    // Clean up temp file on error
    try {
      if (fs.existsSync(tempInputPath)) {
        fs.unlinkSync(tempInputPath);
      }
    } catch (cleanupError) {
      console.error('Cleanup error:', cleanupError);
    }
    return { success: false, error: error.message };
  }
});

// Handle audio editing
ipcMain.handle('edit-audio', async (event, { fileBuffer, fileName, cuts, trimStart, trimEnd }) => {
  try {
    // Write the buffer to a temporary file
    const tmpDir = os.tmpdir();
    const timestamp = Date.now();
    const tempInputPath = path.join(tmpDir, `input_${timestamp}_${fileName}`);
    
    // Convert array back to Buffer and write to file
    fs.writeFileSync(tempInputPath, Buffer.from(fileBuffer));
    
    const baseName = fileName.replace(/\.[^/.]+$/, '');
    const ext = path.extname(fileName) || '.mp3';
    const outputFileName = `${baseName}_edited_${timestamp}${ext}`;
    
    const { dialog } = require('electron');
    const { filePath: savePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      defaultPath: outputFileName,
      filters: [
        { name: 'Audio Files', extensions: ['mp3', 'wav', 'm4a', 'aac'] }
      ]
    });

    if (canceled || !savePath) {
      // Clean up temp file
      fs.unlinkSync(tempInputPath);
      return { success: false, canceled: true };
    }

    // Build ffmpeg command
    let ffmpegArgs = ['-i', tempInputPath];
    
    if (cuts.length > 0) {
      // cuts array contains pairs: [cutStart1, cutEnd1, cutStart2, cutEnd2, ...]
      // We need to keep segments BETWEEN trim points and OUTSIDE cut ranges
      cuts.sort((a, b) => a - b);
      
      // Build segments to keep (everything except the cut ranges)
      let segments = [];
      let currentStart = trimStart;
      
      // Process cuts in pairs (start, end)
      for (let i = 0; i < cuts.length; i += 2) {
        const cutStart = cuts[i];
        const cutEnd = cuts[i + 1] || cutStart;
        
        // Keep segment before this cut
        if (currentStart < cutStart) {
          segments.push({ start: currentStart, end: cutStart });
        }
        
        // Skip the cut section and continue after it
        currentStart = cutEnd;
      }
      
      // Add final segment after last cut to trim end
      if (currentStart < trimEnd) {
        segments.push({ start: currentStart, end: trimEnd });
      }
      
      if (segments.length === 0) {
        throw new Error('No segments to keep - entire audio is cut out');
      }
      
      if (segments.length === 1) {
        // Simple case: just one segment, use simple trim
        ffmpegArgs.push('-ss', segments[0].start.toString(), '-to', segments[0].end.toString());
      } else {
        // Multiple segments: need complex filter
        let filterComplex = '';
        
        for (let i = 0; i < segments.length; i++) {
          const seg = segments[i];
          filterComplex += `[0:a]atrim=start=${seg.start}:end=${seg.end},asetpts=PTS-STARTPTS[a${i}];`;
        }
        
        for (let i = 0; i < segments.length; i++) {
          filterComplex += `[a${i}]`;
        }
        filterComplex += `concat=n=${segments.length}:v=0:a=1[outa]`;
        
        ffmpegArgs.push('-filter_complex', filterComplex, '-map', '[outa]');
      }
    } else {
      // No cuts, simple trim (only if trim is actually needed)
      ffmpegArgs.push('-ss', trimStart.toString(), '-to', trimEnd.toString());
    }
    
    ffmpegArgs.push(savePath);

    await new Promise((resolve, reject) => {
      const ffmpeg = spawn('ffmpeg', ffmpegArgs);
      
      let errorOutput = '';
      
      ffmpeg.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });
      
      ffmpeg.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`ffmpeg exited with code ${code}: ${errorOutput}`));
        } else {
          resolve();
        }
      });
      
      ffmpeg.on('error', (err) => {
        reject(err);
      });
    });

    // Clean up temp file
    fs.unlinkSync(tempInputPath);

    return { success: true, outputPath: savePath };
  } catch (error) {
    console.error('Audio edit error:', error);
    // Clean up temp file on error
    try {
      if (fs.existsSync(tempInputPath)) {
        fs.unlinkSync(tempInputPath);
      }
    } catch (cleanupError) {
      console.error('Cleanup error:', cleanupError);
    }
    return { success: false, error: error.message };
  }
});

// Handle file conversion
ipcMain.handle('convert-file', async (event, { fileBuffer, fileName, targetFormat }) => {
  try {
    // Write the buffer to a temporary file
    const tmpDir = os.tmpdir();
    const timestamp = Date.now();
    const tempInputPath = path.join(tmpDir, `input_${timestamp}_${fileName}`);
    
    // Convert array back to Buffer and write to file
    fs.writeFileSync(tempInputPath, Buffer.from(fileBuffer));
    
    const baseName = fileName.replace(/\.[^/.]+$/, '');
    const outputFileName = `${baseName}_converted_${timestamp}.${targetFormat}`;
    
    const { dialog } = require('electron');
    const { filePath: savePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      defaultPath: outputFileName,
      filters: [
        { name: 'Output File', extensions: [targetFormat] }
      ]
    });

    if (canceled || !savePath) {
      // Clean up temp file
      fs.unlinkSync(tempInputPath);
      return { success: false, canceled: true };
    }

    // Use ffmpeg for all conversions
    const ffmpegArgs = ['-i', tempInputPath, savePath];

    await new Promise((resolve, reject) => {
      const ffmpeg = spawn('ffmpeg', ffmpegArgs);
      
      let errorOutput = '';
      
      ffmpeg.stderr.on('data', (data) => {
        errorOutput += data.toString();
        // Could parse progress here
      });
      
      ffmpeg.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`ffmpeg exited with code ${code}: ${errorOutput}`));
        } else {
          resolve();
        }
      });
      
      ffmpeg.on('error', (err) => {
        reject(err);
      });
    });

    // Clean up temp file
    fs.unlinkSync(tempInputPath);

    return { success: true, outputPath: savePath };
  } catch (error) {
    console.error('Conversion error:', error);
    // Clean up temp file on error
    try {
      if (fs.existsSync(tempInputPath)) {
        fs.unlinkSync(tempInputPath);
      }
    } catch (cleanupError) {
      console.error('Cleanup error:', cleanupError);
    }
    return { success: false, error: error.message };
  }
});
