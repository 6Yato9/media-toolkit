const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");

let mainWindow;

// Get binary paths for bundled executables - NEVER uses system binaries
function getBinaryPath(binaryName) {
  const isDev = process.env.NODE_ENV === "development";

  console.log(
    `[BINARY] Getting path for ${binaryName} (mode: ${
      isDev ? "development" : "production"
    })`
  );

  // Special handling for ffmpeg - use ffmpeg-static in development
  if (binaryName === "ffmpeg" && isDev) {
    try {
      const ffmpegStatic = require("ffmpeg-static");
      console.log(`[BINARY] ✓ Using ffmpeg-static in dev: ${ffmpegStatic}`);
      return ffmpegStatic;
    } catch (e) {
      console.error(`[BINARY] ❌ ffmpeg-static not found in dev: ${e.message}`);
      throw new Error(
        `ffmpeg-static package not installed. Run: npm install ffmpeg-static`
      );
    }
  }

  // For yt-dlp in development, check if it exists in binaries folder first
  if (binaryName === "yt-dlp" && isDev) {
    const platform =
      process.platform === "darwin"
        ? "mac"
        : process.platform === "win32"
        ? "win"
        : "linux";
    const arch = process.arch;
    // Add .exe extension for Windows
    const binaryFileName =
      process.platform === "win32" ? `${binaryName}.exe` : binaryName;
    const devBinaryPath = path.join(
      __dirname,
      "..",
      "binaries",
      `${platform}-${arch}`,
      binaryFileName
    );

    if (fs.existsSync(devBinaryPath)) {
      console.log(
        `[BINARY] ✓ Using bundled ${binaryName} in dev: ${devBinaryPath}`
      );
      try {
        fs.chmodSync(devBinaryPath, "755");
      } catch (e) {
        console.warn(`[BINARY] Could not chmod: ${e.message}`);
      }
      return devBinaryPath;
    } else {
      console.error(`[BINARY] ❌ ${binaryName} not found at: ${devBinaryPath}`);
      throw new Error(
        `${binaryName} not found in binaries folder. Please download it first.`
      );
    }
  }

  // PRODUCTION MODE - use bundled binaries
  const platform =
    process.platform === "darwin"
      ? "mac"
      : process.platform === "win32"
      ? "win"
      : "linux";
  const arch = process.arch; // 'arm64' or 'x64'

  console.log(`[BINARY] Platform: ${platform}, Arch: ${arch}`);
  console.log(`[BINARY] Resources path: ${process.resourcesPath}`);
  console.log(`[BINARY] __dirname: ${__dirname}`);

  let possiblePaths = [];

  // For ffmpeg, prioritize ffmpeg-static in production
  if (binaryName === "ffmpeg") {
    possiblePaths = [
      // ffmpeg-static bundled with correct platform binary
      path.join(
        process.resourcesPath,
        "ffmpeg-static",
        process.platform === "darwin"
          ? "ffmpeg"
          : process.platform === "win32"
          ? "ffmpeg.exe"
          : "ffmpeg"
      ),
      path.join(
        process.resourcesPath,
        "app.asar.unpacked",
        "node_modules",
        "ffmpeg-static",
        process.platform === "darwin"
          ? "ffmpeg"
          : process.platform === "win32"
          ? "ffmpeg.exe"
          : "ffmpeg"
      ),
      // Try to require it (if in asar)
      ...(() => {
        try {
          const ffmpegStaticPath = require("ffmpeg-static");
          return [ffmpegStaticPath];
        } catch {
          return [];
        }
      })(),
      // Fallback to custom binaries (in case ffmpeg-static didn't work)
      path.join(
        process.resourcesPath,
        "binaries",
        `${platform}-${arch}`,
        binaryName
      ),
      path.join(
        process.resourcesPath,
        "app.asar.unpacked",
        "binaries",
        `${platform}-${arch}`,
        binaryName
      ),
    ];
  } else {
    // For yt-dlp and other binaries
    // Add .exe extension for Windows
    const binaryFileName =
      binaryName === "yt-dlp" && process.platform === "win32"
        ? `${binaryName}.exe`
        : binaryName;

    possiblePaths = [
      // Inside Resources (extraResources) with arch
      path.join(
        process.resourcesPath,
        "binaries",
        `${platform}-${arch}`,
        binaryFileName
      ),
      // Inside app.asar.unpacked with arch
      path.join(
        process.resourcesPath,
        "app.asar.unpacked",
        "binaries",
        `${platform}-${arch}`,
        binaryFileName
      ),
      // Fallback without arch
      path.join(process.resourcesPath, "binaries", platform, binaryFileName),
      path.join(
        process.resourcesPath,
        "app.asar.unpacked",
        "binaries",
        platform,
        binaryFileName
      ),
    ];
  }

  // Try each path and return the first one that exists
  for (const binaryPath of possiblePaths) {
    if (fs.existsSync(binaryPath)) {
      console.log(`[BINARY] ✓ Found ${binaryName} at: ${binaryPath}`);
      // Make sure it's executable
      try {
        fs.chmodSync(binaryPath, "755");
      } catch (e) {
        console.warn(`[BINARY] Could not chmod binary: ${e.message}`);
      }
      return binaryPath;
    } else {
      console.log(`[BINARY] ✗ Not found at: ${binaryPath}`);
    }
  }

  // NEVER fall back to system binaries - throw error instead
  console.error(`[BINARY] ❌ ${binaryName} not found in any bundled location!`);
  console.error(`[BINARY] Tried ${possiblePaths.length} locations:`);
  possiblePaths.forEach((p, i) => console.error(`  ${i + 1}. ${p}`));
  throw new Error(
    `Required binary "${binaryName}" not found. The app may not be properly packaged.`
  );
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    titleBarStyle: "hiddenInset",
    trafficLightPosition: { x: 10, y: 10 },
  });

  // In development, load from Next.js dev server
  // In production, load from built files
  const isDev = process.env.NODE_ENV === "development";

  if (isDev) {
    mainWindow.loadURL("http://localhost:3000");
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, "../out/index.html"));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// Handle download requests from renderer process
ipcMain.handle(
  "download-video",
  async (event, { url, type, quality, format }) => {
    try {
      const timestamp = Date.now();
      const extension = type === "video" ? "mp4" : format || "mp3";
      // Force the extension instead of using %(ext)s
      const outputTemplate = path.join(
        os.tmpdir(),
        `youtube-${timestamp}.${extension}`
      );

      // Build yt-dlp arguments
      const args = [url, "-o", outputTemplate, "--no-playlist"];

      // CRITICAL: Tell yt-dlp where to find our bundled ffmpeg for merging video+audio
      const ffmpegPath = getBinaryPath("ffmpeg");
      args.push("--ffmpeg-location", ffmpegPath);
      console.log(`[DOWNLOAD] Using ffmpeg at: ${ffmpegPath}`);

      console.log(
        `[DOWNLOAD] Type: ${type}, Quality: ${quality}, Format: ${format}`
      );

      if (type === "video") {
        // More explicit format selector - ensure we get BOTH video and audio
        const qualityMap = {
          "1080p":
            "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=1080]+bestaudio/best[height<=1080]",
          "720p":
            "bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=720]+bestaudio/best[height<=720]",
          "480p":
            "bestvideo[height<=480][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=480]+bestaudio/best[height<=480]",
          "360p":
            "bestvideo[height<=360][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=360]+bestaudio/best[height<=360]",
        };

        const formatString = qualityMap[quality || "720p"];
        args.push("-f", formatString);
        args.push("--merge-output-format", "mp4");

        console.log(`[DOWNLOAD] Format selector: ${formatString}`);
      } else {
        args.push("-x");
        args.push("--audio-format", format || "mp3");
        args.push("--audio-quality", "0");
        console.log(`[DOWNLOAD] Audio extraction mode`);
      }

      console.log(`[DOWNLOAD] yt-dlp args:`, args);

      // Download using yt-dlp
      await new Promise((resolve, reject) => {
        const ytdlp = spawn(getBinaryPath("yt-dlp"), args);

        let errorOutput = "";
        let stdoutOutput = "";

        ytdlp.stdout.on("data", (data) => {
          stdoutOutput += data.toString();
          // Send progress to renderer
          mainWindow?.webContents.send("download-progress", data.toString());
        });

        ytdlp.stderr.on("data", (data) => {
          errorOutput += data.toString();
          console.log(`[DOWNLOAD] yt-dlp stderr:`, data.toString());
        });

        ytdlp.on("close", (code) => {
          console.log(`[DOWNLOAD] yt-dlp exited with code ${code}`);
          if (code !== 0) {
            console.error(`[DOWNLOAD] Error output:`, errorOutput);
            reject(
              new Error(`yt-dlp exited with code ${code}: ${errorOutput}`)
            );
          } else {
            console.log(`[DOWNLOAD] Download completed successfully`);
            resolve();
          }
        });

        ytdlp.on("error", (err) => {
          reject(err);
        });
      });

      // Find the actual downloaded file (yt-dlp might have used a different extension)
      const expectedFileName = `youtube-${timestamp}.${extension}`;
      let actualFilePath = path.join(os.tmpdir(), expectedFileName);

      console.log(`[DOWNLOAD] Expected file: ${expectedFileName}`);

      // If the expected file doesn't exist, search for what was actually downloaded
      if (!fs.existsSync(actualFilePath)) {
        console.log(
          `[DOWNLOAD] Expected file not found, searching for actual file...`
        );
        const tmpDir = os.tmpdir();
        const files = fs.readdirSync(tmpDir);
        const actualFile = files.find((f) =>
          f.startsWith(`youtube-${timestamp}.`)
        );

        if (actualFile) {
          actualFilePath = path.join(tmpDir, actualFile);
          console.log(
            `[DOWNLOAD] Found file: ${actualFile} (expected ${expectedFileName})`
          );

          // If it's not the expected format, we need to convert it
          if (actualFile !== expectedFileName && type === "video") {
            console.log(
              `[DOWNLOAD] File has wrong extension, converting to mp4...`
            );
            const convertedPath = path.join(tmpDir, expectedFileName);

            // Use ffmpeg to convert/remux to mp4
            const ffmpegArgs = [
              "-i",
              actualFilePath,
              "-c",
              "copy",
              "-y",
              convertedPath,
            ];
            console.log(`[DOWNLOAD] ffmpeg conversion args:`, ffmpegArgs);

            await new Promise((resolve, reject) => {
              const ffmpeg = spawn(getBinaryPath("ffmpeg"), ffmpegArgs);
              let ffmpegError = "";

              ffmpeg.stderr.on("data", (data) => {
                ffmpegError += data.toString();
              });

              ffmpeg.on("close", (code) => {
                if (code !== 0) {
                  console.error(
                    `[DOWNLOAD] ffmpeg conversion failed: ${ffmpegError}`
                  );
                  // If copy codec fails, try re-encoding
                  console.log(`[DOWNLOAD] Trying with re-encoding...`);
                  const reencodeArgs = [
                    "-i",
                    actualFilePath,
                    "-c:v",
                    "libx264",
                    "-c:a",
                    "aac",
                    "-y",
                    convertedPath,
                  ];
                  const ffmpeg2 = spawn(getBinaryPath("ffmpeg"), reencodeArgs);
                  let reencodeError = "";

                  ffmpeg2.stderr.on("data", (data) => {
                    reencodeError += data.toString();
                  });

                  ffmpeg2.on("close", (code2) => {
                    if (code2 !== 0) {
                      reject(
                        new Error(`ffmpeg re-encoding failed: ${reencodeError}`)
                      );
                    } else {
                      // Clean up original file
                      fs.unlinkSync(actualFilePath);
                      resolve();
                    }
                  });
                } else {
                  // Clean up original file
                  fs.unlinkSync(actualFilePath);
                  resolve();
                }
              });
            });

            actualFilePath = convertedPath;
          }
        } else {
          throw new Error(
            `Downloaded file not found. Expected: ${expectedFileName}`
          );
        }
      }

      const fileStats = fs.statSync(actualFilePath);
      console.log(`[DOWNLOAD] Final file: ${path.basename(actualFilePath)}`);
      console.log(`[DOWNLOAD] File size: ${fileStats.size} bytes`);

      return {
        success: true,
        filePath: actualFilePath,
        fileName: path.basename(actualFilePath),
      };
    } catch (error) {
      console.error("Download error:", error);
      return { success: false, error: error.message };
    }
  }
);

// Handle saving file to user's chosen location
ipcMain.handle("save-file", async (event, { sourcePath, fileName }) => {
  const { dialog } = require("electron");

  try {
    const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
      defaultPath: fileName,
      filters: [{ name: "All Files", extensions: ["*"] }],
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
    console.error("Save error:", error);
    return { success: false, error: error.message };
  }
});

// Handle video editing
ipcMain.handle(
  "edit-video",
  async (event, { fileBuffer, fileName, cuts, trimStart, trimEnd }) => {
    try {
      // Write the buffer to a temporary file
      const tmpDir = os.tmpdir();
      const timestamp = Date.now();
      const tempInputPath = path.join(tmpDir, `input_${timestamp}_${fileName}`);

      // Convert array back to Buffer and write to file
      fs.writeFileSync(tempInputPath, Buffer.from(fileBuffer));

      const baseName = fileName.replace(/\.[^/.]+$/, "");
      const outputFileName = `${baseName}_edited_${timestamp}.mp4`;

      const { dialog } = require("electron");
      const { filePath: savePath, canceled } = await dialog.showSaveDialog(
        mainWindow,
        {
          defaultPath: outputFileName,
          filters: [{ name: "Video Files", extensions: ["mp4"] }],
        }
      );

      if (canceled || !savePath) {
        // Clean up temp file
        fs.unlinkSync(tempInputPath);
        return { success: false, canceled: true };
      }

      // Build ffmpeg command for trimming and cutting
      let ffmpegArgs = ["-i", tempInputPath];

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
          throw new Error("No segments to keep - entire video is cut out");
        }

        if (segments.length === 1) {
          // Simple case: just one segment, use simple trim
          ffmpegArgs.push(
            "-ss",
            segments[0].start.toString(),
            "-to",
            segments[0].end.toString()
          );
        } else {
          // Multiple segments: need complex filter
          let filterComplex = "";

          for (let i = 0; i < segments.length; i++) {
            const seg = segments[i];
            filterComplex += `[0:v]trim=start=${seg.start}:end=${seg.end},setpts=PTS-STARTPTS[v${i}];`;
            filterComplex += `[0:a]atrim=start=${seg.start}:end=${seg.end},asetpts=PTS-STARTPTS[a${i}];`;
          }

          for (let i = 0; i < segments.length; i++) {
            filterComplex += `[v${i}][a${i}]`;
          }
          filterComplex += `concat=n=${segments.length}:v=1:a=1[outv][outa]`;

          ffmpegArgs.push(
            "-filter_complex",
            filterComplex,
            "-map",
            "[outv]",
            "-map",
            "[outa]"
          );
        }
      } else {
        // No cuts, simple trim (only if trim is actually needed)
        ffmpegArgs.push("-ss", trimStart.toString(), "-to", trimEnd.toString());
      }

      ffmpegArgs.push("-c:v", "libx264", "-c:a", "aac", savePath);

      await new Promise((resolve, reject) => {
        const ffmpeg = spawn(getBinaryPath("ffmpeg"), ffmpegArgs);

        let errorOutput = "";

        ffmpeg.stderr.on("data", (data) => {
          errorOutput += data.toString();
        });

        ffmpeg.on("close", (code) => {
          if (code !== 0) {
            reject(
              new Error(`ffmpeg exited with code ${code}: ${errorOutput}`)
            );
          } else {
            resolve();
          }
        });

        ffmpeg.on("error", (err) => {
          reject(err);
        });
      });

      // Clean up temp file
      fs.unlinkSync(tempInputPath);

      return { success: true, outputPath: savePath };
    } catch (error) {
      console.error("Video edit error:", error);
      // Clean up temp file on error
      try {
        if (fs.existsSync(tempInputPath)) {
          fs.unlinkSync(tempInputPath);
        }
      } catch (cleanupError) {
        console.error("Cleanup error:", cleanupError);
      }
      return { success: false, error: error.message };
    }
  }
);

// Handle audio editing
ipcMain.handle(
  "edit-audio",
  async (event, { fileBuffer, fileName, cuts, trimStart, trimEnd }) => {
    try {
      // Write the buffer to a temporary file
      const tmpDir = os.tmpdir();
      const timestamp = Date.now();
      const tempInputPath = path.join(tmpDir, `input_${timestamp}_${fileName}`);

      // Convert array back to Buffer and write to file
      fs.writeFileSync(tempInputPath, Buffer.from(fileBuffer));

      const baseName = fileName.replace(/\.[^/.]+$/, "");
      const ext = path.extname(fileName) || ".mp3";
      const outputFileName = `${baseName}_edited_${timestamp}${ext}`;

      const { dialog } = require("electron");
      const { filePath: savePath, canceled } = await dialog.showSaveDialog(
        mainWindow,
        {
          defaultPath: outputFileName,
          filters: [
            { name: "Audio Files", extensions: ["mp3", "wav", "m4a", "aac"] },
          ],
        }
      );

      if (canceled || !savePath) {
        // Clean up temp file
        fs.unlinkSync(tempInputPath);
        return { success: false, canceled: true };
      }

      // Build ffmpeg command
      let ffmpegArgs = ["-i", tempInputPath];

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
          throw new Error("No segments to keep - entire audio is cut out");
        }

        if (segments.length === 1) {
          // Simple case: just one segment, use simple trim
          ffmpegArgs.push(
            "-ss",
            segments[0].start.toString(),
            "-to",
            segments[0].end.toString()
          );
        } else {
          // Multiple segments: need complex filter
          let filterComplex = "";

          for (let i = 0; i < segments.length; i++) {
            const seg = segments[i];
            filterComplex += `[0:a]atrim=start=${seg.start}:end=${seg.end},asetpts=PTS-STARTPTS[a${i}];`;
          }

          for (let i = 0; i < segments.length; i++) {
            filterComplex += `[a${i}]`;
          }
          filterComplex += `concat=n=${segments.length}:v=0:a=1[outa]`;

          ffmpegArgs.push("-filter_complex", filterComplex, "-map", "[outa]");
        }
      } else {
        // No cuts, simple trim (only if trim is actually needed)
        ffmpegArgs.push("-ss", trimStart.toString(), "-to", trimEnd.toString());
      }

      ffmpegArgs.push(savePath);

      await new Promise((resolve, reject) => {
        const ffmpeg = spawn(getBinaryPath("ffmpeg"), ffmpegArgs);

        let errorOutput = "";

        ffmpeg.stderr.on("data", (data) => {
          errorOutput += data.toString();
        });

        ffmpeg.on("close", (code) => {
          if (code !== 0) {
            reject(
              new Error(`ffmpeg exited with code ${code}: ${errorOutput}`)
            );
          } else {
            resolve();
          }
        });

        ffmpeg.on("error", (err) => {
          reject(err);
        });
      });

      // Clean up temp file
      fs.unlinkSync(tempInputPath);

      return { success: true, outputPath: savePath };
    } catch (error) {
      console.error("Audio edit error:", error);
      // Clean up temp file on error
      try {
        if (fs.existsSync(tempInputPath)) {
          fs.unlinkSync(tempInputPath);
        }
      } catch (cleanupError) {
        console.error("Cleanup error:", cleanupError);
      }
      return { success: false, error: error.message };
    }
  }
);

// Handle file conversion
ipcMain.handle(
  "convert-file",
  async (event, { fileBuffer, fileName, targetFormat }) => {
    try {
      // Write the buffer to a temporary file
      const tmpDir = os.tmpdir();
      const timestamp = Date.now();
      const tempInputPath = path.join(tmpDir, `input_${timestamp}_${fileName}`);

      // Convert array back to Buffer and write to file
      fs.writeFileSync(tempInputPath, Buffer.from(fileBuffer));

      const baseName = fileName.replace(/\.[^/.]+$/, "");
      const outputFileName = `${baseName}_converted_${timestamp}.${targetFormat}`;

      const { dialog } = require("electron");
      const { filePath: savePath, canceled } = await dialog.showSaveDialog(
        mainWindow,
        {
          defaultPath: outputFileName,
          filters: [{ name: "Output File", extensions: [targetFormat] }],
        }
      );

      if (canceled || !savePath) {
        // Clean up temp file
        fs.unlinkSync(tempInputPath);
        return { success: false, canceled: true };
      }

      // Use ffmpeg for all conversions
      const ffmpegArgs = ["-i", tempInputPath, savePath];

      await new Promise((resolve, reject) => {
        const ffmpeg = spawn(getBinaryPath("ffmpeg"), ffmpegArgs);

        let errorOutput = "";

        ffmpeg.stderr.on("data", (data) => {
          errorOutput += data.toString();
          // Could parse progress here
        });

        ffmpeg.on("close", (code) => {
          if (code !== 0) {
            reject(
              new Error(`ffmpeg exited with code ${code}: ${errorOutput}`)
            );
          } else {
            resolve();
          }
        });

        ffmpeg.on("error", (err) => {
          reject(err);
        });
      });

      // Clean up temp file
      fs.unlinkSync(tempInputPath);

      return { success: true, outputPath: savePath };
    } catch (error) {
      console.error("Conversion error:", error);
      // Clean up temp file on error
      try {
        if (fs.existsSync(tempInputPath)) {
          fs.unlinkSync(tempInputPath);
        }
      } catch (cleanupError) {
        console.error("Cleanup error:", cleanupError);
      }
      return { success: false, error: error.message };
    }
  }
);
