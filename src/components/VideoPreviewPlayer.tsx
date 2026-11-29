import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Music,
  Download,
  Share2,
  Smartphone,
  Eye,
  Sliders,
  Sparkles,
  Layers,
  Heart,
  MessageCircle,
  Repeat,
  Radio,
  Check,
  Disc3,
  ThumbsUp,
  ThumbsDown,
  Camera,
  Film,
  Video as VideoIcon,
  Loader2,
  CheckCircle2,
  FileVideo,
  PlayCircle,
  Volume1,
  Mic,
  AlertTriangle,
  RotateCw,
  ExternalLink,
} from 'lucide-react';
import { VideoItem, ChannelId, Scene } from '../types/content';
import { CHANNELS } from '../constants/channels';
import { audioEngine, BeatStyle, playBrowserTTS, stopBrowserTTS } from '../utils/audioSynthesizer';
import { generateMp4VideoAI, convertWebmToMp4AI, saveVideo } from '../services/api';
import { downloadVideoFile } from '../utils/downloadHelper';

interface VideoPreviewPlayerProps {
  currentChannel: ChannelId;
  video: VideoItem | null;
  onUpdateVideo?: (video: VideoItem) => void;
  onOpenSchedule: () => void;
  onOpenTracker: () => void;
}

export const VideoPreviewPlayer: React.FC<VideoPreviewPlayerProps> = ({
  currentChannel,
  video,
  onUpdateVideo,
  onOpenSchedule,
  onOpenTracker,
}) => {
  const channel = CHANNELS[currentChannel];

  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [showPhoneFrame, setShowPhoneFrame] = useState(true);
  const [showPlatformOverlay, setShowPlatformOverlay] = useState(true);

  // Audio settings
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [bgmStyle, setBgmStyle] = useState<BeatStyle>('lofi-groove');
  const [bgmVolume, setBgmVolume] = useState(0.25);
  const [voicePreference, setVoicePreference] = useState<'Kore' | 'Puck' | 'Zephyr' | 'Aoede' | 'Fenrir'>(
    currentChannel === 'instagram-india' ? 'Kore' : 'Zephyr'
  );

  // MP4 Generation Engine state
  const [isRenderingMp4, setIsRenderingMp4] = useState(false);
  const [mp4RenderProgress, setMp4RenderProgress] = useState(0);
  const [mp4RenderStage, setMp4RenderStage] = useState('');
  const [mp4RenderError, setMp4RenderError] = useState<string | null>(null);
  const [activePlayerTab, setActivePlayerTab] = useState<'canvas_preview' | 'mp4_player'>(
    video?.mp4Url ? 'mp4_player' : 'canvas_preview'
  );
  const [copiedMp4Link, setCopiedMp4Link] = useState(false);
  const [isDownloadingMp4, setIsDownloadingMp4] = useState(false);
  const [downloadErrorMessage, setDownloadErrorMessage] = useState<string | null>(null);
  const [youtubeConfigured, setYoutubeConfigured] = useState(false);
  const [youtubeConnected, setYoutubeConnected] = useState(false);
  const [youtubeUploadBusy, setYoutubeUploadBusy] = useState(false);
  const [youtubeNotice, setYoutubeNotice] = useState<string | null>(null);

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportedBlobUrl, setExportedBlobUrl] = useState<string | null>(null);

  // Canvas ref for video recording/rendering
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerRef = useRef<any>(null);
  const ttsUtteranceRef = useRef<any>(null);

  useEffect(() => {
    if (currentChannel !== 'youtube-usa') return;
    fetch('/api/youtube/status').then((response) => response.ok ? response.json() : Promise.reject(new Error('Could not check YouTube connection.'))).then((data) => {
      setYoutubeConfigured(Boolean(data.configured)); setYoutubeConnected(Boolean(data.connected));
    }).catch((error) => setYoutubeNotice(error.message || 'Could not check YouTube connection.'));
  }, [currentChannel]);

  // Switch voice preference when channel changes
  useEffect(() => {
    setVoicePreference(currentChannel === 'instagram-india' ? 'Kore' : 'Zephyr');
  }, [currentChannel]);

  // If active video has an MP4 ready, automatically set tab to mp4_player
  useEffect(() => {
    if (video?.mp4Url) {
      setActivePlayerTab('mp4_player');
    }
  }, [video?.id, video?.mp4Url]);

  const durationSec = video?.estimatedDurationSec || 38;

  // Find active scene
  const activeSceneIndex = video?.scenes?.findIndex(
    (s) => currentTimeSec >= s.startSec && currentTimeSec < s.endSec
  ) ?? -1;

  const currentScene: Scene | null =
    activeSceneIndex >= 0 && video?.scenes ? video.scenes[activeSceneIndex] : video?.scenes?.[0] || null;

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopBrowserTTS();
      audioEngine.stopBgm();
    };
  }, []);

  // Update BGM volume
  useEffect(() => {
    audioEngine.setBgmVolume(bgmVolume);
  }, [bgmVolume]);

  // Handle Play/Pause
  const togglePlay = () => {
    if (isPlaying) {
      pausePlayback();
    } else {
      startPlayback();
    }
  };

  const startPlayback = () => {
    setIsPlaying(true);
    // Start background beat
    audioEngine.startBgm(bgmStyle);

    // Speak initial scene narration if voice is enabled
    if (voiceEnabled && currentScene) {
      speakSceneNarration(currentScene.narration);
    }

    const intervalMs = 100 / playbackSpeed;
    timerRef.current = setInterval(() => {
      setCurrentTimeSec((prev) => {
        const next = prev + 0.1;
        if (next >= durationSec) {
          pausePlayback();
          return durationSec;
        }
        return next;
      });
    }, intervalMs);
  };

  const pausePlayback = () => {
    setIsPlaying(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopBrowserTTS();
    audioEngine.stopBgm();
  };

  const handleRestart = () => {
    pausePlayback();
    setCurrentTimeSec(0);
  };

  // Speak narration when scene changes while playing
  useEffect(() => {
    if (isPlaying && voiceEnabled && currentScene) {
      speakSceneNarration(currentScene.narration);
    }
  }, [activeSceneIndex, isPlaying, voiceEnabled]);

  const speakSceneNarration = (text: string) => {
    stopBrowserTTS();
    const lang = currentChannel === 'instagram-india' ? 'hi-IN' : 'en-US';
    ttsUtteranceRef.current = playBrowserTTS(text, lang);
  };

  // Change BGM style
  const handleBgmChange = (newStyle: BeatStyle) => {
    setBgmStyle(newStyle);
    if (isPlaying) {
      audioEngine.startBgm(newStyle);
    }
  };

  // 1. Full Server-Side MP4 Generation Engine (Gemini AI Voiceover + 9:16 Visuals + Subtitles + FFmpeg)
  const handleGenerateFullMp4 = async () => {
    if (!video || !video.scenes || video.scenes.length === 0) return;
    setIsRenderingMp4(true);
    setMp4RenderProgress(15);
    setMp4RenderStage('Synthesizing AI Voiceover with Gemini 3.8 Flash...');
    setMp4RenderError(null);

    // Milestones timer for smooth user feedback
    const progressTimer = setInterval(() => {
      setMp4RenderProgress((prev) => {
        if (prev < 40) {
          setMp4RenderStage('Synthesizing AI Voiceover with Gemini 3.8 Flash...');
          return prev + 5;
        }
        if (prev < 75) {
          setMp4RenderStage('Designing 9:16 Visual Scene Cards & Viral Subtitles...');
          return prev + 6;
        }
        if (prev < 92) {
          setMp4RenderStage('Muxing Video, Audio & Encoding H.264/AAC with FFmpeg...');
          return prev + 3;
        }
        return prev;
      });
    }, 450);

    try {
      const result = await generateMp4VideoAI({
        video,
        voicePreference,
        bgmStyle,
        bgmVolume,
      });

      clearInterval(progressTimer);
      setMp4RenderProgress(100);
      setMp4RenderStage('MP4 Video Ready!');

      const updatedVideo: VideoItem = {
        ...video,
        mp4Url: result.mp4Url,
        mp4GeneratedAt: new Date().toISOString(),
        mp4FileSize: result.fileSizeMb,
        publicationStatus: 'ready_to_export',
      };

      await saveVideo(updatedVideo);
      onUpdateVideo?.(updatedVideo);
      setActivePlayerTab('mp4_player');
    } catch (err: any) {
      clearInterval(progressTimer);
      console.error('MP4 generation failed:', err);
      setMp4RenderError(err.message || 'Failed to render MP4 video. Please try again.');
    } finally {
      setIsRenderingMp4(false);
    }
  };

  // Safe Blob-based MP4 download handler to prevent iframe navigation cookie errors
  const handleDownloadDirectMp4 = async () => {
    if (!video?.mp4Url) return;
    try {
      setIsDownloadingMp4(true);
      setDownloadErrorMessage(null);
      const rawTitle = video.title.slice(0, 30).replace(/[^a-zA-Z0-9_-]/g, '_') || 'vidpulse-reel';
      const filename = `${rawTitle}_9x16.mp4`;
      await downloadVideoFile(video.mp4Url, filename);
    } catch (err: any) {
      console.error('MP4 download failed:', err);
      setDownloadErrorMessage(err.message || 'Could not download MP4. Please try again.');
    } finally {
      setIsDownloadingMp4(false);
    }
  };

  const handleConnectYouTube = () => { window.location.href = '/api/youtube/connect'; };

  const handleUploadToYouTube = async () => {
    if (!video?.id) return;
    setYoutubeUploadBusy(true); setYoutubeNotice(null);
    try {
      const response = await fetch('/api/youtube/upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ videoId: video.id, privacyStatus: 'public' }) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'YouTube upload failed.');
      const updated: VideoItem = { ...video, platformPostId: data.videoId, liveUrl: data.liveUrl, publicationStatus: 'published', verifiedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      await saveVideo(updated); onUpdateVideo?.(updated); setYoutubeNotice('Published successfully: ' + data.liveUrl);
    } catch (error: any) { setYoutubeNotice(error.message || 'YouTube upload failed.'); }
    finally { setYoutubeUploadBusy(false); }
  };

  // 2. Interactive Canvas Video Recording with Direct MP4 Transcoding
  const handleExportWebM = async () => {
    if (!canvasRef.current || !video) return;
    setIsExporting(true);
    setExportProgress(10);
    pausePlayback();
    setCurrentTimeSec(0);

    const canvas = canvasRef.current;
    const stream = canvas.captureStream(30); // 30 FPS stream

    let mediaRecorder: MediaRecorder;
    try {
      mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9',
      });
    } catch (e) {
      mediaRecorder = new MediaRecorder(stream);
    }

    const chunks: Blob[] = [];
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      setExportProgress(92);

      // Transcode recorded buffer into true H.264 MP4 via server FFmpeg
      try {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
          try {
            const base64data = reader.result as string;
            const mp4Res = await convertWebmToMp4AI({
              videoBase64: base64data,
              title: video.title,
            });

            setExportedBlobUrl(mp4Res.mp4Url);
            setExportProgress(100);
            setIsExporting(false);

            const updatedVideo: VideoItem = {
              ...video,
              mp4Url: mp4Res.mp4Url,
              mp4GeneratedAt: new Date().toISOString(),
              mp4FileSize: mp4Res.fileSizeMb,
            };
            await saveVideo(updatedVideo);
            onUpdateVideo?.(updatedVideo);

            // Auto trigger safe MP4 blob download
            await downloadVideoFile(mp4Res.mp4Url, mp4Res.fileName);
          } catch (serverErr) {
            console.warn('Server MP4 transcoding failed, falling back to WebM download', serverErr);
            const url = URL.createObjectURL(blob);
            setExportedBlobUrl(url);
            setIsExporting(false);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${video.title.slice(0, 30).replace(/[^a-z0-9]/gi, '_')}_9x16.webm`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          }
        };
      } catch (err) {
        const url = URL.createObjectURL(blob);
        setExportedBlobUrl(url);
        setIsExporting(false);
      }
    };

    mediaRecorder.start();

    // Progressively scrub and draw every frame for the entire duration
    const totalFrames = Math.floor(durationSec * 10);
    let frame = 0;

    const renderLoop = setInterval(() => {
      frame++;
      const currentSec = (frame / totalFrames) * durationSec;
      setCurrentTimeSec(currentSec);
      setExportProgress(Math.floor((frame / totalFrames) * 90));

      if (frame >= totalFrames) {
        clearInterval(renderLoop);
        mediaRecorder.stop();
      }
    }, 80);
  };

  // Capture High-Res PNG Screenshot
  const handleCapturePNG = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `VidPulse_Slide_${Math.floor(currentTimeSec)}s.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Draw on Canvas whenever currentTime changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 9:16 Canvas resolution (360 x 640)
    const W = 360;
    const H = 640;

    // Clear background
    ctx.clearRect(0, 0, W, H);

    // 1. Scene Gradient Background
    const isIndia = currentChannel === 'instagram-india';
    const sceneNum = currentScene?.sceneNumber || 1;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    if (isIndia) {
      if (sceneNum % 3 === 1) {
        grad.addColorStop(0, '#1e1b4b');
        grad.addColorStop(0.5, '#4c0519');
        grad.addColorStop(1, '#0f172a');
      } else if (sceneNum % 3 === 2) {
        grad.addColorStop(0, '#042f2e');
        grad.addColorStop(0.5, '#134e4a');
        grad.addColorStop(1, '#020617');
      } else {
        grad.addColorStop(0, '#2e1065');
        grad.addColorStop(0.5, '#3b0764');
        grad.addColorStop(1, '#09090b');
      }
    } else {
      if (sceneNum % 3 === 1) {
        grad.addColorStop(0, '#450a0a');
        grad.addColorStop(0.5, '#1c1917');
        grad.addColorStop(1, '#0a0a0a');
      } else if (sceneNum % 3 === 2) {
        grad.addColorStop(0, '#172554');
        grad.addColorStop(0.5, '#1e1b4b');
        grad.addColorStop(1, '#020617');
      } else {
        grad.addColorStop(0, '#14532d');
        grad.addColorStop(0.5, '#064e3b');
        grad.addColorStop(1, '#052e16');
      }
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle modern grid pattern
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Top Channel Branding Badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    roundRect(ctx, 20, 50, W - 40, 36, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${channel.flag} ${channel.name.toUpperCase()}`, 32, 73);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`SCENE ${sceneNum}/${video?.scenes?.length || 5}`, W - 32, 73);

    // Center Graphic / Visual Icon Card
    // 2. City Skyline Atmosphere Silhouette
    ctx.fillStyle = isIndia ? 'rgba(56, 189, 248, 0.12)' : 'rgba(34, 197, 94, 0.12)';
    // Gateway arch or Empire State silhouette
    if (isIndia) {
      ctx.fillRect(20, 200, 25, 60);
      ctx.fillRect(55, 175, 20, 85);
      ctx.fillRect(80, 160, 30, 100);
      ctx.fillRect(220, 170, 25, 90);
      ctx.fillRect(250, 155, 30, 105);
      ctx.fillRect(290, 180, 45, 80);
      // Floating Rupee particle
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.font = '900 16px sans-serif';
      ctx.fillText('₹', 40, 150 + Math.sin(currentTimeSec * 3) * 4);
      ctx.fillText('₹', 310, 160 + Math.sin(currentTimeSec * 2.5) * 5);
    } else {
      ctx.fillRect(20, 185, 25, 75);
      ctx.fillRect(50, 150, 35, 110);
      ctx.fillRect(90, 170, 25, 90);
      ctx.fillRect(220, 155, 30, 105);
      ctx.fillRect(260, 140, 35, 120);
      ctx.fillRect(305, 175, 30, 85);
      // Floating Dollar particle
      ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
      ctx.font = '900 16px sans-serif';
      ctx.fillText('$', 40, 150 + Math.sin(currentTimeSec * 3) * 4);
      ctx.fillText('$', 310, 160 + Math.sin(currentTimeSec * 2.5) * 5);
    }

    // 3. Dynamic Storyboard Metric Card (Right side)
    const cardX = 185;
    const cardY = 110;
    const cardW = 150;
    const cardH = 145;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = isIndia ? 'rgba(245, 158, 11, 0.4)' : 'rgba(34, 197, 94, 0.4)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    // Scene Metric Callout / Icon
    const metricText = currentScene?.metricCallout || (isIndia ? '₹8,000 CR' : '$1.50 DEAL');
    ctx.fillStyle = isIndia ? '#facc15' : '#4ade80';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STORY METRIC', cardX + cardW / 2, cardY + 22);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(metricText, cardX + cardW / 2, cardY + 45);

    // Dynamic mini growth bars
    const b1H = 20 + Math.sin(currentTimeSec * 4) * 8;
    const b2H = 35 + Math.sin(currentTimeSec * 4.5 + 1) * 12;
    const b3H = 50 + Math.sin(currentTimeSec * 5 + 2) * 16;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cardX + 25, cardY + 125 - b1H, 18, b1H);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(cardX + 55, cardY + 125 - b2H, 18, b2H);
    ctx.fillStyle = isIndia ? '#f59e0b' : '#22c55e';
    ctx.fillRect(cardX + 85, cardY + 125 - b3H, 20, b3H);

    // Arrow indicator
    ctx.fillStyle = isIndia ? '#fbbf24' : '#4ade80';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('▲ SCALE', cardX + cardW / 2, cardY + 138);

    // 4. Render Animated Character (Kabir or Alex) on Left
    const charId = isIndia ? 'kabir-india' : 'alex-usa';
    const charPose = currentScene?.characterPose || 'explaining_insight';
    drawCanvasCharacter(ctx, charId, charPose, currentTimeSec, isPlaying, 95, 155);

    // Character Name Tag
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    roundRect(ctx, 45, 255, 100, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isIndia ? '#f59e0b' : '#38bdf8';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isIndia ? '🇮🇳 KABIR (AI)' : '🇺🇸 ALEX (AI)', 95, 268);

    // 5. Kinetic Karaoke Caption Box (lower third - Hormozi / MrBeast style)
    const captionBoxY = 290;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.8)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 15, captionBoxY, W - 30, 160, 16);
    ctx.fill();
    ctx.stroke();

    // Animated Audio Waveform Bars
    ctx.fillStyle = '#facc15';
    for (let bar = 0; bar < 9; bar++) {
      const bh = isPlaying ? 8 + Math.sin(currentTimeSec * 14 + bar) * 7 : 8;
      ctx.fillRect(W / 2 - 45 + bar * 10, captionBoxY + 18 - bh / 2, 4, bh);
    }

    // Spoken Narration text
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';

    const words = (currentScene?.narration || '').split(' ');
    const highlightWord = currentScene?.captionHighlight?.toLowerCase() || '';

    // Draw wrapped narration with keyword highlight
    wrapTextWithHighlight(
      ctx,
      words,
      highlightWord,
      W / 2,
      captionBoxY + 38,
      W - 60,
      24
    );

    // Active Highlight Callout Pill
    if (currentScene?.captionHighlight) {
      ctx.fillStyle = '#facc15';
      ctx.font = '900 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `⚡ "${currentScene.captionHighlight.toUpperCase()}"`,
        W / 2,
        captionBoxY + 122
      );
    }

    // Bottom Progress Bar
    const progY = H - 15;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(20, progY, W - 40, 4);

    const progWidth = ((currentTimeSec / durationSec) * (W - 40));
    ctx.fillStyle = isIndia ? '#ec4899' : '#ef4444';
    ctx.fillRect(20, progY, Math.min(W - 40, progWidth), 4);
  }, [currentTimeSec, currentScene, currentChannel, durationSec, isPlaying]);

  // Helper: Draw animated character on HTML5 Canvas
  function drawCanvasCharacter(
    ctx: CanvasRenderingContext2D,
    characterId: 'kabir-india' | 'alex-usa',
    pose: string,
    timeSec: number,
    isSpeaking: boolean,
    cx: number,
    cy: number
  ) {
    const isIndia = characterId === 'kabir-india';
    const breathY = Math.sin(timeSec * 3.5) * 3;
    const isBlinking = (timeSec % 3.2) < 0.2;
    const mouthViseme = isSpeaking ? Math.floor(timeSec * 8) % 4 : 0;

    ctx.save();
    ctx.translate(cx, cy + breathY);

    // Character Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 105, 38, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const clothingColor = isIndia ? '#1e1b4b' : '#0f172a';
    const skinColor = isIndia ? '#d49c6a' : '#f8ceb0';
    const skinShadow = isIndia ? '#b87c4b' : '#dfa989';
    const hairColor = isIndia ? '#1e1b2e' : '#2d1e18';

    // Torso Base
    ctx.fillStyle = isIndia ? '#f8fafc' : '#334155';
    ctx.beginPath();
    ctx.moveTo(-28, 50);
    ctx.lineTo(28, 50);
    ctx.lineTo(36, 105);
    ctx.lineTo(-36, 105);
    ctx.closePath();
    ctx.fill();

    // Nehru Vest / Blazer Jacket
    ctx.fillStyle = clothingColor;
    ctx.beginPath();
    ctx.moveTo(-28, 52);
    ctx.quadraticCurveTo(0, 48, 28, 52);
    ctx.lineTo(34, 105);
    ctx.lineTo(-34, 105);
    ctx.closePath();
    ctx.fill();

    if (isIndia) {
      // Nehru collar & gold trim
      ctx.fillStyle = clothingColor;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      roundRect(ctx, -14, 40, 28, 10, 3);
      ctx.fill();
      ctx.stroke();

      // Gold buttons
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, 60, 2, 0, Math.PI * 2);
      ctx.arc(0, 74, 2, 0, Math.PI * 2);
      ctx.arc(0, 88, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Blazer lapels
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-28, 52);
      ctx.lineTo(-8, 76);
      ctx.lineTo(-8, 105);
      ctx.moveTo(28, 52);
      ctx.lineTo(8, 76);
      ctx.lineTo(8, 105);
      ctx.stroke();
    }

    // Arms and Gestures based on Pose
    ctx.strokeStyle = clothingColor;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';

    if (pose === 'hook_shocked') {
      ctx.beginPath();
      ctx.moveTo(-30, 55);
      ctx.quadraticCurveTo(-48, 35, -42, 16);
      ctx.moveTo(30, 55);
      ctx.quadraticCurveTo(48, 35, 42, 16);
      ctx.stroke();

      ctx.fillStyle = skinColor;
      ctx.beginPath();
      ctx.arc(-42, 13, 6, 0, Math.PI * 2);
      ctx.arc(42, 13, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose === 'problem_concerned') {
      ctx.beginPath();
      ctx.moveTo(30, 56);
      ctx.quadraticCurveTo(46, 68, 42, 82);
      ctx.moveTo(-30, 56);
      ctx.quadraticCurveTo(-42, 40, -18, 22);
      ctx.stroke();

      ctx.fillStyle = skinColor;
      ctx.beginPath();
      ctx.arc(42, 83, 6, 0, Math.PI * 2);
      ctx.arc(-17, 20, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose === 'chart_pointing') {
      ctx.beginPath();
      ctx.moveTo(-30, 56);
      ctx.quadraticCurveTo(-42, 72, -35, 86);
      ctx.moveTo(30, 54);
      ctx.quadraticCurveTo(52, 48, 64, 42);
      ctx.stroke();

      ctx.fillStyle = skinColor;
      ctx.beginPath();
      ctx.arc(-35, 87, 6, 0, Math.PI * 2);
      ctx.arc(67, 40, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose === 'celebrating_growth') {
      ctx.beginPath();
      ctx.moveTo(-30, 55);
      ctx.quadraticCurveTo(-46, 40, -40, 26);
      ctx.moveTo(30, 55);
      ctx.quadraticCurveTo(44, 25, 40, 3);
      ctx.stroke();

      ctx.fillStyle = skinColor;
      ctx.beginPath();
      ctx.arc(-40, 23, 6, 0, Math.PI * 2);
      ctx.arc(40, 1, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose === 'cta_thumbsup') {
      ctx.beginPath();
      ctx.moveTo(-30, 56);
      ctx.quadraticCurveTo(-44, 48, -35, 34);
      ctx.moveTo(30, 56);
      ctx.quadraticCurveTo(44, 48, 35, 34);
      ctx.stroke();

      ctx.fillStyle = skinColor;
      ctx.beginPath();
      ctx.arc(-35, 32, 6, 0, Math.PI * 2);
      ctx.arc(35, 32, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Explaining & Floating coin
      ctx.beginPath();
      ctx.moveTo(-30, 56);
      ctx.quadraticCurveTo(-44, 54, -38, 40);
      ctx.moveTo(30, 56);
      ctx.quadraticCurveTo(44, 60, 48, 48);
      ctx.stroke();

      ctx.fillStyle = skinColor;
      ctx.beginPath();
      ctx.arc(-38, 38, 6, 0, Math.PI * 2);
      ctx.arc(49, 46, 6, 0, Math.PI * 2);
      ctx.fill();

      // Floating Coin above hand
      ctx.fillStyle = isIndia ? '#facc15' : '#22c55e';
      ctx.strokeStyle = isIndia ? '#d97706' : '#15803d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-38, 25 + Math.sin(timeSec * 4) * 3, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Neck
    ctx.fillStyle = skinShadow;
    ctx.fillRect(-8, 25, 16, 18);
    ctx.fillStyle = skinColor;
    ctx.fillRect(-7, 27, 14, 16);

    // Head
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 27, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.beginPath();
    ctx.arc(-23, 2, 6, 0, Math.PI * 2);
    ctx.arc(23, 2, 6, 0, Math.PI * 2);
    ctx.fill();

    // Cheek Blushes
    ctx.fillStyle = isIndia ? 'rgba(239, 68, 68, 0.15)' : 'rgba(244, 63, 94, 0.2)';
    ctx.beginPath();
    ctx.ellipse(-14, 8, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(14, 8, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows
    ctx.fillStyle = hairColor;
    ctx.fillRect(-17, -12, 10, 2.5);
    ctx.fillRect(7, -12, 10, 2.5);

    // Eyes with Blinking
    const eyeRy = isBlinking ? 1 : 7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-11, -3, 6, eyeRy, 0, 0, Math.PI * 2);
    ctx.ellipse(11, -3, 6, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!isBlinking) {
      ctx.fillStyle = isIndia ? '#3b2518' : '#1e3a8a';
      ctx.beginPath();
      ctx.ellipse(-11, -3, 3.8, 4.2, 0, 0, Math.PI * 2);
      ctx.ellipse(11, -3, 3.8, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(-11, -3, 2, 0, Math.PI * 2);
      ctx.arc(11, -3, 2, 0, Math.PI * 2);
      ctx.fill();

      // Specular shine
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-9.5, -4.5, 1.3, 0, Math.PI * 2);
      ctx.arc(12.5, -4.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nose
    ctx.strokeStyle = skinShadow;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.quadraticCurveTo(1, 4, -2, 5);
    ctx.stroke();

    // Mouth (Animated Speech Visemes)
    if (mouthViseme === 0 || !isSpeaking) {
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-8, 11);
      ctx.quadraticCurveTo(0, 16, 8, 11);
      ctx.stroke();
    } else if (mouthViseme === 1) {
      ctx.fillStyle = '#581c1c';
      ctx.beginPath();
      ctx.ellipse(0, 13, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mouthViseme === 2) {
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.ellipse(0, 14, 8, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.ellipse(0, 13.5, 5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hair Style
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-25, -14);
    ctx.quadraticCurveTo(0, -42, 25, -14);
    ctx.quadraticCurveTo(23, -2, 21, 5);
    ctx.quadraticCurveTo(14, -26, 0, -28);
    ctx.quadraticCurveTo(-14, -26, -21, 5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }


  // Helper: Canvas Rounded Rectangle
  function roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  // Helper: Wrap text in Canvas
  function wrapText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number
  ) {
    const words = text.split(' ');
    let line = '';
    let currentY = y;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, currentY);
        line = words[n] + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), x, currentY);
  }

  // Helper: Wrap text with Hormozi-style karaoke highlighted word
  function wrapTextWithHighlight(
    ctx: CanvasRenderingContext2D,
    words: string[],
    highlightSubstring: string,
    centerX: number,
    startY: number,
    maxWidth: number,
    lineHeight: number
  ) {
    let lines: string[][] = [];
    let currentLine: string[] = [];

    for (let i = 0; i < words.length; i++) {
      const testWords = [...currentLine, words[i]];
      const testString = testWords.join(' ');
      if (ctx.measureText(testString).width > maxWidth && currentLine.length > 0) {
        lines.push(currentLine);
        currentLine = [words[i]];
      } else {
        currentLine = testWords;
      }
    }
    if (currentLine.length > 0) lines.push(currentLine);

    // Limit to top 3 lines
    lines = lines.slice(0, 3);

    let y = startY;
    lines.forEach((lineWords) => {
      // Calculate total width to center properly
      const totalLineWidth = ctx.measureText(lineWords.join(' ')).width;
      let startX = centerX - totalLineWidth / 2;

      lineWords.forEach((word) => {
        const cleanWord = word.replace(/[^a-zA-Z0-9₹$]/g, '').toLowerCase();
        const isHighlight =
          highlightSubstring &&
          highlightSubstring.includes(cleanWord) &&
          cleanWord.length > 1;

        ctx.fillStyle = isHighlight ? '#facc15' : '#ffffff';
        ctx.font = isHighlight ? '900 16px sans-serif' : 'bold 15px sans-serif';

        ctx.textAlign = 'left';
        ctx.fillText(word, startX, y);

        const wordWidth = ctx.measureText(word + ' ').width;
        startX += wordWidth;
      });

      y += lineHeight;
    });
  }

  if (!video) {
    return (
      <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl">
        <Smartphone className="w-10 h-10 text-slate-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-white">No Video Selected</h3>
        <p className="text-xs text-slate-400 mt-1">
          Select or generate a script in the Script AI tab first to view its 9:16 interactive player preview.
        </p>
      </div>
    );
  }

  const isInstagram = currentChannel === 'instagram-india';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: 9:16 Video Player Mockup */}
      <div className="lg:col-span-6 flex flex-col items-center justify-center space-y-4">
        {/* Player View Mode Switcher */}
        <div className="flex items-center gap-2 p-1 bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-[380px]">
          <button
            type="button"
            onClick={() => setActivePlayerTab('canvas_preview')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation select-none active:scale-95 ${
              activePlayerTab === 'canvas_preview'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Interactive Canvas</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePlayerTab('mp4_player')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation select-none active:scale-95 relative ${
              activePlayerTab === 'mp4_player'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Actual MP4 Video</span>
            {video.mp4Url && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </button>
        </div>

        {/* Device Wrapper */}
        <div
          className={`relative transition-all duration-300 ${
            showPhoneFrame
              ? 'p-3 bg-slate-950 rounded-[44px] shadow-2xl ring-1 ring-slate-800 border-4 border-slate-800'
              : 'rounded-2xl overflow-hidden'
          }`}
          style={{ width: '380px', maxWidth: '100%' }}
        >
          {/* Dynamic Island / Notch */}
          {showPhoneFrame && (
            <div className="absolute top-5 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-full z-30 flex items-center justify-between px-3">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-900/40" />
            </div>
          )}

          {/* VIEW TAB A: Real MP4 Video Player */}
          {activePlayerTab === 'mp4_player' ? (
            <div className="relative aspect-[9/16] w-full rounded-[36px] overflow-hidden bg-black flex flex-col items-center justify-center shadow-inner">
              {video.mp4Url ? (
                <div className="relative w-full h-full">
                  <video
                    src={video.mp4Url}
                    controls
                    playsInline
                    loop
                    className="w-full h-full object-cover rounded-[36px]"
                  />
                  {/* Subtle Top Spec Badge */}
                  <div className="absolute top-8 left-4 right-4 flex items-center justify-between pointer-events-none z-10 text-[10px] text-white/90 font-mono">
                    <span className="px-2 py-0.5 rounded bg-black/60 backdrop-blur-sm border border-white/20">
                      720x1280 • H.264
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/80 text-white font-bold">
                      {video.mp4FileSize || 'MP4'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 text-indigo-400 flex items-center justify-center mx-auto shadow-lg">
                    <Film className="w-8 h-8 text-indigo-400" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white">No MP4 Rendered Yet</h4>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
                      Click <strong className="text-emerald-400">"Generate Actual MP4 Video"</strong> in the studio panel on the right to produce an H.264/AAC video file with Gemini AI voiceover and subtitles.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateFullMp4}
                    disabled={isRenderingMp4}
                    className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition-all cursor-pointer touch-manipulation select-none active:scale-95 disabled:opacity-50"
                  >
                    {isRenderingMp4 ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Rendering MP4...</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>Render MP4 Video Now</span>
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* VIEW TAB B: 9:16 Canvas Screen Container */
            <div className="relative aspect-[9/16] w-full rounded-[36px] overflow-hidden bg-black flex items-center justify-center shadow-inner">
              <canvas
                ref={canvasRef}
                width={360}
                height={640}
                className="w-full h-full object-cover"
              />

              {/* Platform UI Overlay (Instagram Reels / YouTube Shorts) */}
              {showPlatformOverlay && (
                <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-20">
                  {/* Top Status */}
                  <div className="flex items-center justify-between pt-6 text-[10px] text-white/80 font-semibold drop-shadow">
                    <span>9:41</span>
                    <div className="flex items-center gap-1.5">
                      <span>5G</span>
                      <span className="px-1 py-0.5 rounded border border-white/40 text-[8px]">
                        100%
                      </span>
                    </div>
                  </div>

                  {/* Right Action Rail */}
                  <div className="self-end flex flex-col items-center gap-4 pb-14 text-white text-xs drop-shadow-md">
                    {isInstagram ? (
                      <>
                        <div className="flex flex-col items-center gap-1">
                          <div className="p-2 rounded-full bg-black/40 backdrop-blur-sm">
                            <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
                          </div>
                          <span className="text-[10px] font-bold">18.4K</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                          <div className="p-2 rounded-full bg-black/40 backdrop-blur-sm">
                            <MessageCircle className="w-5 h-5" />
                          </div>
                          <span className="text-[10px] font-bold">428</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                          <div className="p-2 rounded-full bg-black/40 backdrop-blur-sm">
                            <Share2 className="w-5 h-5" />
                          </div>
                          <span className="text-[10px] font-bold">5.1K</span>
                        </div>
                        {/* Spinning audio disc */}
                        <div className={`p-1.5 rounded-full bg-black/60 border border-white/30 ${isPlaying ? 'animate-spin' : ''}`}>
                          <Disc3 className="w-4 h-4 text-pink-400" />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex flex-col items-center gap-1">
                          <div className="p-2 rounded-full bg-black/40 backdrop-blur-sm">
                            <ThumbsUp className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-[10px] font-bold">52K</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                          <div className="p-2 rounded-full bg-black/40 backdrop-blur-sm">
                            <ThumbsDown className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-[10px] font-bold">Dislike</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                          <div className="p-2 rounded-full bg-black/40 backdrop-blur-sm">
                            <MessageCircle className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-[10px] font-bold">1.2K</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                          <div className="p-2 rounded-full bg-black/40 backdrop-blur-sm">
                            <Repeat className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-[10px] font-bold">Remix</span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Bottom Profile & Caption Details */}
                  <div className="space-y-1.5 pb-3 max-w-[80%] drop-shadow-md text-white">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center font-bold text-xs ring-1 ring-white">
                        {isInstagram ? '🇮🇳' : '🇺🇸'}
                      </div>
                      <span className="text-xs font-bold">
                        {isInstagram ? '@vidpulse.india' : '@vidpulse.usa'}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                        {isInstagram ? 'Follow' : 'Subscribe'}
                      </span>
                    </div>

                    <p className="text-[11px] font-medium line-clamp-2 leading-snug">
                      {video.title}
                    </p>
                    <p className="text-[10px] text-white/70">
                      🎵 Original Sound • {channel.name} 9:16
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Player Controls Bar for Interactive Canvas */}
        {activePlayerTab === 'canvas_preview' && (
          <div className="w-full max-w-[380px] p-3.5 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
            {/* Progress Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>{currentTimeSec.toFixed(1)}s</span>
                <span className="text-amber-400 font-semibold">
                  Scene {currentScene?.sceneNumber || 1} / {video.scenes?.length || 5}
                </span>
                <span>{durationSec}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={durationSec}
                step={0.1}
                value={currentTimeSec}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCurrentTimeSec(val);
                  if (isPlaying) {
                    pausePlayback();
                  }
                }}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>

            {/* Buttons: Play, Restart, Speed */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="w-12 h-12 min-h-[48px] min-w-[48px] rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white flex items-center justify-center shadow-md shadow-indigo-600/30 transition-transform active:scale-95 cursor-pointer touch-manipulation select-none"
                  title={isPlaying ? 'Pause' : 'Play'}
                  aria-label={isPlaying ? 'Pause Video' : 'Play Video'}
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleRestart}
                  className="p-3 min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-750 text-slate-300 hover:text-white transition-colors cursor-pointer touch-manipulation select-none active:scale-95 flex items-center justify-center"
                  title="Restart from beginning"
                  aria-label="Restart Video"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Playback Speed */}
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px]">
                {[1.0, 1.25, 1.5].map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => setPlaybackSpeed(speed)}
                    className={`px-2.5 py-1.5 min-h-[38px] rounded-lg font-bold transition-colors cursor-pointer touch-manipulation select-none active:scale-95 ${
                      playbackSpeed === speed
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>

              {/* Snapshot PNG button */}
              <button
                type="button"
                onClick={handleCapturePNG}
                className="p-3 min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-750 text-slate-300 hover:text-amber-400 transition-colors cursor-pointer touch-manipulation select-none active:scale-95 flex items-center justify-center"
                title="Capture Frame Poster (PNG)"
                aria-label="Capture Poster Frame"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Quick MP4 Download Action if Rendered */}
        {video.mp4Url && activePlayerTab === 'mp4_player' && (
          <div className="w-full max-w-[380px] p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">MP4 Video Ready</div>
                <div className="text-[10px] text-slate-400">
                  {video.mp4FileSize || 'High Definition'} • H.264 Video
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={isDownloadingMp4}
              onClick={handleDownloadDirectMp4}
              className="py-2.5 px-4 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/30 transition-all cursor-pointer touch-manipulation select-none"
            >
              {isDownloadingMp4 ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isDownloadingMp4 ? 'Downloading...' : 'Download MP4'}</span>
            </button>
          </div>
        )}

        {downloadErrorMessage && (
          <div className="w-full max-w-[380px] p-3 rounded-xl bg-red-950/70 border border-red-500/40 text-xs text-red-200 flex items-center justify-between gap-2 animate-in fade-in">
            <span className="leading-snug">{downloadErrorMessage}</span>
            <button
              type="button"
              onClick={() => setDownloadErrorMessage(null)}
              className="text-red-400 hover:text-white font-bold text-[11px] px-1.5 py-0.5"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Right Column: AI MP4 Studio & Customization Engine */}
      <div className="lg:col-span-6 space-y-5">
        {/* Core MP4 Generator Card */}
        <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/40 rounded-2xl space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Film className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  AI MP4 Video Engine
                </h3>
                <p className="text-[11px] text-slate-400">
                  Voiceover + 9:16 Visuals + Subtitles + FFmpeg
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
              H.264 / AAC MP4
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Generates an actual standalone <strong className="text-white">MP4 video</strong> complete with synthesized Google Gemini AI voiceover, high-contrast viral subtitles, and 9:16 vertical motion cards ready for Instagram Reels and YouTube Shorts.
          </p>

          {/* AI Voice Persona Selection */}
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
            <label className="text-xs font-semibold text-slate-200 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-indigo-400" />
                <span>AI Voiceover Model (Gemini 3.8 Flash TTS)</span>
              </span>
              <span className="text-[10px] text-amber-400 font-mono">
                {currentChannel === 'instagram-india' ? '🇮🇳 Hinglish' : '🇺🇸 American English'}
              </span>
            </label>
            <select
              value={voicePreference}
              onChange={(e) => setVoicePreference(e.target.value as any)}
              className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2.5 min-h-[42px] text-xs text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer touch-manipulation"
            >
              <option value="Kore">Kore — Energetic, Bright Social Media Voice (Recommended for India Reels)</option>
              <option value="Zephyr">Zephyr — Fast-Paced, Confident Business Storyteller (Recommended for US Shorts)</option>
              <option value="Puck">Puck — Dynamic, Punchy Male Persona</option>
              <option value="Aoede">Aoede — Deep, Engaging Narrative Voice</option>
              <option value="Fenrir">Fenrir — Authoritative, Serious Executive Voice</option>
            </select>
          </div>

          {/* Background Music Style Selection */}
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-amber-400" />
                <span>Background Soundtrack (BGM)</span>
              </span>
              <span className="text-[10px] text-emerald-400 font-medium">Royalty-Free Muxing</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { id: 'lofi-groove', label: 'Lo-Fi Chill (90 BPM)' },
                { id: 'trap-hustle', label: 'Trap Hustle 808s' },
                { id: 'deep-tech', label: 'Deep Tech Pulse' },
                { id: 'none', label: 'No Music (Pure Voice)' },
              ].map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setBgmStyle(style.id as any)}
                  className={`p-2.5 rounded-xl text-left font-medium transition-all cursor-pointer touch-manipulation select-none active:scale-95 ${
                    bgmStyle === style.id
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {style.label}
                </button>
              ))}
            </div>

            {bgmStyle !== 'none' && (
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Music Balance</span>
                  <span>{Math.round(bgmVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.5}
                  step={0.05}
                  value={bgmVolume}
                  onChange={(e) => setBgmVolume(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer h-6 touch-manipulation"
                />
              </div>
            )}
          </div>

          {/* Render Progress or Status */}
          {isRenderingMp4 && (
            <div className="space-y-2.5 p-4 rounded-xl bg-slate-950 border border-indigo-500/50 animate-in fade-in">
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-200">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  <span>{mp4RenderStage}</span>
                </span>
                <span className="font-mono text-emerald-400 font-bold">{mp4RenderProgress}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-pink-500 to-emerald-400 transition-all duration-300"
                  style={{ width: `${mp4RenderProgress}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400">
                Encoding H.264 video + AAC audio using FFmpeg server pipeline...
              </p>
            </div>
          )}

          {/* Error notice if render failed */}
          {mp4RenderError && (
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">MP4 Generation Notice</div>
                <p className="text-[11px] leading-relaxed">{mp4RenderError}</p>
              </div>
            </div>
          )}

          {/* Main Generate Button */}
          <button
            type="button"
            onClick={handleGenerateFullMp4}
            disabled={isRenderingMp4}
            className="w-full py-3.5 min-h-[48px] rounded-xl font-bold text-xs bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 active:from-emerald-700 active:to-indigo-700 text-white shadow-xl shadow-emerald-600/20 transition-all cursor-pointer touch-manipulation select-none active:scale-98 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isRenderingMp4 ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating Actual MP4 Video...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Generate Actual MP4 Video (Voiceover + Visuals + Subtitles)</span>
              </>
            )}
          </button>

          {/* Generated MP4 File Download Banner */}
          {video.mp4Url && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/50 to-teal-950/30 border border-emerald-500/40 space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Actual MP4 Video Ready</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-500/30">
                  {video.mp4FileSize || 'H.264 MP4'}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isDownloadingMp4}
                  onClick={handleDownloadDirectMp4}
                  className="w-full sm:w-auto flex-1 py-2.5 min-h-[40px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 disabled:opacity-60 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer touch-manipulation select-none"
                >
                  {isDownloadingMp4 ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-950" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isDownloadingMp4 ? 'Downloading...' : 'Download MP4 File'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActivePlayerTab('mp4_player')}
                  className="w-full sm:w-auto py-2.5 min-h-[40px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation select-none"
                >
                  <PlayCircle className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Watch in Player</span>
                </button>
                {currentChannel === 'youtube-usa' && (
                  <button type="button" disabled={youtubeUploadBusy || !youtubeConnected || !youtubeConfigured} onClick={handleUploadToYouTube} className="w-full sm:w-auto py-2.5 min-h-[40px] px-3.5 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation select-none">
                    {youtubeUploadBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
                    <span>{youtubeUploadBusy ? 'Uploading…' : 'Publish Public on YouTube'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (video.mp4Url) {
                      navigator.clipboard.writeText(window.location.origin + video.mp4Url);
                      setCopiedMp4Link(true);
                      setTimeout(() => setCopiedMp4Link(false), 2000);
                    }
                  }}
                  className="w-full sm:w-auto py-2.5 min-h-[40px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center justify-center gap-1 transition-all cursor-pointer touch-manipulation"
                  title="Copy direct MP4 file link"
                >
                  {copiedMp4Link ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copiedMp4Link ? 'Copied' : 'Share'}</span>
                </button>
              </div>
            </div>
          )}
              {currentChannel === 'youtube-usa' && (
                <div className="space-y-2">
                  {!youtubeConnected && <button type="button" onClick={handleConnectYouTube} disabled={!youtubeConfigured} className="w-full py-2.5 rounded-lg bg-red-950/60 border border-red-500/30 text-red-200 text-xs font-semibold disabled:opacity-50">{youtubeConfigured ? 'Connect YouTube Account' : 'Add Google OAuth credentials in Render Secrets'}</button>}
                  {youtubeNotice && <p className="text-[11px] text-slate-300 break-all">{youtubeNotice}</p>}
                  {youtubeConnected && <p className="text-[10px] text-emerald-300">YouTube account connected. Upload uses Public visibility.</p>}
                </div>
              )}
        </div>

        {/* Secondary: Interactive Canvas Recording & PNG Poster */}
        <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
              <span>Alternative: Browser Canvas Capture</span>
            </span>
            <span className="text-[10px] text-slate-500">Live Recording</span>
          </div>

          <div className="flex items-center justify-between gap-3 text-xs">
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showPlatformOverlay}
                onChange={(e) => setShowPlatformOverlay(e.target.checked)}
                className="rounded accent-indigo-500"
              />
              <span>{channel.platform} UI Overlays</span>
            </label>

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showPhoneFrame}
                onChange={(e) => setShowPhoneFrame(e.target.checked)}
                className="rounded accent-indigo-500"
              />
              <span>Phone Bezel Mockup</span>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleExportWebM}
              disabled={isExporting}
              className="w-full sm:w-auto flex-1 py-2.5 min-h-[40px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer touch-manipulation select-none active:scale-95 disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                  <span>Recording Canvas ({exportProgress}%)...</span>
                </>
              ) : (
                <>
                  <VideoIcon className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Record Canvas to MP4</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCapturePNG}
              className="w-full sm:w-auto py-2.5 min-h-[40px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation select-none active:scale-95"
            >
              <Camera className="w-3.5 h-3.5 text-amber-400" />
              <span>Save Slide Poster (PNG)</span>
            </button>
          </div>
        </div>

        {/* Schedule & Queue Navigation */}
        <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            MP4 video generated? Add it to today's automation calendar for publishing.
          </div>
          <button
            type="button"
            onClick={onOpenSchedule}
            className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-semibold shadow transition-all cursor-pointer whitespace-nowrap touch-manipulation select-none active:scale-95"
          >
            <span>Add to Daily Queue</span>
          </button>
        </div>
      </div>
    </div>
  );
};
