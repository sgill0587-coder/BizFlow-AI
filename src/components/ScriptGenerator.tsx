import React, { useState } from 'react';
import {
  Sparkles,
  Flame,
  Smartphone,
  Calendar,
  Copy,
  Check,
  Save,
  Clock,
  Layers,
  Wand2,
  FileText,
  Tag,
  Share2,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Info,
} from 'lucide-react';
import { ChannelId, VideoItem, Scene } from '../types/content';
import { CHANNELS } from '../constants/channels';
import { generateContentAI, generateDailyIdeasAI, saveVideo } from '../services/api';

interface ScriptGeneratorProps {
  currentChannel: ChannelId;
  activeVideo: VideoItem | null;
  creationModeCount?: number;
  onUpdateActiveVideo: (video: VideoItem) => void;
  onOpenHookLab: () => void;
  onOpenPreview: () => void;
  onOpenSchedule: () => void;
  onOpenTopicPicker: () => void;
}

export const ScriptGenerator: React.FC<ScriptGeneratorProps> = ({
  currentChannel,
  activeVideo,
  creationModeCount,
  onUpdateActiveVideo,
  onOpenHookLab,
  onOpenPreview,
  onOpenSchedule,
  onOpenTopicPicker,
}) => {
  const channel = CHANNELS[currentChannel];

  const [topic, setTopic] = useState(activeVideo?.title || '');
  const [category, setCategory] = useState(activeVideo?.category || 'Money & Wealth Hacks');
  const [tone, setTone] = useState(activeVideo?.tone || 'High Energy & Viral');
  const [durationSec, setDurationSec] = useState(activeVideo?.estimatedDurationSec || 38);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAutoTopicGeneration, setIsAutoTopicGeneration] = useState(false);
  const [generationError, setGenerationError] = useState<{
    message: string;
    isTemporary: boolean;
    status?: number;
    originalMessage?: string;
  } | null>(null);
  const [showTechnicalError, setShowTechnicalError] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isNewCreationBanner, setIsNewCreationBanner] = useState(false);

  const topicTextareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const formContainerRef = React.useRef<HTMLDivElement | null>(null);
  const isSubmittingRef = React.useRef(false);

  // Sync inputs when activeVideo changes
  React.useEffect(() => {
    if (activeVideo) {
      setTopic(activeVideo.title || '');
      if (activeVideo.category) setCategory(activeVideo.category);
      if (activeVideo.tone) setTone(activeVideo.tone);
      if (activeVideo.estimatedDurationSec) setDurationSec(activeVideo.estimatedDurationSec);
    }
  }, [activeVideo?.id, activeVideo?.title, activeVideo?.category, activeVideo?.tone, activeVideo?.estimatedDurationSec]);

  // Handle external "Create" trigger (from Header or Mobile FAB)
  React.useEffect(() => {
    if (creationModeCount && creationModeCount > 0) {
      setTopic('');
      setGenerationError(null);
      setIsNewCreationBanner(true);
      // Smooth scroll to form on mobile devices
      setTimeout(() => {
        if (formContainerRef.current) {
          formContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        topicTextareaRef.current?.focus();
      }, 100);
      const timer = setTimeout(() => setIsNewCreationBanner(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [creationModeCount]);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleClearForm = () => {
    setTopic('');
    setGenerationError(null);
    topicTextareaRef.current?.focus();
  };

  const handleGenerate = async () => {
    // Prevent duplicate requests when tapped rapidly or repeatedly
    if (isSubmittingRef.current || isGenerating) {
      return;
    }

    const shouldAutoSelectTopic = !topic.trim();
    isSubmittingRef.current = true;
    setIsGenerating(true);
    setIsAutoTopicGeneration(shouldAutoSelectTopic);
    setGenerationError(null);

    // If the topic is blank, ask the existing Gemini idea endpoint for one channel-specific topic.
    // Then pass that topic into the existing script generator and save flow.
    try {
      let effectiveTopic = topic.trim();
      if (!effectiveTopic) {
        const ideas = await generateDailyIdeasAI({
          channelId: currentChannel,
          niche: category,
          count: 1,
        });
        effectiveTopic = ideas[0]?.title?.trim() || '';
        if (!effectiveTopic) {
          throw new Error('Gemini could not choose a topic. Please try again or select one from Topic Bank.');
        }
        setTopic(effectiveTopic);
      }

      const generated = await generateContentAI({
        channelId: currentChannel,
        topic: effectiveTopic,
        category,
        tone,
        targetDurationSec: durationSec,
      });

      const videoObject: VideoItem = {
        id: activeVideo?.id || `vid_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        channelId: currentChannel,
        title: generated.title || effectiveTopic,
        hook: generated.hook || '',
        category,
        tone,
        scenes: (generated.scenes as Scene[]) || [],
        description: generated.description || '',
        hashtags: generated.hashtags || [],
        keyTakeaway: generated.keyTakeaway || '',
        estimatedDurationSec: generated.estimatedDurationSec || durationSec,
        publicationStatus: 'scripted',
        createdAt: activeVideo?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Save to server
      const saved = await saveVideo(videoObject);
      onUpdateActiveVideo(saved);
      setGenerationError(null);
    } catch (err: any) {
      console.error('Generation error encountered:', err);
      // Capture detailed status and preserve user input values
      setGenerationError({
        message:
          err.message ||
          'The AI model is currently busy. Automatic retries were performed. Please tap Retry to try again.',
        isTemporary: err.isTemporary ?? true,
        status: err.status,
        originalMessage: err.originalMessage,
      });
    } finally {
      // Ensure loading indicators always stop correctly on both success and failure
      setIsGenerating(false);
      setIsAutoTopicGeneration(false);
      isSubmittingRef.current = false;
    }
  };

  const handleQuickSave = async () => {
    if (!activeVideo) return;
    setIsSaving(true);
    try {
      const saved = await saveVideo(activeVideo);
      onUpdateActiveVideo(saved);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  const updateSceneNarration = (index: number, newNarration: string) => {
    if (!activeVideo) return;
    const updatedScenes = [...activeVideo.scenes];
    updatedScenes[index] = {
      ...updatedScenes[index],
      narration: newNarration,
    };
    onUpdateActiveVideo({
      ...activeVideo,
      scenes: updatedScenes,
    });
  };

  const updateTitle = (newTitle: string) => {
    if (!activeVideo) return;
    onUpdateActiveVideo({
      ...activeVideo,
      title: newTitle,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Generator Controls & Inputs */}
      <div className="lg:col-span-5 space-y-5">
        <div
          ref={formContainerRef}
          id="video-creation-form"
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4 scroll-mt-24 transition-all"
        >
          {/* New Video Creation Mode Alert */}
          {isNewCreationBanner && (
            <div className="p-3 rounded-xl bg-gradient-to-r from-indigo-950/80 to-purple-950/80 border border-indigo-500/40 text-xs text-indigo-200 flex items-center justify-between animate-in fade-in duration-300">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300 animate-pulse flex-shrink-0" />
                <span className="font-semibold">Ready for your new video idea!</span>
              </div>
              <span className="text-[10px] text-indigo-300">Form Active</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                <Wand2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">AI Script Studio</h3>
                <p className="text-xs text-slate-400">
                  Powered by Gemini 3.8 Flash
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {topic && (
                <button
                  type="button"
                  onClick={handleClearForm}
                  className="text-[11px] text-slate-400 hover:text-white bg-slate-800 px-2 py-1 rounded-lg border border-slate-700/60 transition-colors touch-manipulation select-none active:scale-95 cursor-pointer"
                  title="Clear form to write new idea"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={onOpenTopicPicker}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold underline decoration-indigo-500/40 cursor-pointer touch-manipulation select-none active:scale-95 py-1 px-1.5"
              >
                Topic Bank
              </button>
            </div>
          </div>

          {/* Topic Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span>Video Topic / Story Angle</span>
              <span className="text-[10px] text-slate-500 font-normal">
                {currentChannel === 'instagram-india' ? '₹ Rupees & Hinglish' : '$ Dollars & American English'}
              </span>
            </label>
            <textarea
              ref={topicTextareaRef}
              id="video-topic-input"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={
                currentChannel === 'instagram-india'
                  ? 'e.g. Zerodha bootstrapped story without VC funding or ₹5,000 SIP vs FD...'
                  : 'e.g. Why Costco refuses to raise its $1.50 hot dog price or Roth IRA millionaires...'
              }
              rows={3}
              className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500/60 transition-all resize-none touch-manipulation"
            />
            <p className="text-[10px] text-indigo-300/90">
              Leave this blank and tap Generate — Gemini will choose a topic for {currentChannel === 'instagram-india' ? 'Instagram India' : 'YouTube Shorts USA'} and create the script automatically.
            </p>
          </div>

          {/* Category Preset Badges */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Category Niche</label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                'Money & Wealth Hacks',
                'Company Unit Economics',
                'Startup & Founder Stories',
                'Saving & Compounding',
              ].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-2.5 min-h-[42px] rounded-xl text-left font-medium transition-all cursor-pointer touch-manipulation select-none active:scale-95 ${
                    category === cat
                      ? 'bg-indigo-600/30 border border-indigo-500/50 text-indigo-200'
                      : 'bg-slate-950/50 border border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Tone Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Tone & Energy</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2.5 min-h-[42px] text-xs text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer touch-manipulation"
            >
              <option value="High Energy & Viral">High Energy & Viral (Punchy, Scroll-Stopping)</option>
              <option value="Storyteller / Case Study">Storyteller / Case Study (Intriguing, Narrative)</option>
              <option value="No-BS Contrarian">No-BS Contrarian (Harsh Truths, Direct)</option>
              <option value="Analytical & Number Focused">Analytical & Number Focused (Unit Economics)</option>
            </select>
          </div>

          {/* Duration Slider (30-45s) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-400" />
                Target Video Duration
              </span>
              <span className="font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
                {durationSec}s (9:16 Short)
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={45}
              step={1}
              value={durationSec}
              onChange={(e) => setDurationSec(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer h-6 touch-manipulation"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>30s (Ultra Snappy)</span>
              <span>37s (Optimal Retention)</span>
              <span>45s (Deep Story)</span>
            </div>
          </div>

          {generationError && (
            <div
              className={`p-4 rounded-xl text-xs space-y-3 transition-all animate-in fade-in duration-200 ${
                generationError.isTemporary
                  ? 'bg-gradient-to-b from-amber-950/60 to-slate-900 border border-amber-500/40 text-amber-200'
                  : 'bg-red-950/40 border border-red-500/30 text-red-300'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {generationError.isTemporary ? (
                  <RefreshCw className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 flex-1">
                  <div className="font-bold flex items-center justify-between">
                    <span>
                      {generationError.isTemporary
                        ? 'AI Service Temporarily Busy (High Demand)'
                        : 'Generation Request Notice'}
                    </span>
                    {generationError.status && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                        HTTP {generationError.status}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    {generationError.message}
                  </p>
                </div>
              </div>

              {/* Preserved Parameters Notice (Requirement 6) */}
              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-[11px] space-y-1 text-slate-300">
                <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-[10px] uppercase tracking-wider">
                  <Check className="w-3 h-3" />
                  <span>Your Inputs Are Preserved & Ready</span>
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  <span className="text-slate-200 font-medium">Topic:</span> "{topic || 'N/A'}"
                </div>
                <div className="flex items-center gap-3 text-[10px] text-slate-400 flex-wrap">
                  <span>
                    <strong className="text-slate-300">Category:</strong> {category}
                  </span>
                  <span>•</span>
                  <span>
                    <strong className="text-slate-300">Tone:</strong> {tone}
                  </span>
                  <span>•</span>
                  <span>
                    <strong className="text-slate-300">Target Duration:</strong> {durationSec}s
                  </span>
                </div>
              </div>

              {/* Technical Details Toggle */}
              {generationError.originalMessage && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowTechnicalError(!showTechnicalError)}
                    className="text-[10px] text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer touch-manipulation"
                  >
                    <span>{showTechnicalError ? 'Hide' : 'View'} diagnostic details</span>
                    {showTechnicalError ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                  {showTechnicalError && (
                    <div className="mt-1.5 p-2 rounded bg-slate-950 font-mono text-[10px] text-amber-300/90 break-all border border-slate-800">
                      {generationError.originalMessage}
                    </div>
                  )}
                </div>
              )}

              {/* Manual Retry Action Button (Requirement 5 & 9) */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleGenerate()}
                  disabled={isGenerating}
                  className="flex-1 py-2.5 min-h-[44px] px-3.5 rounded-xl font-bold text-xs bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-slate-950 flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 transition-all cursor-pointer touch-manipulation select-none active:scale-95 disabled:opacity-50"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                  <span>{isGenerating ? 'Retrying Generation...' : 'Retry Generation Now'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGenerationError(null)}
                  disabled={isGenerating}
                  className="py-2.5 min-h-[44px] px-3 rounded-xl font-medium text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-all cursor-pointer touch-manipulation active:scale-95"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className={`w-full py-3.5 min-h-[48px] rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer touch-manipulation select-none active:scale-98 ${
              currentChannel === 'instagram-india'
                ? 'bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 hover:from-orange-400 hover:to-purple-500 active:from-orange-600 active:to-purple-700 text-white shadow-pink-500/20'
                : 'bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 hover:from-red-500 hover:to-amber-400 active:from-red-700 active:to-amber-600 text-white shadow-red-500/20'
            } disabled:opacity-50`}
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{isAutoTopicGeneration ? 'Finding a viral topic & crafting script...' : 'Crafting Viral Script & Timed Scenes...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Generate {channel.platform} Script</span>
              </>
            )}
          </button>
        </div>

        {/* Channel Guidelines Card */}
        <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold text-slate-300">
            <span>{channel.flag}</span>
            <span>Channel Automation Rules Enforced</span>
          </div>
          <ul className="space-y-1 text-slate-400 text-[11px] list-disc list-inside">
            {currentChannel === 'instagram-india' ? (
              <>
                <li>Natural conversational Hinglish spoken scripts</li>
                <li>Indian Rupee examples (₹ Lakhs, Crores, SIPs)</li>
                <li>Indian startup stories: Tata, Zerodha, Zomato, Swiggy, UPI</li>
                <li>Vertical 9:16 layout calibrated for Instagram Reels</li>
              </>
            ) : (
              <>
                <li>Natural punchy American English narration</li>
                <li>US Dollar figures ($) & Wall Street wealth concepts</li>
                <li>US company breakdowns: Costco, Apple, Nvidia, Amazon, Nike</li>
                <li>Vertical 9:16 layout calibrated for YouTube Shorts</li>
              </>
            )}
          </ul>
        </div>
      </div>

      {/* Right Column: Generated Script & Storyboard */}
      <div className="lg:col-span-7 space-y-5">
        {activeVideo && activeVideo.scenes && activeVideo.scenes.length > 0 ? (
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
            {/* Title & Quick Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    {activeVideo.channelId === 'instagram-india' ? '🇮🇳 IG India' : '🇺🇸 YT USA'}
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-400">
                    ⏱️ {activeVideo.estimatedDurationSec}s Duration
                  </span>
                </div>
                <input
                  type="text"
                  value={activeVideo.title}
                  onChange={(e) => updateTitle(e.target.value)}
                  className="w-full bg-transparent font-bold text-base md:text-lg text-white border-b border-transparent hover:border-slate-700 focus:border-indigo-500 focus:outline-none transition-colors"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={onOpenHookLab}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold transition-all cursor-pointer"
                  title="Generate 5 Hook variations"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Hook Lab</span>
                </button>

                <button
                  onClick={onOpenPreview}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-500/10 hover:bg-pink-500/20 text-pink-300 border border-pink-500/30 text-xs font-semibold transition-all cursor-pointer"
                  title="Launch 9:16 Video Player Preview"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>

                <button
                  onClick={handleQuickSave}
                  disabled={isSaving}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-all cursor-pointer"
                >
                  {saveSuccess ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Opening Hook Banner */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-amber-950/40 via-orange-950/20 to-slate-900 border border-amber-500/40 relative">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                  <Flame className="w-3.5 h-3.5" />
                  <span>Opening Hook [0–5s]</span>
                </div>
                <button
                  onClick={onOpenHookLab}
                  className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold underline cursor-pointer"
                >
                  Test 5 Formulas
                </button>
              </div>
              <p className="text-sm font-semibold text-white leading-relaxed">
                "{activeVideo.hook}"
              </p>
            </div>

            {/* Storyboard Scenes List */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                    {currentChannel === 'instagram-india' ? '🇮🇳' : '🇺🇸'}
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>Timed Storyboard Scenes ({activeVideo.scenes?.length || 0})</span>
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Starring: <strong className="text-emerald-400">{currentChannel === 'instagram-india' ? 'Kabir' : 'Alex'}</strong> (Animated 9:16 Mascot)
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-slate-400 bg-slate-800/80 px-2 py-1 rounded">
                  Synchronized Voiceover & Subtitles
                </span>
              </div>

              <div className="space-y-2.5">
                {activeVideo.scenes?.map((scene, idx) => (
                  <div
                    key={scene.sceneNumber || idx}
                    className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/90 hover:border-slate-700 transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-[10px]">
                          {scene.sceneNumber}
                        </span>
                        <span className="font-semibold text-slate-300">
                          {scene.startSec}s – {scene.endSec}s
                        </span>
                        {scene.characterPose && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                            Pose: {scene.characterPose.replace('_', ' ').toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {scene.metricCallout && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                            {scene.metricCallout}
                          </span>
                        )}
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-400/20">
                          ⚡ {scene.captionHighlight}
                        </span>
                      </div>
                    </div>

                    {/* Spoken Script */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-semibold text-slate-400 uppercase">
                        Spoken Narration ({currentChannel === 'instagram-india' ? 'Hinglish' : 'English'})
                      </div>
                      <textarea
                        value={scene.narration}
                        onChange={(e) => updateSceneNarration(idx, e.target.value)}
                        rows={2}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-all resize-none"
                      />
                    </div>

                    {/* Visual Cue & Story Setting */}
                    <div className="flex items-start gap-1.5 text-[11px] text-slate-400 bg-slate-900/50 p-2 rounded-lg">
                      <span className="font-semibold text-indigo-400 flex-shrink-0">
                        Scene Visuals:
                      </span>
                      <span>{scene.visualDescription}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Description & Hashtags Drawer */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Platform Description & Copy Package</span>
                </span>
                <button
                  onClick={() => handleCopy(activeVideo.description, 'desc')}
                  className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
                >
                  {copiedKey === 'desc' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Caption</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed max-h-36 overflow-y-auto">
                {activeVideo.description}
              </div>

              {/* Hashtags */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-amber-400" />
                    <span>Viral Hashtags</span>
                  </span>
                  <button
                    onClick={() =>
                      handleCopy(activeVideo.hashtags.join(' '), 'tags')
                    }
                    className="flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
                  >
                    {copiedKey === 'tags' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied All</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Hashtags</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeVideo.hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700/60"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Floating Bar */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-400 text-center sm:text-left">
                Script is ready for 9:16 vertical video animation & daily schedule.
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onOpenSchedule}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Schedule Post</span>
                </button>

                <button
                  onClick={onOpenPreview}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Launch 9:16 Preview</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-96 rounded-2xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white">No Script Selected Yet</h4>
            <p className="text-xs text-slate-400 max-w-sm">
              Enter a topic on the left or select a viral preset from the topic bank to generate an authentic 9:16 video script.
            </p>
            <button
              onClick={onOpenTopicPicker}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all cursor-pointer"
            >
              Pick from Viral Topic Bank
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
