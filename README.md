# Media Toolkit

> An all-in-one desktop application for media editing, conversion, and YouTube downloads built with Electron, Next.js, and React.

![Media Toolkit Home](readmeImages/main.png)

## 📋 Table of Contents

- [Features](#-features)
- [Screenshots](#-screenshots)
- [Tech Stack](#-tech-stack)
- [How It Was Built](#-how-it-was-built)
- [Installation](#-installation)
- [Development](#-development)
- [Building for Production](#-building-for-production)
- [Project Structure](#-project-structure)

## ✨ Features

### 🎬 YouTube Downloader

![YouTube Download](readmeImages/download.png)
Download videos and audio from YouTube in multiple formats and quality levels.

- Video: 1080p, 720p, 480p, 360p
- Audio: MP3, M4A, WAV formats
- High-quality downloads with format preservation

### ✂️ Video Editor

![Video Editor](readmeImages/videoEdit.png)
Powerful video editing with intuitive timeline interface.

- Trim videos with precision
- Cut and remove sections
- Visual waveform display
- Drag-and-drop interface
- Real-time preview

### 🎵 Audio Editor

![Audio Editor](readmeImages/audioEdit.png)
Professional audio editing tools.

- Trim audio files
- Cut and splice sections
- Waveform visualization
- Multiple format support
- Non-destructive editing

### 🔄 File Converter

![File Converter](readmeImages/fileConvert.png)
Convert between different video and audio formats easily.

- Video formats: MP4, AVI, MOV, MKV, WebM
- Audio formats: MP3, WAV, M4A, OGG, FLAC
- Batch processing support
- Quality presets

## 🛠️ Tech Stack

### Frontend

- **[Next.js 16](https://nextjs.org/)** - React framework with App Router
- **[React 19](https://react.dev/)** - UI library
- **[TypeScript](https://www.typescriptlang.org/)** - Type safety
- **[Tailwind CSS](https://tailwindcss.com/)** - Styling
- **[Lucide React](https://lucide.dev/)** - Icon library

### Desktop

- **[Electron](https://www.electronjs.org/)** - Cross-platform desktop app framework
- **[Electron Builder](https://www.electron.build/)** - Build and packaging

### Media Processing

- **[yt-dlp](https://github.com/yt-dlp/yt-dlp)** - YouTube download engine (bundled)
- **[ffmpeg-static](https://www.npmjs.com/package/ffmpeg-static)** - Media processing (bundled)

## 🔨 How It Was Built

### Architecture

Media Toolkit is built using a **hybrid architecture** combining:

1. **Next.js Frontend** - Modern React-based UI with server-side rendering capabilities
2. **Electron Main Process** - Native desktop integration and system access
3. **IPC Communication** - Secure message passing between renderer and main process
4. **Bundled Binaries** - Self-contained media processing tools

### Key Technical Decisions

#### 1. **Next.js + Electron Hybrid**

```
┌─────────────────────────────────────┐
│         Electron Main Process       │
│  (Node.js, System Access, Binaries) │
└──────────────┬──────────────────────┘
               │ IPC
               │
┌──────────────▼──────────────────────┐
│      Next.js Renderer Process       │
│   (React, UI Components, Routing)   │
└─────────────────────────────────────┘
```

This architecture provides:

- ✅ Modern React development experience
- ✅ Fast hot module replacement during development
- ✅ Native desktop capabilities (file system, executables)
- ✅ Cross-platform compatibility

#### 2. **Bundled Binary Approach**

Instead of relying on system-installed tools, all required binaries are bundled:

```
app.asar
├── Resources/
│   ├── ffmpeg-static/
│   │   ├── ffmpeg (macOS)
│   │   ├── ffmpeg.exe (Windows)
│   │   └── ffmpeg (Linux)
│   └── binaries/
│       ├── mac-arm64/
│       │   └── yt-dlp
│       ├── mac-x64/
│       │   └── yt-dlp
│       ├── win-x64/
│       │   └── yt-dlp.exe
│       └── linux-x64/
│           └── yt-dlp
```

**Benefits:**

- Works on any machine without dependencies
- Consistent behavior across all platforms
- No "yt-dlp not found" or "ffmpeg not installed" errors
- Predictable version control

#### 3. **Waveform Visualization**

Real-time audio waveform generation using Web Audio API:

```typescript
// Decode audio file
const audioContext = new AudioContext();
const arrayBuffer = await file.arrayBuffer();
const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

// Generate normalized waveform data
const rawData = audioBuffer.getChannelData(0);
const samples = width; // One bar per pixel
const blockSize = Math.floor(rawData.length / samples);

// Sample and normalize
for (let i = 0; i < samples; i++) {
  let sum = 0;
  for (let j = 0; j < blockSize; j++) {
    sum += Math.abs(rawData[blockStart + j]);
  }
  waveformData.push(sum / blockSize / maxAmplitude);
}
```

#### 4. **Cross-Platform Binary Resolution**

Platform-specific binary paths are resolved at runtime:

```javascript
function getBinaryPath(binaryName) {
  const platform =
    process.platform === "darwin"
      ? "mac"
      : process.platform === "win32"
      ? "win"
      : "linux";
  const arch = process.arch; // 'arm64' or 'x64'

  // For yt-dlp
  if (binaryName === "yt-dlp") {
    const ext = platform === "win" ? ".exe" : "";
    return path.join(
      process.resourcesPath,
      "binaries",
      `${platform}-${arch}`,
      `yt-dlp${ext}`
    );
  }

  // For ffmpeg - use ffmpeg-static (automatic platform detection)
  return require("ffmpeg-static");
}
```

#### 5. **IPC Communication Pattern**

Secure communication between renderer and main process:

```typescript
// Renderer Process (React Component)
const result = await window.electron.downloadVideo({
  url: videoUrl,
  type: "video",
  quality: "1080p",
});

// Main Process (Electron)
ipcMain.handle("download-video", async (event, { url, type, quality }) => {
  const ytdlpPath = getBinaryPath("yt-dlp");
  const ffmpegPath = getBinaryPath("ffmpeg");

  // Execute yt-dlp with bundled ffmpeg
  const args = [url, "-o", outputPath, "--ffmpeg-location", ffmpegPath];
  const ytdlp = spawn(ytdlpPath, args);

  // Return result to renderer
  return { success: true, outputPath };
});
```

### Build Process

#### Development

```bash
# Terminal 1: Start Next.js dev server
npm run dev

# Terminal 2: Start Electron (waits for Next.js)
npm run electron
```

#### Production Build

```bash
# Build for all platforms
npm run electron:build:all

# Output:
# ├── macOS: .dmg installer
# ├── Windows: .exe installer + portable
# └── Linux: .AppImage + .deb package
```

The build process:

1. ✅ Compiles Next.js to static output
2. ✅ Bundles Electron main process
3. ✅ Copies platform-specific binaries
4. ✅ Packages with electron-builder
5. ✅ Generates installers for each platform

### Challenges Solved

#### 1. **Audio-Only Downloads**

**Problem:** yt-dlp couldn't find ffmpeg to merge video+audio streams.

**Solution:** Added `--ffmpeg-location` flag to explicitly provide bundled ffmpeg path:

```javascript
args.push("--ffmpeg-location", getBinaryPath("ffmpeg"));
```

#### 2. **Icon Format Issues**

**Problem:** JPEG files named as `.icns` and `.ico` caused black icons.

**Solution:** Generated proper icons using `iconutil` (macOS) and ImageMagick (Windows):

```bash
# macOS
iconutil -c icns icon.iconset

# Windows
magick icon.png -define icon:auto-resize=256,128,96,64,48,32,16 icon.ico
```

#### 3. **Timeline Playhead Overflow**

**Problem:** Current time indicator could go outside trim boundaries.

**Solution:** Clamp playhead position between trim edges:

```javascript
const clampedTime = Math.max(trimStart, Math.min(currentTime, trimEnd));
style={{ left: `${(clampedTime / duration) * 100}%` }}
```

## 📥 Installation

### Download Pre-Built Apps

**macOS:**

- [Download for Apple Silicon (M1/M2/M3)](dist/Media%20Toolkit-1.0.0-arm64.dmg)
- [Download for Intel Mac](dist/Media%20Toolkit-1.0.0.dmg)

**Windows:**

- [Download Installer](dist/Media%20Toolkit%20Setup%201.0.0.exe)
- [Download Portable](dist/Media%20Toolkit%201.0.0.exe)

**Linux:**

- [Download AppImage](dist/Media%20Toolkit-1.0.0.AppImage)

## 💻 Development

### Prerequisites

- Node.js 18+ or 20+
- pnpm (recommended) or npm
- Git

### Setup

```bash
# Clone repository
git clone <repository-url>
cd yt-downloader

# Install dependencies
pnpm install

# Download binaries (if not included)
# macOS
curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos -o binaries/mac-arm64/yt-dlp
chmod +x binaries/mac-arm64/yt-dlp

# Windows
curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe -o binaries/win-x64/yt-dlp.exe

# Linux
curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o binaries/linux-x64/yt-dlp
chmod +x binaries/linux-x64/yt-dlp
```

### Run Development Server

```bash
# Start both Next.js and Electron
pnpm electron:dev

# Or run separately:
# Terminal 1
pnpm dev

# Terminal 2
pnpm electron
```

The app will open automatically and hot-reload on changes.

## 🏗️ Building for Production

### Build for Current Platform

```bash
# macOS
pnpm electron:build:mac

# Windows
pnpm electron:build:win

# Linux
pnpm electron:build:linux
```

### Build for All Platforms

```bash
pnpm electron:build:all
```

Output will be in the `dist/` folder:

```
dist/
├── Media Toolkit-1.0.0-arm64.dmg      # macOS ARM
├── Media Toolkit-1.0.0.dmg            # macOS Intel
├── Media Toolkit Setup 1.0.0.exe      # Windows Installer
├── Media Toolkit 1.0.0.exe            # Windows Portable
├── Media-Toolkit-1.0.0.AppImage       # Linux Universal
└── media-toolkit_1.0.0_amd64.deb      # Debian/Ubuntu
```

### Code Signing (Optional)

For macOS:

```bash
# Requires Apple Developer account
export APPLE_ID="your@email.com"
export APPLE_ID_PASSWORD="app-specific-password"
pnpm electron:build:mac
```

For Windows:

```bash
# Requires code signing certificate
pnpm electron:build:win
```

## 📁 Project Structure

```
yt-downloader/
├── app/                          # Next.js app directory
│   ├── components/              # React components
│   │   ├── YouTubeDownload.tsx  # YouTube downloader UI
│   │   ├── VideoEditor.tsx      # Video editor UI
│   │   ├── AudioEditor.tsx      # Audio editor UI
│   │   └── FileConverter.tsx    # File converter UI
│   ├── globals.css              # Global styles
│   ├── layout.tsx               # Root layout
│   └── page.tsx                 # Home page
├── Electron/                    # Electron main process
│   ├── main.js                  # Main entry point
│   ├── preload.js               # Context bridge
│   └── electron-env.d.ts        # TypeScript definitions
├── binaries/                    # Platform-specific binaries
│   ├── mac-arm64/              # macOS Apple Silicon
│   ├── mac-x64/                # macOS Intel
│   ├── win-x64/                # Windows 64-bit
│   └── linux-x64/              # Linux 64-bit
├── electron-builder-resources/  # Build resources
│   ├── icon.icns               # macOS icon
│   ├── icon.ico                # Windows icon
│   └── icon.png                # Linux icon
├── readmeImages/               # Documentation images
├── public/                     # Static assets
├── dist/                       # Build output (generated)
├── out/                        # Next.js export (generated)
├── package.json                # Dependencies and scripts
├── next.config.ts              # Next.js configuration
├── tailwind.config.ts          # Tailwind CSS configuration
└── tsconfig.json               # TypeScript configuration
```

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - React framework
- [Electron](https://www.electronjs.org/) - Desktop app framework
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) - YouTube download engine
- [FFmpeg](https://ffmpeg.org/) - Media processing

---

**Built with ❤️ Be lazy Be innovative**
