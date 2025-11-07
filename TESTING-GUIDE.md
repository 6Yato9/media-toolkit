# Testing Guide for Media Toolkit

## ✅ What Was Fixed

1. **Fixed binary folder structure** - Binaries are now correctly placed at:
   - `binaries/mac-arm64/yt-dlp` and `ffmpeg`
   - `binaries/mac-x64/yt-dlp` and `ffmpeg`

2. **Improved binary path resolution** - Code now:
   - Checks multiple possible locations
   - Auto-detects architecture (arm64 or x64)
   - Makes binaries executable automatically
   - Shows detailed logging for debugging

3. **Built separate DMGs** for Intel and Apple Silicon

## 📦 New Builds

- **`Media Toolkit-1.0.0-arm64.dmg`** - For Apple Silicon (M1/M2/M3) ← **Use this one!**
- **`Media Toolkit-1.0.0.dmg`** - For Intel Macs

## 🧪 How to Test

### 1. Install the App
```bash
open "dist/Media Toolkit-1.0.0-arm64.dmg"
```

Drag "Media Toolkit" to Applications and open it.

### 2. Test YouTube Download
1. Click **"YouTube Downloader"**
2. Paste any YouTube URL (e.g., `https://www.youtube.com/watch?v=dQw4w9WgXcQ`)
3. Select **Video** or **Audio**
4. Click **Download**
5. Check the logs in Terminal (see below)

### 3. Test Video Editor
1. Click **"Video Editor"**
2. Import a video file
3. Make some edits (trim, cut)
4. Click **Export**
5. Check if export works

### 4. Test File Converter
1. Click **"File Converter"**
2. Select a file (video, audio, or image)
3. Choose target format
4. Click **Convert**
5. Check if conversion works

## 🔍 Viewing Console Logs (IMPORTANT FOR DEBUGGING!)

To see detailed logging about what's happening, **you MUST run the app from Terminal**:

```bash
# Run the app's executable directly to see all logs
"dist/mac-arm64/Media Toolkit.app/Contents/MacOS/Media Toolkit"
```

You should see logs like:
```
[BINARY] Looking for yt-dlp (platform: mac, arch: arm64)
[BINARY] ✓ Found yt-dlp at: /path/to/binaries/mac-arm64/yt-dlp
[DOWNLOAD] Type: video, Quality: 720p, Format: undefined
[DOWNLOAD] Format selector: bv*[height<=720]+ba/b[height<=720]
[DOWNLOAD] yt-dlp args: [ ... ]
[DOWNLOAD] yt-dlp stderr: [download] Downloading item 1 of 1
[DOWNLOAD] yt-dlp exited with code 0
[DOWNLOAD] Download completed successfully
[DOWNLOAD] Found file: youtube-1234567890.mp4
[DOWNLOAD] File size: 12345678 bytes
```

**If you get an m4a file instead of mp4, the logs will show WHY!**

## ⚠️ Known Issues to Watch For

### If yt-dlp fails:
- Check logs for "❌ Bundled binary not found"
- The binary should be at `Contents/Resources/binaries/mac-arm64/yt-dlp`

### If ffmpeg fails (video editing/conversion):
- The arm64 ffmpeg (478KB) is from Homebrew and may need shared libraries
- If it fails with library errors, I'll need to get a static build
- The x64 ffmpeg (77MB) is a full static build and should work fine

### Error messages to look for:
- ✅ `spawn yt-dlp ENOENT` - Should be **GONE** now
- ✅ `spawn ffmpeg ENOENT` - Should be **GONE** now
- ⚠️ `dyld: Library not loaded` - ffmpeg shared library issue (we can fix)

## 📝 What to Report Back

Please tell me:
1. ✅ **YouTube download works?** (yes/no)
2. ✅ **Video editing/export works?** (yes/no)
3. ✅ **File conversion works?** (yes/no)
4. 📋 **Any error messages?** (copy the exact message)
5. 📋 **Console logs** (if you ran from Terminal)

## 🔧 If Something Doesn't Work

The app will show detailed logs about where it's looking for binaries. If you still get errors:

1. Run the app from Terminal (commands above)
2. Copy the **entire console output**
3. Share it with me
4. I can then fix the exact path or get better binaries
