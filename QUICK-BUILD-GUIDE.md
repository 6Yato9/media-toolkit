# Quick Build Guide

## 🚀 Build Your App (3 Steps)

### 1. Create Icons (One-time setup)

**Option A: Use the script (requires ImageMagick)**
```bash
chmod +x create-icons.sh
./create-icons.sh path/to/your-1024x1024-icon.png
```

**Option B: Manual creation**
- Place these files in `electron-builder-resources/`:
  - `icon.icns` (Mac)
  - `icon.ico` (Windows) 
  - `icon.png` (Linux, 512x512)

**Option C: Use online tools**
- Upload your image to: https://icon.kitchen
- Download icons for all platforms
- Place in `electron-builder-resources/`

### 2. Update App Info

Edit `package.json`:
```json
{
  "name": "your-app-name",
  "version": "1.0.0",
  "description": "Your app description",
  "author": "Your Name <email@example.com>",
  "build": {
    "appId": "com.yourcompany.yourapp"
  }
}
```

### 3. Build!

**Build for your current platform:**
```bash
pnpm electron:build
```

**Or build for specific platform:**
```bash
# Mac (DMG + ZIP)
pnpm electron:build:mac

# Windows (Installer + Portable)
pnpm electron:build:win

# Linux (AppImage + DEB)
pnpm electron:build:linux

# All platforms
pnpm electron:build:all
```

## 📦 Where to Find Your App

After building, check the `dist/` folder:

**Mac:**
- `Media Toolkit-1.0.0-universal.dmg` ← Share this
- `Media Toolkit-1.0.0-mac-universal.zip`

**Windows:**
- `Media Toolkit Setup 1.0.0.exe` ← Installer
- `Media Toolkit 1.0.0.exe` ← Portable (no install)

**Linux:**
- `Media-Toolkit-1.0.0.AppImage` ← Universal
- `media-toolkit_1.0.0_amd64.deb` ← Ubuntu/Debian

## 🎯 What Each Build Does

| Platform | Format | What it does |
|----------|--------|--------------|
| Mac | DMG | Drag-to-Applications installer |
| Mac | ZIP | Compressed app bundle |
| Windows | NSIS | Full installer with options |
| Windows | Portable | Single .exe, no installation |
| Linux | AppImage | Run anywhere, no install |
| Linux | DEB | Install on Ubuntu/Debian |

## ⚡ Quick Test Build

To test if everything works:

```bash
# 1. Install dependencies
pnpm install

# 2. Build Next.js app
pnpm build

# 3. Try building for your platform
pnpm electron:build
```

## 🔧 Troubleshooting

**"Icon not found" error?**
- Create icons first (see step 1)

**Build takes forever?**
- Normal! First build is slow
- Mac builds take ~5-10 min
- Windows/Linux faster (~2-5 min)

**Can't build for other platforms?**
- Mac can build all (with Docker/Wine)
- Windows can't build Mac easily
- Use GitHub Actions for multi-platform

## 📚 More Details

See [BUILD.md](./BUILD.md) for advanced options:
- Cross-platform building
- Code signing
- Auto-updates
- Distribution tips

## ✅ Pre-Release Checklist

- [ ] Icons created
- [ ] App info updated in package.json
- [ ] Built and tested on target platform
- [ ] Version number updated
- [ ] Release notes prepared

Now distribute your `dist/` files! 🎉
