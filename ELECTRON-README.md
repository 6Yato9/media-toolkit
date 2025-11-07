# YouTube Downloader - Electron App

A desktop application for downloading YouTube videos and audio, built with Next.js and Electron.

## Prerequisites

- Node.js 18+ and pnpm installed
- `yt-dlp` installed on your system: `brew install yt-dlp`
- For Mac App Store: Apple Developer Account with valid certificates

## Development

### Run in Development Mode

```bash
# Install dependencies
pnpm install

# Run Electron app in development mode (with hot reload)
pnpm electron:dev
```

This will start the Next.js dev server and Electron app simultaneously. The app will automatically reload when you make changes.

## Building the App

### Build for Mac (DMG)

```bash
pnpm electron:build:mac
```

This creates a `.dmg` installer in the `dist` folder.

### Build for Mac App Store

```bash
pnpm electron:build:mas
```

This creates a `.pkg` file for Mac App Store submission.

## Publishing to Mac App Store

### 1. Prepare Your Apple Developer Account

1. Join the [Apple Developer Program](https://developer.apple.com/programs/) ($99/year)
2. Create an App ID in the [Apple Developer Portal](https://developer.apple.com/account)
   - Use identifier: `com.yourcompany.ytdownloader` (or customize in package.json)
   - Enable App Sandbox capability

### 2. Create Certificates

You need two certificates:
- **Mac App Distribution** certificate
- **Mac Installer Distribution** certificate

Download them from [Apple Developer Certificates page](https://developer.apple.com/account/resources/certificates/list)

### 3. Create Provisioning Profile

1. Go to [Provisioning Profiles](https://developer.apple.com/account/resources/profiles/list)
2. Create a new Mac App Store profile
3. Download and save as `electron-builder-resources/embedded.provisionprofile`

### 4. Update Configuration

Edit `package.json`:
- Change `appId` to your actual App ID
- Update `author` with your name and email
- Update `productName` if desired

### 5. Set Environment Variables

For notarization (optional for MAS):
```bash
export APPLE_ID="your-apple-id@email.com"
export APPLE_APP_SPECIFIC_PASSWORD="xxxx-xxxx-xxxx-xxxx"
export APPLE_TEAM_ID="YOUR_TEAM_ID"
```

### 6. Build and Sign

```bash
# Build for Mac App Store
pnpm electron:build:mas
```

The signed `.pkg` file will be in the `dist` folder.

### 7. Submit to App Store

1. Open **Transporter** app (install from Mac App Store)
2. Sign in with your Apple ID
3. Click "+" and select your `.pkg` file
4. Click "Deliver"

### 8. App Store Connect

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Create a new app
3. Fill in all required information
4. Select the build you just uploaded
5. Submit for review

## App Icons

You need to create an app icon:

1. Create a 1024x1024 PNG icon
2. Convert to ICNS format:
   ```bash
   # Using iconutil (built into macOS)
   mkdir MyIcon.iconset
   sips -z 16 16     icon.png --out MyIcon.iconset/icon_16x16.png
   sips -z 32 32     icon.png --out MyIcon.iconset/icon_16x16@2x.png
   sips -z 32 32     icon.png --out MyIcon.iconset/icon_32x32.png
   sips -z 64 64     icon.png --out MyIcon.iconset/icon_32x32@2x.png
   sips -z 128 128   icon.png --out MyIcon.iconset/icon_128x128.png
   sips -z 256 256   icon.png --out MyIcon.iconset/icon_128x128@2x.png
   sips -z 256 256   icon.png --out MyIcon.iconset/icon_256x256.png
   sips -z 512 512   icon.png --out MyIcon.iconset/icon_256x256@2x.png
   sips -z 512 512   icon.png --out MyIcon.iconset/icon_512x512.png
   sips -z 1024 1024 icon.png --out MyIcon.iconset/icon_512x512@2x.png
   iconutil -c icns MyIcon.iconset
   ```
3. Move the resulting `MyIcon.icns` to `electron-builder-resources/icon.icns`

Or use an online tool: https://cloudconvert.com/png-to-icns

## Important Notes

### yt-dlp Dependency

The app requires `yt-dlp` to be installed on the user's system. Options:

1. **Bundle yt-dlp with the app** (recommended for App Store):
   - Download yt-dlp binary
   - Include it in the app bundle
   - Update `Electron/main.js` to use the bundled binary

2. **Install via Homebrew** (for development):
   - Users need to install: `brew install yt-dlp`

### App Sandbox Limitations

Mac App Store apps run in a sandbox with limited permissions:
- ✅ Network access is allowed
- ✅ User-selected file access is allowed
- ⚠️ Running external binaries (like yt-dlp) may be restricted

You may need to bundle yt-dlp as a resource within the app and ensure it's signed with the app.

### Code Signing

For distribution outside the Mac App Store, you need:
1. Developer ID Application certificate
2. Notarization via Apple

The `notarize.js` script handles this automatically if you set the environment variables.

## Troubleshooting

### "App is damaged" error
Run: `xattr -cr /path/to/YouTube\ Downloader.app`

### Notarization fails
Check your Apple ID credentials and app-specific password

### yt-dlp not found
Install yt-dlp: `brew install yt-dlp`

## License

Remember to add a license file before publishing to the App Store.

## Support

For App Store submission help: https://developer.apple.com/support/app-store-connect/
