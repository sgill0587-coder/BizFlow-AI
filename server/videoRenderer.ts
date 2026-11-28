import { execFileSync, spawn } from 'child_process';
import { randomBytes } from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import {
  renderCharacterSvg,
  renderStoryEnvironmentSvg,
  CharacterPose,
} from './characterRig';

interface Scene {
  sceneNumber: number;
  startSec: number;
  endSec: number;
  visualDescription: string;
  narration: string;
  captionHighlight: string;
  characterPose?: string;
  characterEmotion?: string;
  metricCallout?: string;
  backgroundScene?: string;
}

interface VideoRenderPayload {
  id: string;
  channelId: 'instagram-india' | 'youtube-usa';
  title: string;
  hook: string;
  category?: string;
  scenes: Scene[];
  estimatedDurationSec?: number;
  characterName?: string;
}

interface RenderOptions {
  voicePreference?: 'Kore' | 'Puck' | 'Zephyr' | 'Aoede' | 'Fenrir';
  bgmStyle?: 'lofi-groove' | 'trap-hustle' | 'deep-tech' | 'none';
  bgmVolume?: number; // 0.0 - 1.0
  aiInstance: GoogleGenAI;
  exportsDir: string;
}

/**
 * Escapes special XML/SVG characters
 */
function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Splits text into lines for SVG rendering
 */
function wrapSvgText(text: string, maxCharsPerLine = 30): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if ((currentLine + word).length > maxCharsPerLine && currentLine.length > 0) {
      lines.push(currentLine.trim());
      currentLine = word + ' ';
    } else {
      currentLine += word + ' ';
    }
  }
  if (currentLine.trim()) {
    lines.push(currentLine.trim());
  }
  return lines;
}

/**
 * Infers a suitable character pose if none is explicitly provided
 */
function getPoseForScene(scene: Scene, index: number): CharacterPose {
  if (
    scene.characterPose &&
    [
      'hook_shocked',
      'problem_concerned',
      'explaining_insight',
      'chart_pointing',
      'celebrating_growth',
      'thinking_rule',
      'cta_thumbsup',
    ].includes(scene.characterPose)
  ) {
    return scene.characterPose as CharacterPose;
  }

  const desc = (scene.visualDescription + ' ' + scene.narration).toLowerCase();
  if (desc.includes('hook') || desc.includes('secret') || desc.includes('kill') || desc.includes('threat') || index === 0) {
    return 'hook_shocked';
  }
  if (desc.includes('problem') || desc.includes('lose') || desc.includes('mistake') || desc.includes('trap')) {
    return 'problem_concerned';
  }
  if (desc.includes('profit') || desc.includes('grow') || desc.includes('crore') || desc.includes('million') || desc.includes('scale')) {
    return 'celebrating_growth';
  }
  if (desc.includes('chart') || desc.includes('graph') || desc.includes('number') || desc.includes('data')) {
    return 'chart_pointing';
  }
  if (desc.includes('follow') || desc.includes('comment') || desc.includes('subscribe') || index >= 4) {
    return 'cta_thumbsup';
  }
  return 'explaining_insight';
}

/**
 * Generates an ultra-sharp 9:16 (720x1280) SVG frame for a video scene with animated characters
 */
function generateSceneSvg(
  scene: Scene,
  totalScenes: number,
  video: VideoRenderPayload,
  totalDuration: number,
  frameInScene: number,
  fps: number,
  globalFrameIndex: number
): string {
  const isIndia = video.channelId === 'instagram-india';
  const sceneNum = scene.sceneNumber || 1;
  const characterId = isIndia ? 'kabir-india' : 'alex-usa';
  const characterPose = getPoseForScene(scene, sceneNum - 1);

  // Background Theme Gradients
  let bgGradient1 = '#0f172a';
  let bgGradient2 = '#1e1b4b';
  let bgGradient3 = '#311042';
  let accentColor = '#ec4899';
  let channelBadge = isIndia ? '🇮🇳 INSTAGRAM REELS • KABIR' : '🇺🇸 YOUTUBE SHORTS • ALEX';
  let currencyColor = isIndia ? '#f59e0b' : '#22c55e';

  if (isIndia) {
    if (sceneNum % 3 === 1) {
      bgGradient1 = '#1e1b4b';
      bgGradient2 = '#3b0764';
      bgGradient3 = '#0f172a';
    } else if (sceneNum % 3 === 2) {
      bgGradient1 = '#042f2e';
      bgGradient2 = '#134e4a';
      bgGradient3 = '#020617';
    } else {
      bgGradient1 = '#2e1065';
      bgGradient2 = '#4c0519';
      bgGradient3 = '#09090b';
    }
    accentColor = '#f97316';
  } else {
    currencyColor = '#22c55e';
    if (sceneNum % 3 === 1) {
      bgGradient1 = '#450a0a';
      bgGradient2 = '#1c1917';
      bgGradient3 = '#0a0a0a';
    } else if (sceneNum % 3 === 2) {
      bgGradient1 = '#172554';
      bgGradient2 = '#1e1b4b';
      bgGradient3 = '#020617';
    } else {
      bgGradient1 = '#14532d';
      bgGradient2 = '#064e3b';
      bgGradient3 = '#052e16';
    }
    accentColor = '#ef4444';
  }

  // Generate Character SVG markup
  const characterSvg = renderCharacterSvg({
    characterId,
    pose: characterPose,
    frame: frameInScene,
    fps,
    isSpeaking: true,
  });

  // Generate Storyboard Environment SVG markup
  const environmentSvg = renderStoryEnvironmentSvg(
    {
      sceneNumber: sceneNum,
      totalScenes,
      title: video.title,
      visualDescription: scene.visualDescription,
      narration: scene.narration,
      captionHighlight: scene.captionHighlight,
      metricCallout: scene.metricCallout,
      channelId: video.channelId,
    },
    frameInScene,
    fps
  );

  // Subtitle lines and highlight
  const narrationLines = wrapSvgText(scene.narration || '', 26);
  const highlightWord = escapeXml(scene.captionHighlight || 'KEY TAKEAWAY');

  // Compute progress bar width
  const progressPercent = Math.min(100, Math.max(5, (scene.endSec / totalDuration) * 100));
  const progressWidth = Math.round((640 * progressPercent) / 100);

  // Subtle, rhythmic camera push/pull for YouTube's hybrid fast-paced style.
  // Keep Instagram's established framing exactly unchanged.
  const t = frameInScene / fps;
  const cameraZoom = isIndia ? 1 : 1.035 + ((Math.sin(t * Math.PI * 1.25 + sceneNum * 0.7) + 1) / 2) * 0.035;
  const cameraPanX = isIndia ? 0 : Math.sin(t * Math.PI * 0.9 + sceneNum) * 8;
  const cameraPanY = isIndia ? 0 : Math.cos(t * Math.PI * 0.75 + sceneNum * 0.6) * 4;
  const barHeights = [
    12 + Math.sin(t * 12 + 0) * 10,
    18 + Math.sin(t * 14 + 1) * 14,
    10 + Math.sin(t * 11 + 2) * 8,
    22 + Math.sin(t * 16 + 3) * 16,
    14 + Math.sin(t * 13 + 4) * 12,
    20 + Math.sin(t * 15 + 5) * 15,
    11 + Math.sin(t * 10 + 6) * 9,
    24 + Math.sin(t * 17 + 7) * 16,
    16 + Math.sin(t * 12 + 8) * 12,
  ];

  return `<svg width="720" height="1280" viewBox="0 0 720 1280" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bgGradient1}" />
      <stop offset="50%" stop-color="${bgGradient2}" />
      <stop offset="100%" stop-color="${bgGradient3}" />
    </linearGradient>

    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${accentColor}" />
      <stop offset="100%" stop-color="${currencyColor}" />
    </linearGradient>

    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Background Base -->
  <rect width="720" height="1280" fill="url(#bg)" />

  <!-- Subtle Studio Grid Overlay -->
  <g opacity="0.04" stroke="#ffffff" stroke-width="1.5">
    <line x1="80" y1="0" x2="80" y2="1280" />
    <line x1="200" y1="0" x2="200" y2="1280" />
    <line x1="360" y1="0" x2="360" y2="1280" />
    <line x1="520" y1="0" x2="520" y2="1280" />
    <line x1="640" y1="0" x2="640" y2="1280" />
    <line x1="0" y1="200" x2="720" y2="200" />
    <line x1="0" y1="480" x2="720" y2="480" />
    <line x1="0" y1="760" x2="720" y2="760" />
    <line x1="0" y1="1040" x2="720" y2="1040" />
  </g>

  <!-- Top Channel Header Badge -->
  <g transform="translate(40, 70)">
    <rect width="640" height="58" rx="16" fill="#0f172a" fill-opacity="0.85" stroke="#334155" stroke-width="1.5" />
    <text x="24" y="37" font-family="'DejaVu Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="18" font-weight="800" fill="#f8fafc" letter-spacing="1">
      ${escapeXml(channelBadge)}
    </text>
    <rect x="475" y="13" width="145" height="32" rx="8" fill="#1e293b" />
    <text x="547" y="35" font-family="'DejaVu Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="15" font-weight="800" fill="#f59e0b" text-anchor="middle">
      SCENE ${sceneNum}/${totalScenes}
    </text>
  </g>

  <!-- Video Title Floating Pill -->
  <g transform="translate(40, 142)">
    <rect width="640" height="40" rx="10" fill="#1e293b" fill-opacity="0.65" stroke="#475569" stroke-width="1" />
    <text x="320" y="26" font-family="'DejaVu Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="15" font-weight="600" fill="#cbd5e1" text-anchor="middle">
      ${escapeXml(video.title.slice(0, 48))}${video.title.length > 48 ? '...' : ''}
    </text>
  </g>

  <!-- YouTube camera movement: gentle push/pull and pan across each scene -->
  <g transform="translate(${360 + cameraPanX} ${640 + cameraPanY}) scale(${cameraZoom}) translate(-360 -640)">
    <!-- Story Background Atmosphere & Scene Metaphor Graphics -->
    ${environmentSvg}

    <!-- Animated Character Rig (Kabir / Alex) in Midground -->
    <g transform="translate(225, 335)">
      ${characterSvg}
    </g>
  </g>

  <!-- Kinetic Lower-Third Subtitle Card (Hormozi Style) -->
  <g transform="translate(40, 680)">
    <!-- Subtitle Card Frame -->
    <rect width="640" height="340" rx="28" fill="#020617" fill-opacity="0.94" stroke="#334155" stroke-width="2.5" />

    <!-- Audio Waveform Graphic Bars (Animated in Realtime) -->
    <g transform="translate(260, 26)" opacity="0.85">
      ${barHeights
        .map(
          (h, i) =>
            `<rect x="${i * 14}" y="${25 - h / 2}" width="6" height="${Math.max(6, h)}" rx="3" fill="#facc15" />`
        )
        .join('\n      ')}
    </g>

    <!-- Spoken Narration Text -->
    ${narrationLines
      .slice(0, 3)
      .map(
        (line, idx) =>
          `<text x="320" y="${95 + idx * 40}" font-family="'DejaVu Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="28" font-weight="900" fill="#ffffff" text-anchor="middle">${escapeXml(line)}</text>`
      )
      .join('\n    ')}

    <!-- Glowing Buzzword Highlight Pill -->
    <g transform="translate(40, 235)">
      <rect width="560" height="66" rx="18" fill="url(#accentGrad)" filter="url(#glow)" opacity="0.25" />
      <rect width="560" height="66" rx="18" fill="#0f172a" stroke="#facc15" stroke-width="2.5" />
      <text x="280" y="42" font-family="'DejaVu Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="24" font-weight="900" fill="#facc15" text-anchor="middle" letter-spacing="1">
        ⚡ "${highlightWord}"
      </text>
    </g>
  </g>

  <!-- Bottom Timing & Video Duration Progress Bar -->
  <g transform="translate(40, 1055)">
    <rect width="640" height="12" rx="6" fill="#1e293b" />
    <rect width="${progressWidth}" height="12" rx="6" fill="url(#accentGrad)" />

    <text x="10" y="36" font-family="'DejaVu Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16" font-weight="700" fill="#94a3b8">
      0:${scene.startSec < 10 ? '0' : ''}${scene.startSec}
    </text>
    <text x="320" y="36" font-family="'DejaVu Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="700" fill="#facc15" text-anchor="middle">
      SCENE ${sceneNum} • ${scene.characterPose ? scene.characterPose.toUpperCase().replace('_', ' ') : 'STORYBOARD'}
    </text>
    <text x="630" y="36" font-family="'DejaVu Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16" font-weight="700" fill="#94a3b8" text-anchor="end">
      0:${totalDuration < 10 ? '0' : ''}${totalDuration}
    </text>
  </g>

  <!-- Watermark / App Branding Footer -->
  <g transform="translate(0, 1140)">
    <text x="360" y="40" font-family="'DejaVu Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="15" font-weight="800" fill="#64748b" letter-spacing="2" text-anchor="middle">
      VIDPULSE 9:16 STUDIO • ANIMATED CHARACTER ENGINE
    </text>
  </g>
</svg>`;
}

/**
 * Generates an MP4 video complete with Gemini AI Voiceover, Animated Characters, and Subtitles
 */
export async function generateMp4Video(
  video: VideoRenderPayload,
  options: RenderOptions
): Promise<{
  success: boolean;
  mp4Url: string;
  fileName: string;
  fileSizeMb: string;
  durationSec: number;
  voiceUsed: string;
  hasVoiceover: boolean;
}> {
  const isIndia = video.channelId === 'instagram-india';
  const voiceName = options.voicePreference || (isIndia ? 'Kore' : 'Zephyr');
  const durationSec = video.estimatedDurationSec || 38;
  const tempDir = fs.mkdtempSync(path.join('/tmp', 'vidpulse_render_'));
  const framesDir = path.join(tempDir, 'frames');
  if (!fs.existsSync(framesDir)) {
    fs.mkdirSync(framesDir, { recursive: true });
  }

  try {
    // 1. Synthesize AI Voiceover using gemini-3.8-flash-lite-tts
    const fullNarration = video.scenes.map((s) => s.narration).join('. ');
    const voiceoverWavPath = path.join(tempDir, 'voiceover.wav');
    let hasVoiceover = false;

    console.log(`[VideoRenderer] Requesting TTS voiceover (${voiceName}) for video: "${video.title}"`);
    let ttsTimeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const ttsRequest = options.aiInstance.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: fullNarration.slice(0, 1000),
                speechMetadata: {
                  style: isIndia
                    ? 'Energetic, engaging Indian podcast creator, speaking authentic Hinglish'
                    : 'Confident, fast-paced American social media business storyteller',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });
      // Keep the working Instagram flow unchanged. Prevent YouTube's TTS request
      // from waiting indefinitely; the existing fallback audio can then finish the MP4.
      const ttsResponse = isIndia
        ? await ttsRequest
        : await Promise.race([
            ttsRequest,
            new Promise<never>((_, reject) => {
              ttsTimeout = setTimeout(
                () => reject(new Error('YouTube voiceover timed out after 25 seconds. Using fallback audio.')),
                25000
              );
            }),
          ]);
      if (ttsTimeout) clearTimeout(ttsTimeout);

      const base64Audio =
        ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (base64Audio) {
        fs.writeFileSync(voiceoverWavPath, Buffer.from(base64Audio, 'base64'));
        hasVoiceover = true;
        console.log(`[VideoRenderer] AI voiceover generated successfully (${fs.statSync(voiceoverWavPath).size} bytes)`);
      }
    } catch (ttsErr: any) {
      if (ttsTimeout) clearTimeout(ttsTimeout);
      console.warn(`[VideoRenderer] Gemini TTS temporarily unavailable (${ttsErr.message}), synthesizing clean tone fallback...`);
    }

    // Fallback audio if TTS was rate-limited: generate smooth narration tone track
    if (!hasVoiceover) {
      execFileSync('ffmpeg', [
        '-y', '-f', 'lavfi', '-i', `sine=frequency=300:duration=${durationSec}`,
        '-filter:a', 'volume=0.05', voiceoverWavPath,
      ], { stdio: 'ignore' });
    }

    // 2. Generate Animated Frame Sequence (Character + Visuals + Subtitles)
    // 8 fps gives smooth lip-sync and bobbing while keeping render times under 4 seconds
    const fps = 8;
    const totalScenes = video.scenes.length || 1;
    let globalFrameIndex = 0;

    console.log(`[VideoRenderer] Generating animated character frames across ${totalScenes} scenes at ${fps} fps...`);
    const tStartFrames = Date.now();

    for (let i = 0; i < video.scenes.length; i++) {
      const scene = video.scenes[i];
      const sceneDuration = Math.max(2, scene.endSec - scene.startSec);
      const sceneFramesCount = Math.round(sceneDuration * fps);

      for (let f = 0; f < sceneFramesCount; f++) {
        const svgContent = generateSceneSvg(
          scene,
          totalScenes,
          video,
          durationSec,
          f,
          fps,
          globalFrameIndex
        );

        const frameFilename = `frame_${String(globalFrameIndex).padStart(6, '0')}.svg`;
        fs.writeFileSync(path.join(framesDir, frameFilename), svgContent, 'utf-8');
        globalFrameIndex++;
      }
    }

    console.log(
      `[VideoRenderer] Generated ${globalFrameIndex} SVG animation frames in ${Date.now() - tStartFrames} ms`
    );

    // 3. Optional Background Music (BGM)
    const bgmPath = path.join(tempDir, 'bgm.wav');
    const bgmVolume = options.bgmVolume ?? 0.2;
    const hasBgm = options.bgmStyle && options.bgmStyle !== 'none' && bgmVolume > 0;

    if (hasBgm) {
      const bgmFormula =
        options.bgmStyle === 'trap-hustle'
          ? '0.12*sin(2*PI*80*t)*exp(-6*mod(t,0.25)) + 0.08*sin(2*PI*160*t)*exp(-3*mod(t,0.5))'
          : options.bgmStyle === 'deep-tech'
          ? '0.14*sin(2*PI*125*t)*exp(-4*mod(t,0.5)) + 0.07*sin(2*PI*250*t)*exp(-2*mod(t,1.0))'
          : '0.15*sin(2*PI*110*t)*exp(-4*mod(t,0.5)) + 0.08*sin(2*PI*220*t)*exp(-2*mod(t,1.0))';

      try {
        execFileSync('ffmpeg', [
          '-y', '-f', 'lavfi', '-i', `aevalsrc='${bgmFormula}':s=44100:d=${durationSec}`,
          '-filter:a', `volume=${bgmVolume}`, bgmPath,
        ], { stdio: 'ignore' });
      } catch (bgmErr) {
        console.warn('[VideoRenderer] BGM synthesis skipped:', bgmErr);
      }
    }

    // 4. Output MP4 file path
    const safeTitle = (video.title || 'short_video')
      .slice(0, 30)
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `VidPulse_${safeTitle}_${Date.now()}_${randomBytes(4).toString('hex')}.mp4`;
    const outputPath = path.join(options.exportsDir, fileName);

    // 5. Mux Video + Audio with FFmpeg
    const framePattern = path.join(framesDir, 'frame_%06d.svg');
    const ffmpegArgs = ['-y', '-framerate', String(fps), '-i', framePattern, '-i', voiceoverWavPath];
    if (hasBgm && fs.existsSync(bgmPath)) {
      ffmpegArgs.push(
        '-i', bgmPath,
        '-filter_complex', '[1:a]volume=1.0[v];[2:a]volume=1.0[b];[v][b]amix=inputs=2:duration=first:dropout_transition=2[aout]',
        '-map', '0:v', '-map', '[aout]'
      );
    } else {
      ffmpegArgs.push('-map', '0:v', '-map', '1:a');
    }
    ffmpegArgs.push(
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', '24', '-preset', 'ultrafast',
      '-crf', '22', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', outputPath
    );

    console.log(`[VideoRenderer] Executing FFmpeg render into "${outputPath}"...`);
    // Run the expensive video encode asynchronously so it does not block the
    // Express event loop. YouTube Shorts can require several minutes on small
    // Render instances when FFmpeg rasterizes hundreds of SVG frames.
    await new Promise<void>((resolve, reject) => {
      const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
      let stderrTail = '';
      let settled = false;
      let renderTimer: ReturnType<typeof setTimeout>;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(renderTimer);
        if (error) reject(error);
        else resolve();
      };
      renderTimer = setTimeout(() => {
        ffmpeg.kill('SIGKILL');
        finish(new Error('FFmpeg video encoding exceeded the 8-minute render limit.'));
      }, 8 * 60 * 1000);

      ffmpeg.stderr?.on('data', (chunk: Buffer) => {
        stderrTail = (stderrTail + chunk.toString()).slice(-12000);
      });
      ffmpeg.once('error', (error) => finish(new Error(`Unable to start FFmpeg: ${error.message}`)));
      ffmpeg.once('close', (code, signal) => {
        if (code === 0) {
          finish();
        } else {
          finish(new Error(
            `FFmpeg exited with code ${code ?? 'unknown'} (signal ${signal ?? 'none'}).` +
            (stderrTail ? ` Details: ${stderrTail.slice(-4000)}` : '')
          ));
        }
      });
    });

    const stats = fs.statSync(outputPath);
    const fileSizeMb = (stats.size / (1024 * 1024)).toFixed(2) + ' MB';
    console.log(`[VideoRenderer] MP4 generated successfully! Size: ${fileSizeMb}`);

    return {
      success: true,
      mp4Url: `/exports/${fileName}`,
      fileName,
      fileSizeMb,
      durationSec,
      voiceUsed: voiceName,
      hasVoiceover,
    };
  } finally {
    // Clean up temporary frames and audio files
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) {
      // Ignore cleanup error
    }
  }
}

/**
 * Transcodes a WebM video buffer into an H.264 MP4 file
 */
export async function convertWebmToMp4(
  webmBuffer: Buffer,
  exportsDir: string,
  title?: string
): Promise<{
  mp4Url: string;
  fileName: string;
  fileSizeMb: string;
}> {
  const safeTitle = (title || 'canvas_recording').slice(0, 30).replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `VidPulse_Rec_${safeTitle}_${Date.now()}_${randomBytes(4).toString('hex')}.mp4`;
  const outputPath = path.join(exportsDir, fileName);
  const tempDir = fs.mkdtempSync(path.join('/tmp', 'vidpulse_webm_'));
  const tempWebm = path.join(tempDir, 'input.webm');

  try {
    fs.writeFileSync(tempWebm, webmBuffer, { flag: 'wx' });
    execFileSync('ffmpeg', [
      '-y', '-i', tempWebm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-preset', 'fast', '-crf', '22', '-c:a', 'aac', '-b:a', '192k', outputPath,
    ], { stdio: 'ignore' });

    const stats = fs.statSync(outputPath);
    return {
      mp4Url: `/exports/${fileName}`,
      fileName,
      fileSizeMb: (stats.size / (1024 * 1024)).toFixed(2) + ' MB',
    };
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) {
      // ignore
    }
  }
}
