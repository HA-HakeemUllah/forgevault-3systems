import { Readable } from 'stream';
import { statFile, streamFile } from './storage';

export async function fileResponse(fileKey, downloadName) {
  try {
    const stat = await statFile(fileKey);
    return new Response(Readable.toWeb(streamFile(fileKey)), {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Length': String(stat.size),
        'Content-Disposition': `attachment; filename="${downloadName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return new Response('File is not available.', { status: 404 });
  }
}
