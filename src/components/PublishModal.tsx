import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Copy,
  Check,
  Download,
  ArrowRight,
  Info,
  Smartphone,
  Globe,
  Radio,
} from 'lucide-react';
import { VideoItem, ChannelId } from '../types/content';
import { CHANNELS } from '../constants/channels';
import { verifyPublishUrl, saveVideo, uploadYoutubeVideo } from '../services/api';

interface PublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  video: VideoItem | null;
  onVideoUpdated: (video: VideoItem) => void;
  onLaunchPreview: () => void;
}

export const PublishModal: React.FC<PublishModalProps> = ({
  isOpen,
  onClose,
  video,
  onVideoUpdated,
  onLaunchPreview,
}) => {
  const [activeTab, setActiveTab] = useState<'verify-url' | 'api-integration'>('verify-url');
  const [liveUrlInput, setLiveUrlInput] = useState(video?.liveUrl || '');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{
    success: boolean;
    message: string;
    postId?: string;
  } | null>(null);
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [isYoutubeUploading, setIsYoutubeUploading] = useState(false);
  const [youtubeUploadResult, setYoutubeUploadResult] = useState<{ success: boolean; message: string; url?: string } | null>(null);

  if (!isOpen || !video) return null;

  const channel = CHANNELS[video.channelId];
  const isInstagram = video.channelId === 'instagram-india';

  const handleCopy = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const handleYoutubeUpload = async () => {
    if (!video.mp4Url || isInstagram || isYoutubeUploading) return;
    setIsYoutubeUploading(true);
    setYoutubeUploadResult(null);
    try {
      const result = await uploadYoutubeVideo({
        mp4Url: video.mp4Url,
        title: video.title,
        description: [video.description, video.hashtags.join(' ')].filter(Boolean).join('\n\n')
      });
      const updatedVideo: VideoItem = {
        ...video,
        liveUrl: result.url,
        platformPostId: result.videoId,
        updatedAt: new Date().toISOString()
      };
      onVideoUpdated(updatedVideo);
      setYoutubeUploadResult({
        success: true,
        message: 'YouTube accepted the video upload. It is Private; review it in YouTube Studio before making it public.',
        url: result.url
      });
      try {
        await saveVideo(updatedVideo);
      } catch (saveError) {
        console.warn('YouTube upload succeeded, but the VidPulse video record could not be updated:', saveError);
        setYoutubeUploadResult({
          success: true,
          message: 'YouTube accepted the video upload and it is Private. The VidPulse record could not be updated, so keep the YouTube link below.',
          url: result.url
        });
      }
    } catch (error: any) {
      setYoutubeUploadResult({
        success: false,
        message: error?.message || 'YouTube upload failed. Please retry.'
      });
    } finally {
      setIsYoutubeUploading(false);
    }
  };

  const handleVerify = async () => {
    if (!liveUrlInput.trim()) return;
    setIsVerifying(true);
    setVerificationResult(null);

    try {
      const res = await verifyPublishUrl({
        platform: isInstagram ? 'instagram' : 'youtube',
        liveUrl: liveUrlInput.trim(),
        videoId: video.id,
      });

      const updatedVideo: VideoItem = {
        ...video,
        liveUrl: res.liveUrl,
        platformPostId: res.postId,
        updatedAt: new Date().toISOString(),
      };

      await saveVideo(updatedVideo);
      onVideoUpdated(updatedVideo);

      setVerificationResult({
        success: true,
        message: res.message,
        postId: res.postId,
      });
    } catch (err: any) {
      setVerificationResult({
        success: false,
        message: err.message || 'Failed to verify URL. Please check the link format.',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Platform Publishing & Verification Checklist
              </h3>
              <p className="text-xs text-slate-400">
                {channel.name} • Strictly Zero Simulation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center border-b border-slate-800 bg-slate-950/30 px-5 pt-2">
          <button
            onClick={() => setActiveTab('verify-url')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'verify-url'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            1. Manual Publish & Live URL Verification (Recommended)
          </button>

          <button
            onClick={() => setActiveTab('api-integration')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'api-integration'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            2. Platform API Direct Integration
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {activeTab === 'verify-url' ? (
            <div className="space-y-5">
              {/* Step by step checklist */}
              <div className="space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Step 1: Download Media & Copy Metadata
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5 text-emerald-400" />
                      <span>9:16 Vertical Video</span>
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Render & export the video file from the 9:16 Studio preview player.
                    </p>
                    <button
                      onClick={() => {
                        onClose();
                        onLaunchPreview();
                      }}
                      className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Open 9:16 Studio to Export
                    </button>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Copy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Title, Caption & Tags</span>
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Copy the generated SEO title, platform caption & hashtags to clipboard.
                    </p>
                    <button
                      onClick={() =>
                        handleCopy(
                          `${video.title}\n\n${video.description}\n\n${video.hashtags.join(' ')}`,
                          'all'
                        )
                      }
                      className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {copiedSection === 'all' ? 'Copied to Clipboard!' : '1-Click Copy Package'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Step 2: Upload to official app */}
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Step 2: Upload to {channel.platform}</span>
                </span>
                <p className="text-xs text-slate-400">
                  Open the official {isInstagram ? 'Instagram app (Reels tab)' : 'YouTube Studio app (Shorts)'}, upload your video file, paste the copied caption package, and publish.
                </p>
              </div>

              {/* Step 3: Paste Live URL and Verify */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Step 3: Validate the Published Post Link</span>
                  </span>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Link format is checked only. VidPulse cannot confirm public availability, so this step will not change the video to Published.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <input
                    type="url"
                    value={liveUrlInput}
                    onChange={(e) => setLiveUrlInput(e.target.value)}
                    placeholder={
                      isInstagram
                        ? 'https://www.instagram.com/reel/C...'
                        : 'https://youtube.com/shorts/...'
                    }
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    onClick={handleVerify}
                    disabled={isVerifying || !liveUrlInput.trim()}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {isVerifying ? 'Verifying...' : 'Validate Link'}
                  </button>
                </div>

                {verificationResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                      verificationResult.success
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                        : 'bg-red-950/40 border-red-500/40 text-red-300'
                    }`}
                  >
                    {verificationResult.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold">{verificationResult.message}</p>
                      {verificationResult.postId && (
                        <p className="text-[11px] text-emerald-400/80 mt-0.5 font-mono">
                          Detected Platform Post ID: {verificationResult.postId}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Platform API Requirements & Status */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4" />
                  <span>External API Integration Status</span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  Per strict product requirements, <strong>VidPulse never simulates platform publishing</strong>. Direct server-to-server publishing requires authenticated API credentials:
                </p>

                <div className="space-y-3 pt-2">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-white">
                      <span>Meta Instagram Graph API</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">
                        OAuth Key Required
                      </span>
                    </div>
                    <ul className="text-[11px] text-slate-400 list-disc list-inside space-y-0.5">
                      <li>Facebook Developer App with Instagram Graph API product</li>
                      <li>Instagram Professional (Business or Creator) Account</li>
                      <li>
                        Permissions:{' '}
                        <code className="text-slate-300">instagram_content_publish</code>,{' '}
                        <code className="text-slate-300">pages_show_list</code>
                      </li>
                      <li>Public video URL container for server-to-server ingestion</li>
                    </ul>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-white">
                      <span>YouTube Data API v3</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">
                        OAuth Key Required
                      </span>
                    </div>
                    <ul className="text-[11px] text-slate-400 list-disc list-inside space-y-0.5">
                      <li>Google Cloud Project with YouTube Data API v3 enabled</li>
                      <li>
                        OAuth 2.0 Client credentials with scope:{' '}
                        <code className="text-slate-300">
                          https://www.googleapis.com/auth/youtube.upload
                        </code>
                      </li>
                      <li>Quota limit: 1,600 units per video upload (10,000 units free daily limit)</li>
                    </ul>
                  </div>
                </div>

                {!isInstagram && (
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2">
                    <div className="text-xs font-bold text-white">Direct YouTube upload</div>
                    <p className="text-[11px] text-slate-400">
                      Uploads the generated MP4 using your connected YouTube account. The first upload is Private so you can review it safely in YouTube Studio.
                    </p>
                    <button
                      type="button"
                      onClick={handleYoutubeUpload}
                      disabled={isYoutubeUploading || !video.mp4Url}
                      className="w-full py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold disabled:opacity-50"
                    >
                      {isYoutubeUploading ? 'Uploading to YouTube…' : video.mp4Url ? 'Upload MP4 to YouTube (Private)' : 'Generate MP4 first'}
                    </button>
                    {youtubeUploadResult && (
                      <div className={`text-xs rounded-lg p-2 ${youtubeUploadResult.success ? 'bg-emerald-950/40 text-emerald-300' : 'bg-red-950/40 text-red-300'}`}>
                        <p>{youtubeUploadResult.message}</p>
                        {youtubeUploadResult.url && (
                          <a href={youtubeUploadResult.url} target="_blank" rel="noreferrer" className="underline break-all">Open uploaded YouTube video</a>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-xs text-indigo-300">
                  💡 <strong>Recommendation:</strong> Use the <strong>Manual Publish & Live URL Verification</strong> flow on the left tab. It is 100% free, requires zero developer registration, and guarantees you maintain full algorithmic reach directly from your native mobile apps!
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Current Status:{' '}
            <strong className="text-white capitalize">
              {video.publicationStatus.replace(/_/g, ' ')}
            </strong>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
