import React, { useState, useEffect } from 'react';
import { ChannelId, VideoItem, Scene } from './types/content';
import { CHANNELS } from './constants/channels';
import { fetchVideos, saveVideo, SAMPLE_VIDEOS } from './services/api';
import { Header, ActiveTab } from './components/Header';
import { ChannelBanner } from './components/ChannelBanner';
import { ScriptGenerator } from './components/ScriptGenerator';
import { HookLab } from './components/HookLab';
import { VideoPreviewPlayer } from './components/VideoPreviewPlayer';
import { ScheduleCalendar } from './components/ScheduleCalendar';
import { ContentTracker } from './components/ContentTracker';
import { TopicSelectorModal } from './components/TopicSelectorModal';
import { PublishModal } from './components/PublishModal';
import { PlatformIntegrationDrawer } from './components/PlatformIntegrationDrawer';
import { Sparkles } from 'lucide-react';

export default function App() {
  const [currentChannel, setCurrentChannel] = useState<ChannelId>('instagram-india');
  const [activeTab, setActiveTab] = useState<ActiveTab>('generator');
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  // Modals state
  const [isTopicPickerOpen, setIsTopicPickerOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [videoForPublish, setVideoForPublish] = useState<VideoItem | null>(null);
  const [isIntegrationsDrawerOpen, setIsIntegrationsDrawerOpen] = useState(false);

  // Load videos on mount
  useEffect(() => {
    fetchVideos().then((loaded) => {
      setVideos(loaded);
      // Set active video matching current channel
      const matching = loaded.find((v) => v.channelId === 'instagram-india');
      if (matching) {
        setActiveVideo(matching);
      } else if (loaded.length > 0) {
        setActiveVideo(loaded[0]);
      }
    });
  }, []);

  // When channel switches, automatically set active video to that channel's video
  const handleSelectChannel = (channelId: ChannelId) => {
    setCurrentChannel(channelId);
    const matching = videos.find((v) => v.channelId === channelId);
    if (matching) {
      setActiveVideo(matching);
    } else {
      // Find sample video for this channel
      const sample = SAMPLE_VIDEOS.find((v) => v.channelId === channelId);
      if (sample) {
        setActiveVideo(sample);
      }
    }
  };

  // Video Update Handler
  const handleUpdateActiveVideo = (updated: VideoItem) => {
    setActiveVideo(updated);
    setVideos((prev) => {
      const idx = prev.findIndex((v) => v.id === updated.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = updated;
        return copy;
      }
      return [updated, ...prev];
    });
  };

  const [creationModeCount, setCreationModeCount] = useState(0);

  // Create New Video - Connected to Creation Form with Touchscreen Support
  const handleNewVideo = () => {
    const isIndia = currentChannel === 'instagram-india';
    
    // Create a fresh new draft ready for user prompt
    const cleanDraft: VideoItem = {
      id: `vid_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      channelId: currentChannel,
      title: '',
      hook: '',
      category: 'Money & Wealth Hacks',
      tone: 'High Energy & Viral',
      scenes: [],
      description: isIndia
        ? 'Roz ke smart Indian personal finance hacks ke liye follow karein! 👇'
        : 'Subscribe for daily business breakdowns and dollar wealth mechanics! 👇',
      hashtags: isIndia
        ? ['#PersonalFinanceIndia', '#MoneyHacks', '#Hinglish', '#Zerodha', '#SIP']
        : ['#Shorts', '#MoneyTok', '#Costco', '#Business', '#Investing'],
      keyTakeaway: '',
      estimatedDurationSec: 38,
      publicationStatus: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setActiveVideo(cleanDraft);
    setActiveTab('generator');
    setCreationModeCount((prev) => prev + 1);

    // Smooth scroll and focus topic textarea for Android touchscreens
    setTimeout(() => {
      const formEl = document.getElementById('video-creation-form');
      if (formEl) {
        formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      const topicInput = document.getElementById('video-topic-input') as HTMLTextAreaElement | null;
      if (topicInput) {
        topicInput.focus();
      }
    }, 120);
  };

  const handleSelectVideoToPlay = (v: VideoItem) => {
    setActiveVideo(v);
    setCurrentChannel(v.channelId);
    setActiveTab('preview');
  };

  const handleSelectVideoToEdit = (v: VideoItem) => {
    setActiveVideo(v);
    setCurrentChannel(v.channelId);
    setActiveTab('generator');
  };

  const handleOpenPublishModal = (v: VideoItem) => {
    setVideoForPublish(v);
    setIsPublishModalOpen(true);
  };

  const handleVideoDeleted = (id: string) => {
    setVideos((prev) => prev.filter((v) => v.id !== id));
    if (activeVideo?.id === id) {
      const remaining = videos.filter((v) => v.id !== id);
      setActiveVideo(remaining.length > 0 ? remaining[0] : null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Header */}
      <Header
        currentChannel={currentChannel}
        onSelectChannel={handleSelectChannel}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenIntegrations={() => setIsIntegrationsDrawerOpen(true)}
        onNewVideo={handleNewVideo}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6">
        {/* Channel Banner with Guidelines */}
        <ChannelBanner
          currentChannel={currentChannel}
          videos={videos}
          onOpenTopicPicker={() => setIsTopicPickerOpen(true)}
        />

        {/* Tab 1: Script Generator */}
        {activeTab === 'generator' && (
          <ScriptGenerator
            currentChannel={currentChannel}
            activeVideo={activeVideo}
            creationModeCount={creationModeCount}
            onUpdateActiveVideo={handleUpdateActiveVideo}
            onOpenHookLab={() => setActiveTab('hooklab')}
            onOpenPreview={() => setActiveTab('preview')}
            onOpenSchedule={() => setActiveTab('schedule')}
            onOpenTopicPicker={() => setIsTopicPickerOpen(true)}
          />
        )}

        {/* Tab 2: Hook Lab */}
        {activeTab === 'hooklab' && (
          <HookLab
            currentChannel={currentChannel}
            activeVideo={activeVideo}
            onUpdateActiveVideo={handleUpdateActiveVideo}
            onOpenPreview={() => setActiveTab('preview')}
          />
        )}

        {/* Tab 3: 9:16 Video Preview Studio */}
        {activeTab === 'preview' && (
          <VideoPreviewPlayer
            currentChannel={currentChannel}
            video={activeVideo}
            onUpdateVideo={handleUpdateActiveVideo}
            onOpenSchedule={() => setActiveTab('schedule')}
            onOpenTracker={() => setActiveTab('tracker')}
          />
        )}

        {/* Tab 4: Daily Automation Calendar */}
        {activeTab === 'schedule' && (
          <ScheduleCalendar
            currentChannel={currentChannel}
            videos={videos}
            activeVideo={activeVideo}
            onUpdateActiveVideo={handleUpdateActiveVideo}
            onSelectVideoToPlay={handleSelectVideoToPlay}
            onOpenPublishModal={handleOpenPublishModal}
          />
        )}

        {/* Tab 5: Content Tracker & Library */}
        {activeTab === 'tracker' && (
          <ContentTracker
            currentChannel={currentChannel}
            videos={videos}
            onSelectVideoToEdit={handleSelectVideoToEdit}
            onSelectVideoToPlay={handleSelectVideoToPlay}
            onOpenPublishModal={handleOpenPublishModal}
            onVideoDeleted={handleVideoDeleted}
          />
        )}

        {/* Mobile Floating Action Button (FAB) for Instant Touchscreen Video Creation */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            handleNewVideo();
          }}
          className="md:hidden fixed bottom-6 right-5 z-40 flex items-center gap-2 px-5 py-3.5 min-h-[50px] rounded-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-rose-600 active:from-indigo-600 active:to-rose-700 text-white font-bold text-xs shadow-2xl shadow-indigo-600/50 ring-2 ring-white/30 touch-manipulation select-none active:scale-95 cursor-pointer"
          aria-label="Create New Video"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>Create Video</span>
        </button>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 px-4 lg:px-8 py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-400">VidPulse Studio</span>
            <span>•</span>
            <span>AI Short Video Automation for Instagram India 🇮🇳 & YouTube USA 🇺🇸</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsIntegrationsDrawerOpen(true)}
              className="text-slate-400 hover:text-emerald-400 underline decoration-slate-700 cursor-pointer"
            >
              Zero-Simulation Publishing Policy
            </button>
            <span>•</span>
            <span>Gemini 3.8 Flash Engine</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <TopicSelectorModal
        isOpen={isTopicPickerOpen}
        onClose={() => setIsTopicPickerOpen(false)}
        currentChannel={currentChannel}
        onSelectTopic={(selectedTopic, category) => {
          if (activeVideo) {
            handleUpdateActiveVideo({
              ...activeVideo,
              title: selectedTopic,
              category: category || activeVideo.category,
            });
          }
          setActiveTab('generator');
        }}
      />

      <PublishModal
        isOpen={isPublishModalOpen}
        onClose={() => {
          setIsPublishModalOpen(false);
          setVideoForPublish(null);
        }}
        video={videoForPublish}
        onVideoUpdated={handleUpdateActiveVideo}
        onLaunchPreview={() => {
          setIsPublishModalOpen(false);
          setActiveTab('preview');
        }}
      />

      <PlatformIntegrationDrawer
        isOpen={isIntegrationsDrawerOpen}
        onClose={() => setIsIntegrationsDrawerOpen(false)}
      />
    </div>
  );
}
