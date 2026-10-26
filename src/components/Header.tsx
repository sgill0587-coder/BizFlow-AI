import React from 'react';
import {
  Sparkles,
  Smartphone,
  Calendar,
  Layers,
  Flame,
  ShieldCheck,
  Video,
  Globe2,
} from 'lucide-react';
import { ChannelId } from '../types/content';
import { CHANNELS } from '../constants/channels';

export type ActiveTab = 'generator' | 'hooklab' | 'preview' | 'schedule' | 'tracker';

interface HeaderProps {
  currentChannel: ChannelId;
  onSelectChannel: (channel: ChannelId) => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenIntegrations: () => void;
  onNewVideo: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentChannel,
  onSelectChannel,
  activeTab,
  onSelectTab,
  onOpenIntegrations,
  onNewVideo,
}) => {
  const channel = CHANNELS[currentChannel];

  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Brand & Title */}
        <div className="flex items-center justify-between w-full md:w-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-rose-500/20 ring-1 ring-white/20">
              <Video className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                  VidPulse
                </span>
                <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  9:16 Studio
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Daily Short Video Content Automation
              </p>
            </div>
          </div>

          {/* Mobile New Video CTA - Optimized for Touchscreens */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onNewVideo();
            }}
            className="md:hidden flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 active:from-indigo-600 active:to-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/30 transition-all touch-manipulation select-none active:scale-95 cursor-pointer ring-1 ring-white/20"
            aria-label="Create New Video Script"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Create</span>
          </button>
        </div>

        {/* Dual Channel Switcher */}
        <div className="flex items-center w-full md:w-auto justify-center bg-slate-900/90 p-1 rounded-xl border border-slate-800 shadow-inner">
          <button
            type="button"
            onClick={() => onSelectChannel('instagram-india')}
            className={`flex-1 md:flex-initial flex items-center justify-center gap-2 px-3.5 py-2 min-h-[42px] rounded-lg text-xs font-semibold transition-all touch-manipulation select-none active:scale-95 cursor-pointer ${
              currentChannel === 'instagram-india'
                ? 'bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 text-white shadow-md shadow-pink-500/25 ring-1 ring-white/20'
                : 'text-slate-400 hover:text-slate-200 active:bg-slate-800'
            }`}
          >
            <span className="text-base leading-none">🇮🇳</span>
            <span>Instagram India</span>
            <span className="text-[10px] opacity-75 hidden sm:inline">(₹ Hinglish)</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectChannel('youtube-usa')}
            className={`flex-1 md:flex-initial flex items-center justify-center gap-2 px-3.5 py-2 min-h-[42px] rounded-lg text-xs font-semibold transition-all touch-manipulation select-none active:scale-95 cursor-pointer ${
              currentChannel === 'youtube-usa'
                ? 'bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 text-white shadow-md shadow-red-500/25 ring-1 ring-white/20'
                : 'text-slate-400 hover:text-slate-200 active:bg-slate-800'
            }`}
          >
            <span className="text-base leading-none">🇺🇸</span>
            <span>YouTube Shorts USA</span>
            <span className="text-[10px] opacity-75 hidden sm:inline">($ US Eng)</span>
          </button>
        </div>

        {/* Navigation Tabs & Actions */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scrollbar-none overscroll-x-contain">
          <div className="flex items-center bg-slate-900/80 p-1 rounded-xl border border-slate-800 text-xs font-medium">
            <button
              type="button"
              onClick={() => onSelectTab('generator')}
              className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg transition-colors whitespace-nowrap touch-manipulation select-none active:scale-95 cursor-pointer ${
                activeTab === 'generator'
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 active:bg-slate-800/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Script AI</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('hooklab')}
              className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg transition-colors whitespace-nowrap touch-manipulation select-none active:scale-95 cursor-pointer ${
                activeTab === 'hooklab'
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 active:bg-slate-800/60'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>Hook Lab</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('preview')}
              className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg transition-colors whitespace-nowrap touch-manipulation select-none active:scale-95 cursor-pointer ${
                activeTab === 'preview'
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 active:bg-slate-800/60'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-pink-400" />
              <span>9:16 Studio</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('schedule')}
              className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg transition-colors whitespace-nowrap touch-manipulation select-none active:scale-95 cursor-pointer ${
                activeTab === 'schedule'
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 active:bg-slate-800/60'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              <span>Daily Queue</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('tracker')}
              className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg transition-colors whitespace-nowrap touch-manipulation select-none active:scale-95 cursor-pointer ${
                activeTab === 'tracker'
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 active:bg-slate-800/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-blue-400" />
              <span>Tracker</span>
            </button>
          </div>

          {/* Platform Status Check / Policy Disclosure */}
          <button
            type="button"
            onClick={onOpenIntegrations}
            title="Platform APIs & Zero-Simulation Verification Status"
            className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-emerald-400 active:bg-slate-800 text-xs font-medium transition-all whitespace-nowrap touch-manipulation select-none active:scale-95 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">API Status</span>
          </button>

          {/* Desktop New Video CTA */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onNewVideo();
            }}
            className="hidden md:flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 active:from-indigo-600 active:to-indigo-700 text-white text-xs font-semibold shadow-md shadow-indigo-500/20 transition-all cursor-pointer whitespace-nowrap touch-manipulation select-none active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>New Video</span>
          </button>
        </div>
      </div>
    </header>
  );
};
