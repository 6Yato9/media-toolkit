# Binary Bundling Configuration

## Overview
The app now **only uses bundled binaries** and will never fall back to system-installed versions. This ensures the app works on any machine, even if the user doesn't have ffmpeg or yt-dlp installed.

## Bundled Binaries

### 1. **ffmpeg** (via ffmpeg-static)
- **Development:** Uses `ffmpeg-static` npm package (43MB, full-featured)
- **Production:** Bundles `ffmpeg-static` binary in `extraResources`
- **Platforms:** Automatically selects correct binary for macOS (arm64/x64), Windows, Linux
- **Location in app:** 
  - `Resources/ffmpeg-static/ffmpeg` (macOS/Linux)
  - `Resources/ffmpeg-static/ffmpeg.exe` (Windows)

### 2. **yt-dlp**
- **Development:** Uses binary from `binaries/mac-arm64/yt-dlp`
- **Production:** Bundled in `extraResources/binaries/`
- **Version:** 2025.10.22
- **Location in app:** `Resources/binaries/{platform}-{arch}/yt-dlp`

## How It Works

### Development Mode
```javascript
// ffmpeg: uses ffmpeg-static package
const ffmpegPath = require('ffmpeg-static');

// yt-dlp: uses binaries/mac-arm64/yt-dlp
const ytdlpPath = 'binaries/mac-arm64/yt-dlp';
```

### Production Mode
```javascript
// ffmpeg: tries multiple locations
1. Resources/ffmpeg-static/ffmpeg
2. app.asar.unpacked/node_modules/ffmpeg-static/ffmpeg
3. Resources/binaries/{platform}-{arch}/ffmpeg (fallback)

// yt-dlp: uses bundled binary
Resources/binaries/{platform}-{arch}/yt-dlp
```

## Error Handling
- **If binary not found:** App throws an error (never falls back to system binaries)
- **Missing in dev:** Shows helpful error message with installation instructions
- **Missing in production:** Indicates packaging issue

## electron-builder Configuration

### Files to Bundle
```json
"files": [
  "out/**/*",
  "Electron/**/*",
  "package.json",
  "node_modules/ffmpeg-static/**/*"
]
```

### Extra Resources
```json
"extraResources": [
  {
    "from": "binaries",
    "to": "binaries",
    "filter": ["**/*"]
  },
  {
    "from": "node_modules/ffmpeg-static",
    "to": "ffmpeg-static",
    "filter": ["**/*"]
  }
]
```

### ASAR Unpacking
```json
"asarUnpack": [
  "binaries/**/*",
  "node_modules/ffmpeg-static/**/*"
]
```

## Testing

### Verify Binaries in Dev
```bash
# Test ffmpeg
NODE_ENV=development npm run electron
# Should show: "[BINARY] ✓ Using ffmpeg-static in dev: /path/to/ffmpeg"

# Test yt-dlp
# Should show: "[BINARY] ✓ Using bundled yt-dlp in dev: /path/to/binaries/mac-arm64/yt-dlp"
```

### Verify Binaries in Production
```bash
# Build app
npm run electron:build:mac

# Run from terminal to see logs
"/path/to/Media Toolkit.app/Contents/MacOS/Media Toolkit"

# Should show:
# [BINARY] ✓ Found ffmpeg at: Resources/ffmpeg-static/ffmpeg
# [BINARY] ✓ Found yt-dlp at: Resources/binaries/mac-arm64/yt-dlp
```

### Check Bundle Contents
```bash
# Check if ffmpeg-static is bundled
ls -lh "dist/mac-arm64/Media Toolkit.app/Contents/Resources/ffmpeg-static/"

# Check if yt-dlp is bundled
ls -lh "dist/mac-arm64/Media Toolkit.app/Contents/Resources/binaries/mac-arm64/"
```

## Benefits

✅ **Self-contained:** App works without system dependencies
✅ **Version control:** Always uses tested versions
✅ **Cross-platform:** Automatically selects correct binaries
✅ **No silent failures:** Throws errors if binaries missing
✅ **Easy debugging:** Detailed logging shows exactly which binary is used

## Dependencies

### Required npm packages
```json
{
  "ffmpeg-static": "^5.2.0"
}
```

### Required files
```
binaries/
  mac-arm64/
    yt-dlp
    ffmpeg (optional fallback)
  mac-x64/
    yt-dlp
    ffmpeg (optional fallback)
  win-x64/
    yt-dlp.exe
  linux-x64/
    yt-dlp
```

## Troubleshooting

### "ffmpeg-static package not installed"
```bash
npm install ffmpeg-static
```

### "yt-dlp not found in binaries folder"
Download latest yt-dlp:
```bash
# macOS arm64
curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos -o binaries/mac-arm64/yt-dlp
chmod +x binaries/mac-arm64/yt-dlp

# macOS x64
curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos -o binaries/mac-x64/yt-dlp
chmod +x binaries/mac-x64/yt-dlp
```

### "Required binary not found" in production
1. Check electron-builder config includes binaries
2. Verify binaries exist before building
3. Check build logs for warnings about missing files
