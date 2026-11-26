import React, { useState } from 'react';
import {
  Layers,
  Search,
  CheckCircle2,
  Clock,
  ExternalLink,
  Trash2,
  ShieldCheck,
  Smartphone,
  Edit3,
  Calendar,
  AlertCircle,
  Copy,
  Check,
  Filter,
  Film,
  Download,
  Loader2,
} from 'lucide-react';
import { VideoItem, ChannelId, PublicationStatus } from '../types/content';
import { CHANNELS } from '../constants/channels';
import { deleteVideo } from '../services/api';
import { downloadVideoFile } from '../utils/downloadHelper';

interface ContentTrackerProps {
  currentChannel: ChannelId;
  videos: VideoItem[];
  onSelectVideoToEdit: (video: VideoItem) => void;
  onSelectVideoToPlay: (video: VideoItem) => void;
  onOpenPublishModal: (video: VideoItem) => void;
  onVideoDeleted: (id: string) => void;
}

export const ContentTracker: React.FC<ContentTrackerProps> = ({
  currentChannel,
  videos,
  onSelectVideoToEdit,
  onSelectVideoToPlay,
  onOpenPublishModal,
  onVideoDeleted,
}) => {
  const [selectedChannelFilter, setSelectedChannelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownloadMp4 = async (v: VideoItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!v.mp4Url) return;
    try {
      setDownloadingId(v.id);
      setDownloadError(null);
      const filename = `${v.title.slice(0, 30).replace(/[^a-zA-Z0-9_-]/g, '_') || 'vidpulse-reel'}_9x16.mp4`;
      await downloadVideoFile(v.mp4Url, filename);
    } catch (err: any) {
      console.error('Download error in ContentTracker:', err);
      setDownloadError(err.message || 'Failed to download MP4. Please try again.');
      setTimeout(() => setDownloadError(null), 5000);
    } finally {
      setDownloadingId(null);
    }
  };

  const filteredVideos = videos.filter((v) => {
    // Channel filter
    if (selectedChannelFilter !== 'all' && v.channelId !== selectedChannelFilter) {
      return false;
    }
    // Status filter
    if (statusFilter !== 'all') {
      if (statusFilter === 'published' && v.publicationStatus !== 'published') return false;
      if (statusFilter === 'scheduled' && v.publicationStatus !== 'scheduled' && !v.scheduledFor) return false;
      if (statusFilter === 'ready' && v.publicationStatus !== 'ready_to_export' && v.publicationStatus !== 'scripted') return false;
    }
    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = v.title.toLowerCase().includes(q);
      const matchHook = v.hook.toLowerCase().includes(q);
      const matchTags = v.hashtags?.some((t) => t.toLowerCase().includes(q));
      if (!matchTitle && !matchHook && !matchTags) return false;
    }
    return true;
  });

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this video project?')) {
      const deleted = await deleteVideo(id);
      if (deleted) {
        onVideoDeleted(id);
      } else {
        window.alert('The video could not be deleted from the server. Please try again.');
      }
    }
  };

  const handleCopyMeta = (v: VideoItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const metaText = `${v.title}\n\n${v.description}\n\n${v.hashtags.join(' ')}`;
    navigator.clipboard.writeText(metaText);
    setCopiedId(v.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getStatusBadge = (v: VideoItem) => {
    if (v.mp4Url) {
      return (
        <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          <Film className="w-3.5 h-3.5 text-emerald-400" />
          <span>MP4 Ready ({v.mp4FileSize || 'HD'})</span>
        </span>
      );
    }
    if (v.publicationStatus === 'published' && v.liveUrl) {
      return (
        <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Verified Live</span>
        </span>
      );
    }
    if (v.scheduledFor) {
      return (
        <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>Scheduled ({v.scheduledFor})</span>
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
        <span>Script Ready</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Stats */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <span>Content Pipeline & Publication Tracker</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Track scripts, 9:16 video renders, daily schedule status, and verified platform publications.
          </p>
        </div>

        {/* Quick Stats Summary */}
        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-slate-400">Total: </span>
            <strong className="text-white font-bold">{videos.length}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-amber-400">Scheduled: </span>
            <strong className="text-white font-bold">
              {videos.filter((v) => v.scheduledFor).length}
            </strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-emerald-400">Verified Live: </span>
            <strong className="text-white font-bold">
              {videos.filter((v) => v.publicationStatus === 'published').length}
            </strong>
          </div>
        </div>
      </div>

      {downloadError && (
        <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center justify-between gap-2 animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{downloadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setDownloadError(null)}
            className="text-red-400 hover:text-red-200 text-xs font-bold px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
        {/* Channel Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All Channels' },
            { id: 'instagram-india', label: '🇮🇳 Instagram India' },
            { id: 'youtube-usa', label: '🇺🇸 YouTube USA' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedChannelFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                selectedChannelFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 bg-slate-950/50 border border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, hook, tag..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Strict Publication Policy Notice */}
      <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-start gap-2.5 text-xs text-slate-400">
        <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-200">Zero-Simulation Platform Policy: </strong>
          VidPulse never claims a video was published unless verified either via authentic Meta/YouTube API confirmation or a confirmed live URL check.
        </div>
      </div>

      {/* Videos List */}
      <div className="grid gap-3">
        {filteredVideos.length > 0 ? (
          filteredVideos.map((video) => {
            const ch = CHANNELS[video.channelId];
            return (
              <div
                key={video.id}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 group"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {ch.flag} {ch.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      ⏱️ {video.estimatedDurationSec}s
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      {ch.currencySymbol}
                    </span>
                    {getStatusBadge(video)}
                  </div>

                  <h3 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                    {video.title}
                  </h3>

                  <p className="text-xs text-slate-400 italic line-clamp-1">
                    "{video.hook}"
                  </p>

                  {/* Verified Live Link if exists */}
                  {video.liveUrl && (
                    <div className="pt-1 flex items-center gap-1.5 text-xs">
                      <span className="text-emerald-400 font-semibold">Live URL:</span>
                      <a
                        href={video.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-400 hover:text-indigo-300 underline font-mono text-[11px] flex items-center gap-1"
                      >
                        <span>{video.liveUrl}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-wrap md:flex-nowrap pt-2 md:pt-0 border-t md:border-t-0 border-slate-800">
                  {video.mp4Url && (
                    <button
                      type="button"
                      disabled={downloadingId === video.id}
                      onClick={(e) => handleDownloadMp4(video, e)}
                      className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 active:bg-emerald-600/60 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-colors cursor-pointer touch-manipulation select-none active:scale-95 disabled:opacity-60"
                      title="Download MP4 Video File directly to your device"
                    >
                      {downloadingId === video.id ? (
                        <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      <span>{downloadingId === video.id ? 'Downloading...' : 'MP4'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectVideoToPlay(video)}
                    className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-750 text-slate-200 text-xs font-semibold transition-colors cursor-pointer touch-manipulation select-none active:scale-95"
                    title="Play in 9:16 Studio"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-pink-400" />
                    <span>Preview</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectVideoToEdit(video)}
                    className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-750 text-slate-200 text-xs font-semibold transition-colors cursor-pointer touch-manipulation select-none active:scale-95"
                    title="Edit Script & Storyboard"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleCopyMeta(video, e)}
                    className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-750 text-slate-200 text-xs font-semibold transition-colors cursor-pointer touch-manipulation select-none active:scale-95"
                    title="Copy full title, caption & tags"
                  >
                    {copiedId === video.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                        <span>Meta</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenPublishModal(video)}
                    className="flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer whitespace-nowrap touch-manipulation select-none active:scale-95"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Publish / Verify</span>
                  </button>

                  <button
                    onClick={(e) => handleDelete(video.id, e)}
                    className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    title="Delete Video"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
            <Layers className="w-8 h-8 text-slate-500 mx-auto" />
            <h4 className="text-sm font-bold text-white">No Videos Found</h4>
            <p className="text-xs text-slate-400">
              Try adjusting your filter or search query.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
