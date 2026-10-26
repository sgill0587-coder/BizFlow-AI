export type ChannelId = 'instagram-india' | 'youtube-usa';

export type PublicationStatus =
  | 'draft'
  | 'scripted'
  | 'ready_to_export'
  | 'scheduled'
  | 'published'
  | 'failed';

export interface Scene {
  sceneNumber: number;
  startSec: number;
  endSec: number;
  visualDescription: string;
  narration: string;
  captionHighlight: string;
  characterPose?: 'hook_shocked' | 'problem_concerned' | 'explaining_insight' | 'chart_pointing' | 'celebrating_growth' | 'thinking_rule' | 'cta_thumbsup';
  characterEmotion?: string;
  metricCallout?: string;
  backgroundScene?: string;
}

export interface HookFormula {
  id: string;
  formulaName: string;
  formulaType: 'negative_threat' | 'curiosity_gap' | 'contrarian' | 'data_shock' | 'story_loop';
  hookText: string;
  retentionScore: number;
  whyItWorks: string;
}

export interface VideoItem {
  id: string;
  channelId: ChannelId;
  title: string;
  hook: string;
  category: string;
  tone?: string;
  characterName?: string;
  scenes: Scene[];
  description: string;
  hashtags: string[];
  keyTakeaway: string;
  estimatedDurationSec: number;
  publicationStatus: PublicationStatus;
  createdAt: string;
  updatedAt: string;
  scheduledFor?: string;
  scheduledTime?: string;
  verifiedAt?: string;
  liveUrl?: string;
  platformPostId?: string;
  selectedHookId?: string;
  generatedAudioUrl?: string;
  mp4Url?: string;
  mp4GeneratedAt?: string;
  mp4FileSize?: string;
  notes?: string;
  thumbnailGradient?: string;
}

export interface DailyIdea {
  id: string;
  title: string;
  category: string;
  angle: string;
  targetAudience: string;
  hookSample: string;
  estimatedViewsTier: string;
}

export interface ScheduleItem {
  id: string;
  videoId: string;
  channelId: ChannelId;
  videoTitle: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  timezone: string;
  status: 'pending' | 'ready_for_upload' | 'published';
  updatedAt?: string;
}

export interface ChannelPreset {
  id: ChannelId;
  name: string;
  subtitle: string;
  platform: 'Instagram Reels' | 'YouTube Shorts';
  country: string;
  flag: string;
  badge: string;
  languageDesc: string;
  languageCode: string;
  currencySymbol: string;
  currencyName: string;
  primaryGradient: string;
  accentColor: string;
  badgeBg: string;
  optimalTime: string;
  timezone: string;
  audienceBio: string;
  popularTopics: {
    category: string;
    topics: string[];
  }[];
}
