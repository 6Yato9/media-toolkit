import { NextRequest, NextResponse } from 'next/server';
import { readFileSync, unlinkSync, existsSync, readdirSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { spawn } from 'child_process';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const url = searchParams.get('url');
    const type = searchParams.get('type');
    const quality = searchParams.get('quality');
    const format = searchParams.get('format');

    if (!url || !type) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    // Generate temporary file path
    const timestamp = Date.now();
    const extension = type === 'video' ? 'mp4' : (format || 'mp3');
    const outputTemplate = join(tmpdir(), `youtube-${timestamp}.%(ext)s`);

    // Build yt-dlp arguments
    const args = [url, '-o', outputTemplate, '--no-playlist'];

    if (type === 'video') {
      // Map quality to format string
      const qualityMap: { [key: string]: string } = {
        '1080p': 'bestvideo[height<=1080]+bestaudio/best[height<=1080]',
        '720p': 'bestvideo[height<=720]+bestaudio/best[height<=720]',
        '480p': 'bestvideo[height<=480]+bestaudio/best[height<=480]',
        '360p': 'bestvideo[height<=360]+bestaudio/best[height<=360]',
      };
      
      args.push('-f', qualityMap[quality || '720p']);
      args.push('--merge-output-format', 'mp4');
    } else {
      // Audio only
      args.push('-x'); // Extract audio
      args.push('--audio-format', format || 'mp3');
      args.push('--audio-quality', '0'); // Best quality
    }

    // Download using yt-dlp
    await new Promise<void>((resolve, reject) => {
      const ytdlp = spawn('yt-dlp', args);
      
      let errorOutput = '';
      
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

    // Find the downloaded file (yt-dlp replaces %(ext)s with actual extension)
    const tmpDir = tmpdir();
    const files = readdirSync(tmpDir);
    const downloadedFile = files.find((f: string) => f.startsWith(`youtube-${timestamp}.`));
    
    if (!downloadedFile) {
      throw new Error('Downloaded file not found');
    }
    
    const outputPath = join(tmpDir, downloadedFile);

    // Read the file
    const buffer = readFileSync(outputPath);

    // Clean up the temporary file
    try {
      unlinkSync(outputPath);
    } catch (e) {
      // Ignore cleanup errors
    }

    // Determine content type
    const contentType = type === 'video' 
      ? 'video/mp4' 
      : format === 'mp4' ? 'audio/mp4' : 'audio/mpeg';

    // Return the file as a download
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="youtube-${type}-${timestamp}.${extension}"`,
        'Content-Length': buffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Download failed' },
      { status: 500 }
    );
  }
}
