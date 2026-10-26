import React from 'react';
import {
  Clock,
  Sparkles,
  DollarSign,
  TrendingUp,
  Target,
  Globe,
  Radio,
} from 'lucide-react';
import { ChannelId, VideoItem } from '../types/content';
import { CHANNELS } from '../constants/channels';

interface ChannelBannerProps {
  currentChannel: ChannelId;
  videos: VideoItem[];
  onOpenTopicPicker: () => void;
}

export const ChannelBanner: React.FC<ChannelBannerProps> = ({
  currentChannel,
  videos,
  onOpenTopicPicker,
}) => {
  const channel = CHANNELS[currentChannel];
  const channelVideos = videos.filter((v) => v.channelId === currentChannel);
  const scheduledCount = channelVideos.filter(
    (v) => v.publicationStatus === 'scheduled' || v.scheduledFor
  ).length;
  const publishedCount = channelVideos.filter(
    (v) => v.publicationStatus === 'published'
  ).length;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 p-5 md:p-6 mb-6">
      {/* Background ambient glow */}
      <div
        className={`absolute -right-20 -top-20 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none ${
          currentChannel === 'instagram-india'
            ? 'bg-gradient-to-br from-orange-500 via-pink-500 to-purple-600'
            : 'bg-gradient-to-br from-red-600 via-rose-500 to-amber-500'
        }`}
      />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-2xl">{channel.flag}</span>
            <h1 className="text-xl md:text-2xl font-black text-white tracking-tight">
              {channel.name}
            </h1>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${channel.badgeBg}`}
            >
              {channel.badge}
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700/60">
              30–45s Vertical
            </span>
          </div>

          <p className="text-sm text-slate-300 font-medium">
            {channel.subtitle}
          </p>

          <p className="text-xs text-slate-400 leading-relaxed">
            {channel.audienceBio}
          </p>

          {/* Guidelines Highlights */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50 text-slate-300">
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              <span>Language: </span>
              <strong className="text-white font-semibold">
                {channel.languageDesc}
              </strong>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50 text-slate-300">
              <span className="font-bold text-amber-400">{channel.currencySymbol}</span>
              <span>Currency: </span>
              <strong className="text-white font-semibold">
                {channel.currencyName}
              </strong>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50 text-slate-300">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Cadence: </span>
              <strong className="text-emerald-300 font-semibold">
                {channel.optimalTime}
              </strong>
            </div>
          </div>
        </div>

        {/* Quick Stats & Topic Bank Trigger */}
        <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 border-t lg:border-t-0 border-slate-800 pt-3 lg:pt-0">
          <div className="flex items-center gap-4 text-xs">
            <div className="text-left lg:text-right">
              <div className="text-slate-400">Total Scripts</div>
              <div className="text-lg font-bold text-white">
                {channelVideos.length}
              </div>
            </div>

            <div className="h-7 w-[1px] bg-slate-800" />

            <div className="text-left lg:text-right">
              <div className="text-slate-400">Scheduled</div>
              <div className="text-lg font-bold text-amber-400">
                {scheduledCount}
              </div>
            </div>

            <div className="h-7 w-[1px] bg-slate-800" />

            <div className="text-left lg:text-right">
              <div className="text-slate-400">Verified Live</div>
              <div className="text-lg font-bold text-emerald-400">
                {publishedCount}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenTopicPicker}
            className="flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-800/90 hover:bg-slate-700 active:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700/80 transition-all shadow-sm cursor-pointer touch-manipulation select-none active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Viral Topic Bank & Brainstorm</span>
          </button>
        </div>
      </div>
    </div>
  );
};
