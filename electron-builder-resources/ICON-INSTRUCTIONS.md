# App Icon Instructions

You need to create an app icon for your Electron app.

## Quick Steps

1. **Create or download a 1024x1024 PNG icon** for your app
   - Should represent your YouTube Downloader app
   - Consider using a play button or download icon design
   - Use transparent background

2. **Convert to ICNS format** using one of these methods:

### Method 1: Online Converter (Easiest)
- Go to https://cloudconvert.com/png-to-icns
- Upload your PNG file
- Download the resulting ICNS file
- Save as `icon.icns` in this folder

### Method 2: Using macOS iconutil
```bash
# Create iconset folder
mkdir MyIcon.iconset

# Generate all required sizes (assuming your source is icon.png)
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

# Convert to ICNS
iconutil -c icns MyIcon.iconset

# Move to this folder
mv MyIcon.icns icon.icns
```

## Free Icon Resources

- **Icons8**: https://icons8.com/
- **Flaticon**: https://www.flaticon.com/
- **IconScout**: https://iconscout.com/
- **Noun Project**: https://thenounproject.com/

## Requirements for Mac App Store

- Must be 1024x1024 pixels
- Should not have rounded corners (macOS adds them automatically)
- Use PNG format with transparency
- Avoid text in the icon (use symbols/graphics)

## Current Status

⚠️ **No icon file found**

Please create an `icon.icns` file and place it in this folder before building your app.
