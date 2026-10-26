/**
 * Helper utility for safely downloading video files in the browser environment.
 * 
 * Fetches the MP4 file via the authenticated in-session HTTP client to produce a local
 * Blob object URL. This avoids cross-origin top-frame navigation issues and Google AI Studio
 * cookie authentication errors triggered by raw anchor tags with remote hrefs.
 */

export async function downloadVideoFile(url: string, suggestedFilename?: string): Promise<void> {
  if (!url) {
    throw new Error('No video URL provided for download.');
  }

  const cleanFilename = sanitizeFilename(suggestedFilename || 'vidpulse-reel.mp4');

  // Case 1: Already a local Blob or Data URL
  if (url.startsWith('blob:') || url.startsWith('data:')) {
    triggerAnchorDownload(url, cleanFilename);
    return;
  }

  // Case 2: Remote / Relative server URL (e.g., /exports/VidPulse_...mp4)
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'video/mp4, video/*, */*',
      },
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status} ${response.statusText}`);
    }

    const blob = await response.blob();
    if (!blob || blob.size === 0) {
      throw new Error('Downloaded video file is empty (0 bytes).');
    }

    // Force MP4 MIME type so device media players handle it natively
    const mp4Blob = blob.type === 'video/mp4' ? blob : new Blob([blob], { type: 'video/mp4' });
    const blobUrl = URL.createObjectURL(mp4Blob);

    triggerAnchorDownload(blobUrl, cleanFilename);

    // Revoke object URL after delay to allow mobile & desktop browsers to finish saving
    setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
    }, 10000);
  } catch (error: any) {
    console.error('downloadVideoFile error:', error);
    throw new Error(`Failed to download MP4 file: ${error.message || 'Unknown network error'}`);
  }
}

function sanitizeFilename(filename: string): string {
  // Ensure extension is .mp4
  let base = filename.trim();
  if (!base.toLowerCase().endsWith('.mp4')) {
    base += '.mp4';
  }
  // Sanitize non-standard characters
  return base.replace(/[/\\?%*:|"<>]/g, '_');
}

function triggerAnchorDownload(blobUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.style.display = 'none';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
