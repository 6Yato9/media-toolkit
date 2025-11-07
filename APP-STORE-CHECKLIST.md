# Mac App Store Publishing Checklist

Your Electron YouTube Downloader app is now ready for Mac App Store submission! Follow this checklist:

## ✅ Completed Setup

- [x] Electron app created with Next.js frontend
- [x] Download functionality working via `yt-dlp`
- [x] Electron main process and preload scripts configured
- [x] electron-builder configured for Mac App Store
- [x] Entitlements files created
- [x] Notarization script ready
- [x] App running successfully in development

## 📋 Before Building for App Store

### 1. Create App Icon (REQUIRED)
⚠️ **Critical Step**

1. Design a 1024x1024 PNG icon for your app
2. Convert it to ICNS format (instructions in `electron-builder-resources/ICON-INSTRUCTIONS.md`)
3. Save as `electron-builder-resources/icon.icns`

### 2. Update App Information

Edit `package.json` and update:
```json
{
  "name": "yt-downloader",
  "version": "1.0.0",
  "description": "Your app description",
  "author": "Your Name <your.email@example.com>",
  "build": {
    "appId": "com.yourcompany.ytdownloader"
  }
}
```

**Important:** The `appId` must match the App ID you create in Apple Developer Portal.

### 3. Apple Developer Account Setup

1. **Join Apple Developer Program** ($99/year)
   - Go to https://developer.apple.com/programs/
   
2. **Create App ID**
   - Visit https://developer.apple.com/account/resources/identifiers/list
   - Click "+" to create new identifier
   - Choose "App IDs"
   - Use the same ID as your `appId` in package.json
   - Enable "App Sandbox" capability

3. **Create Certificates**
   
   You need TWO certificates:
   - **Mac App Distribution** - for signing the app
   - **Mac Installer Distribution** - for signing the installer package
   
   Download from: https://developer.apple.com/account/resources/certificates/list

4. **Create Provisioning Profile**
   - Go to https://developer.apple.com/account/resources/profiles/list
   - Create "Mac App Store" profile
   - Download it
   - Save as `electron-builder-resources/embedded.provisionprofile`

### 4. Handle yt-dlp Dependency

⚠️ **Critical for App Store Approval**

The app currently requires `yt-dlp` to be installed on the user's system. For App Store distribution, you have two options:

#### Option A: Bundle yt-dlp (Recommended)
1. Download yt-dlp binary: `brew install yt-dlp`
2. Copy binary: `cp $(which yt-dlp) ./resources/yt-dlp`
3. Update `Electron/main.js` to use bundled binary:
   ```javascript
   const ytdlpPath = app.isPackaged 
     ? path.join(process.resourcesPath, 'yt-dlp')
     : 'yt-dlp';
   ```
4. Add to `package.json` build config:
   ```json
   "extraResources": [
     {
       "from": "resources/yt-dlp",
       "to": "yt-dlp"
     }
   ]
   ```

#### Option B: User Instructions
Include a note that users need to install yt-dlp via Homebrew first.

### 5. Test Building

Before submitting, test the build process:

```bash
# Build for local testing
pnpm electron:build:mac

# Test the .dmg file in dist folder
open dist/YouTube\ Downloader-1.0.0.dmg
```

## 🚀 Building for Mac App Store

### Step 1: Set Environment Variables (for notarization)

```bash
export APPLE_ID="your-apple-id@email.com"
export APPLE_APP_SPECIFIC_PASSWORD="xxxx-xxxx-xxxx-xxxx"
export APPLE_TEAM_ID="YOUR_TEAM_ID"
```

To create app-specific password:
1. Go to https://appleid.apple.com/account/manage
2. Sign in
3. Go to Security → App-Specific Passwords
4. Generate new password

### Step 2: Build the App

```bash
pnpm electron:build:mas
```

This creates a signed `.pkg` file in the `dist` folder.

### Step 3: Upload to App Store Connect

1. **Install Transporter** (from Mac App Store)
2. Open Transporter
3. Sign in with your Apple ID
4. Click "+" and select your `.pkg` file
5. Click "Deliver"

### Step 4: Create App in App Store Connect

1. Go to https://appstoreconnect.apple.com
2. Click "My Apps" → "+"
3. Create new app:
   - **Platform:** macOS
   - **Name:** YouTube Downloader (or your chosen name)
   - **Primary Language:** English
   - **Bundle ID:** Select the one you created
   - **SKU:** A unique identifier (e.g., yt-downloader-001)

4. Fill in required information:
   - **Category:** Utilities
   - **Subtitle:** Download YouTube videos and audio
   - **Description:** Write a compelling description
   - **Keywords:** youtube, download, video, audio, mp3, mp4
   - **Screenshots:** Required (see below)
   - **Privacy Policy URL:** Required

### Step 5: Create Screenshots

You need screenshots at these sizes:
- 1280 x 800 pixels
- 1440 x 900 pixels
- 2560 x 1600 pixels
- 2880 x 1800 pixels

Use macOS Screenshot tool:
1. Run your app
2. Press Cmd+Shift+4
3. Press Space
4. Click the window

### Step 6: Submit for Review

1. In App Store Connect, select your uploaded build
2. Fill in "What's New in This Version"
3. Set pricing (free or paid)
4. Click "Submit for Review"

## 📝 App Store Review Guidelines

Important points for approval:

1. **Privacy Policy** (required)
   - Must explain what data is collected
   - If no data collected, state that clearly

2. **Copyright Compliance**
   - Add disclaimer about following YouTube's Terms of Service
   - Mention that users are responsible for downloaded content

3. **Functionality**
   - App must work as described
   - No crashes or bugs
   - Clear user instructions

4. **Sandbox Compliance**
   - App runs in sandbox with limited permissions
   - Only access files user explicitly selects

## ⚠️ Important Notes

### yt-dlp in Sandbox Environment

Mac App Store apps run in a strict sandbox. Running external binaries like `yt-dlp` has limitations:
- You MUST bundle yt-dlp with your app
- It must be properly signed
- It may still face restrictions

**Alternative Approach:** Consider using a web-based YouTube API library instead of yt-dlp for better App Store compliance.

### App Review Time

- Initial review: 1-3 days typically
- Can take up to 1 week
- Be prepared to respond to rejection with fixes

### After Approval

- App will appear on Mac App Store
- Updates follow the same process
- Each update requires review

## 🛠️ Development Commands

```bash
# Run in development with hot reload
pnpm electron:dev

# Build for Mac (DMG)
pnpm electron:build:mac

# Build for Mac App Store (PKG)
pnpm electron:build:mas
```

## 📚 Helpful Resources

- [Apple Developer Portal](https://developer.apple.com/account)
- [App Store Connect](https://appstoreconnect.apple.com)
- [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Electron Builder Docs](https://www.electron.build/)
- [Mac App Store Submission Guide](https://developer.apple.com/macos/submit/)

## 🐛 Troubleshooting

### "App is damaged" error
```bash
xattr -cr /path/to/YouTube\ Downloader.app
```

### Code signing fails
- Verify certificates are installed in Keychain
- Check provisioning profile is correct
- Ensure bundle ID matches everywhere

### Build fails
```bash
# Clean and rebuild
rm -rf dist out .next
pnpm install
pnpm electron:build:mas
```

### yt-dlp not found in packaged app
- Ensure yt-dlp is bundled in resources
- Check file permissions (must be executable)
- Verify path in main.js

## ✅ Final Checklist Before Submission

- [ ] App icon created and added
- [ ] Apple Developer Account active
- [ ] App ID created
- [ ] Certificates downloaded
- [ ] Provisioning profile created
- [ ] yt-dlp bundled with app
- [ ] App builds successfully
- [ ] Tested .pkg file locally
- [ ] Screenshots prepared
- [ ] Privacy policy written
- [ ] App description written
- [ ] App Store Connect app created
- [ ] Package uploaded via Transporter

Good luck with your app submission! 🚀
