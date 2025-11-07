# Building Media Toolkit

This guide explains how to build the Media Toolkit app for different platforms.

## Prerequisites

1. **Node.js and pnpm** installed
2. **Icon files** in `electron-builder-resources/` folder:
   - `icon.icns` (Mac)
   - `icon.ico` (Windows)
   - `icon.png` (Linux - 512x512 PNG)

## Build Commands

### Build for Current Platform
```bash
pnpm electron:build
```

### Build for Specific Platforms

**Mac (DMG and ZIP)**
```bash
pnpm electron:build:mac
```
Output: `dist/Media Toolkit-1.0.0-universal.dmg` and `.zip`

**Windows (Installer and Portable)**
```bash
pnpm electron:build:win
```
Output: `dist/Media Toolkit Setup 1.0.0.exe` and `Media Toolkit 1.0.0.exe` (portable)

**Linux (AppImage and DEB)**
```bash
pnpm electron:build:linux
```
Output: `dist/Media-Toolkit-1.0.0.AppImage` and `.deb`

**All Platforms**
```bash
pnpm electron:build:all
```

## Output Files

All builds will be in the `dist/` folder:

### Mac
- **DMG**: Drag-and-drop installer (recommended for distribution)
- **ZIP**: Compressed app bundle

### Windows
- **NSIS Installer**: Full installer with options
- **Portable**: Single `.exe` file (no installation needed)

### Linux
- **AppImage**: Universal Linux format (recommended)
- **DEB**: Debian/Ubuntu package

## Platform-Specific Notes

### Mac
- Universal build works on both Intel and Apple Silicon Macs
- DMG is the standard distribution format
- For App Store: Use separate signing/notarization process

### Windows
- 64-bit only (x64 architecture)
- NSIS installer allows custom install location
- Portable version requires no installation
- May need code signing certificate for production

### Linux
- AppImage works on most distributions
- DEB package for Debian/Ubuntu-based systems
- May need additional icon formats for some distros

## Icon Requirements

Create icons in the following sizes:

**Mac (.icns)**
- Create with: `iconutil -c icns icon.iconset`
- Required sizes: 16, 32, 64, 128, 256, 512, 1024

**Windows (.ico)**
- Required sizes: 16, 24, 32, 48, 64, 128, 256
- Use tools like ImageMagick or online converters

**Linux (.png)**
- Single 512x512 PNG file

## First Time Setup

1. Create icon files (see above)
2. Update `package.json`:
   - Change `appId` to your unique identifier
   - Update `author`, `copyright`
   - Set your `productName`

3. Run build:
```bash
pnpm electron:build:mac  # On Mac
pnpm electron:build:win  # On Windows or with Wine
pnpm electron:build:linux # On Linux or with Docker
```

## Cross-Platform Building

To build for all platforms from one machine, you'll need:

- **From Mac**: Can build Mac, Windows (with Wine), Linux (with Docker)
- **From Windows**: Can build Windows, Linux (with WSL/Docker)
- **From Linux**: Can build Linux, Windows (with Wine), Mac requires macOS

For easiest cross-platform builds, use:
- GitHub Actions (CI/CD)
- Docker containers
- Cloud build services

## Troubleshooting

**Build fails with "icon not found"**
- Make sure icon files exist in `electron-builder-resources/`
- Check file extensions match platform requirements

**Windows build on Mac fails**
- Install Wine: `brew install wine-stable`
- Or use Docker/CI for Windows builds

**Linux build fails**
- Install required dependencies: `sudo apt-get install rpm`

**"Cannot find module" errors**
- Run `pnpm install` first
- Make sure Next.js build completes: `pnpm build`

## Distribution Checklist

Before distributing your app:

- [ ] Update version in `package.json`
- [ ] Create proper icons for all platforms
- [ ] Update app name, author, copyright
- [ ] Test the app on each platform
- [ ] Consider code signing (Windows/Mac)
- [ ] Create release notes/changelog
- [ ] Set up auto-updates (optional)

## Auto-Updates (Optional)

To enable auto-updates, add to `package.json`:

```json
"publish": {
  "provider": "github",
  "owner": "your-username",
  "repo": "your-repo"
}
```

Then use electron-updater in your app.

## Resources

- [electron-builder docs](https://www.electron.build/)
- [Icon generation tools](https://www.electron.build/icons)
- [Code signing guide](https://www.electron.build/code-signing)
