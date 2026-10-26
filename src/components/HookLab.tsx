import React, { useState } from 'react';
import {
  Flame,
  Volume2,
  VolumeX,
  Check,
  Sparkles,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { ChannelId, VideoItem, HookFormula } from '../types/content';
import { CHANNELS } from '../constants/channels';
import { generateHooksAI, saveVideo } from '../services/api';
import { playBrowserTTS, stopBrowserTTS } from '../utils/audioSynthesizer';

interface HookLabProps {
  currentChannel: ChannelId;
  activeVideo: VideoItem | null;
  onUpdateActiveVideo: (video: VideoItem) => void;
  onOpenPreview: () => void;
}

export const HookLab: React.FC<HookLabProps> = ({
  currentChannel,
  activeVideo,
  onUpdateActiveVideo,
  onOpenPreview,
}) => {
  const channel = CHANNELS[currentChannel];
  const [hooks, setHooks] = useState<HookFormula[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [speakingHookId, setSpeakingHookId] = useState<string | null>(null);
  const [appliedHookId, setAppliedHookId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Initial load of sample formulas if none generated yet
  React.useEffect(() => {
    if (activeVideo && hooks.length === 0) {
      if (currentChannel === 'instagram-india') {
        setHooks([
          {
            id: 'h1',
            formulaName: 'Negative / Threat Hook',
            formulaType: 'negative_threat',
            hookText: 'Agar aap har mahine savings account mein paisa rakh rahe ho, toh aap chupchap apna 6% paisa har saal jala rahe ho!',
            retentionScore: 96,
            whyItWorks: 'Triggers loss aversion immediately. Indian middle class fears losing hard-earned money.',
          },
          {
            id: 'h2',
            formulaName: 'Curiosity Gap Hook',
            formulaType: 'curiosity_gap',
            hookText: 'Ye 1 chota sa credit card rule banks aapse chupate hain jo aapke ₹50,000 bacha sakta hai.',
            retentionScore: 92,
            whyItWorks: 'Creates an open knowledge loop and promises a high rupee reward.',
          },
          {
            id: 'h3',
            formulaName: 'Contrarian / Hot Take',
            formulaType: 'contrarian',
            hookText: 'FD karwana sabse badi financial bewakoofi hai 2026 mein! Suniye kyu.',
            retentionScore: 94,
            whyItWorks: 'Directly challenges conventional Indian family advice, provoking immediate disagreement & attention.',
          },
          {
            id: 'h4',
            formulaName: 'Data / Number Shock',
            formulaType: 'data_shock',
            hookText: 'Sirf ₹3,000 monthly SIP ne is 24-year-old ko ₹48 Lakh ka portfolio bana ke diya.',
            retentionScore: 89,
            whyItWorks: 'Specific believable numbers anchor reality and trigger aspirational desire.',
          },
          {
            id: 'h5',
            formulaName: 'Story / Founder Loop',
            formulaType: 'story_loop',
            hookText: '2010 mein jab sabne Nithin Kamath ko bola ki stock broker mat bano, usne chupchap ₹8,000 Cr ki company khadi kar di.',
            retentionScore: 91,
            whyItWorks: 'Classic underdog narrative combined with a massive Indian startup valuation.',
          },
        ]);
      } else {
        setHooks([
          {
            id: 'h1-usa',
            formulaName: 'Negative / Threat Hook',
            formulaType: 'negative_threat',
            hookText: 'Stop putting your paycheck into a standard savings account unless you want inflation to rob you blind.',
            retentionScore: 97,
            whyItWorks: 'High urgency threat framing that targets the average American saver.',
          },
          {
            id: 'h2-usa',
            formulaName: 'Curiosity Gap Hook',
            formulaType: 'curiosity_gap',
            hookText: 'The secret reason Costco loses millions on its $1.50 hot dog will change how you view retail forever.',
            retentionScore: 95,
            whyItWorks: 'Leverages iconic American brand familiarity with an unexpected counter-intuitive fact.',
          },
          {
            id: 'h3-usa',
            formulaName: 'Contrarian / Hot Take',
            formulaType: 'contrarian',
            hookText: 'Buying a house in your 20s might actually be the worst financial trap you ever sign.',
            retentionScore: 93,
            whyItWorks: 'Attacks the American Dream dogma, forcing passionate viewers to stay and defend or learn.',
          },
          {
            id: 'h4-usa',
            formulaName: 'Data / Number Shock',
            formulaType: 'data_shock',
            hookText: 'How this 22-year-old turned a $2,000 Roth IRA contribution into $1.4 Million tax-free dollars.',
            retentionScore: 92,
            whyItWorks: 'Huge contrast between tiny seed capital ($2k) and massive outcome ($1.4M) with the magic words "tax-free".',
          },
          {
            id: 'h5-usa',
            formulaName: 'Story / Founder Loop',
            formulaType: 'story_loop',
            hookText: 'In 1993, Jensen Huang almost watched Nvidia go bankrupt. Here is the $3 Trillion gamble that saved it.',
            retentionScore: 94,
            whyItWorks: 'Near-death corporate drama combined with current market dominance.',
          },
        ]);
      }
    }
  }, [currentChannel, activeVideo]);

  const isSubmittingRef = React.useRef(false);

  const handleGenerateHooks = async () => {
    if (isSubmittingRef.current || isGenerating) return;
    if (!activeVideo) {
      setErrorMessage('Please create or select a script first.');
      return;
    }
    isSubmittingRef.current = true;
    setIsGenerating(true);
    setErrorMessage('');

    try {
      const generated = await generateHooksAI({
        channelId: currentChannel,
        topic: activeVideo.title,
        contextScript: activeVideo.hook + ' ' + activeVideo.scenes?.map((s) => s.narration).join(' '),
      });
      setHooks(generated);
      setErrorMessage('');
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Failed to generate hook formulas. Please tap Retry.');
    } finally {
      setIsGenerating(false);
      isSubmittingRef.current = false;
    }
  };

  const handlePlayTTS = (hook: HookFormula) => {
    if (speakingHookId === hook.id) {
      stopBrowserTTS();
      setSpeakingHookId(null);
      return;
    }
    stopBrowserTTS();
    setSpeakingHookId(hook.id);

    const langCode = currentChannel === 'instagram-india' ? 'hi-IN' : 'en-US';
    playBrowserTTS(hook.hookText, langCode, () => {
      setSpeakingHookId(null);
    });
  };

  const handleApplyHook = async (hook: HookFormula) => {
    if (!activeVideo) return;

    // Update hook and first scene narration
    const updatedScenes = [...activeVideo.scenes];
    if (updatedScenes.length > 0) {
      updatedScenes[0] = {
        ...updatedScenes[0],
        narration: hook.hookText,
        captionHighlight: hook.formulaName.split(' ')[0] || 'Hook',
      };
    }

    const updatedVideo: VideoItem = {
      ...activeVideo,
      hook: hook.hookText,
      selectedHookId: hook.id,
      scenes: updatedScenes,
      updatedAt: new Date().toISOString(),
    };

    setAppliedHookId(hook.id);
    const saved = await saveVideo(updatedVideo);
    onUpdateActiveVideo(saved);
    setTimeout(() => setAppliedHookId(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-950/40 via-orange-950/30 to-slate-900 border border-amber-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Hook Lab • 5 Proven Retention Formulas
            </h2>
          </div>
          <p className="text-xs text-amber-200/80 max-w-xl">
            The first 3 to 5 seconds dictate 80% of your video's algorithm reach.
            Test 5 distinct psychological hooks to maximize swipe-through retention.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleGenerateHooks}
            disabled={isGenerating || !activeVideo}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Analyzing Psychology...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Regenerate 5 Formulas</span>
              </>
            )}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <RefreshCw className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={handleGenerateHooks}
            disabled={isGenerating}
            className="px-3.5 py-1.5 min-h-[36px] rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Active Hook Comparison Card */}
      {activeVideo && (
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
              Current Active Video Hook
            </span>
            <p className="text-sm font-semibold text-white">
              "{activeVideo.hook}"
            </p>
            <span className="text-xs text-indigo-400 font-medium">
              Target Duration: {activeVideo.estimatedDurationSec}s • {channel.platform}
            </span>
          </div>

          <button
            onClick={onOpenPreview}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all cursor-pointer flex-shrink-0"
          >
            <span>Preview in 9:16 Studio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 5 Formula Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hooks.map((hook, index) => {
          const isApplied = activeVideo?.hook === hook.hookText || appliedHookId === hook.id;
          const isSpeaking = speakingHookId === hook.id;

          return (
            <div
              key={hook.id || index}
              className={`rounded-2xl border p-5 flex flex-col justify-between transition-all space-y-4 ${
                isApplied
                  ? 'bg-amber-950/20 border-amber-500/60 shadow-lg shadow-amber-500/10'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="space-y-3">
                {/* Header with Formula Badge & Score */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                    <Flame className="w-3 h-3 text-amber-400" />
                    <span>{hook.formulaName}</span>
                  </span>

                  <div className="flex items-center gap-1 text-xs font-black text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                    <TrendingUp className="w-3 h-3" />
                    <span>{hook.retentionScore}% Score</span>
                  </div>
                </div>

                {/* Hook Text */}
                <p className="text-sm font-bold text-white leading-relaxed">
                  "{hook.hookText}"
                </p>

                {/* Psychological Rationale */}
                <div className="text-xs text-slate-400 bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
                  <span className="text-amber-400 font-semibold block mb-0.5">
                    Why it works:
                  </span>
                  {hook.whyItWorks}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => handlePlayTTS(hook)}
                  className={`flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer touch-manipulation select-none active:scale-95 ${
                    isSpeaking
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:text-white active:bg-slate-700'
                  }`}
                  title="Speak hook using free speech synthesis"
                  aria-label="Listen to hook audio"
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleApplyHook(hook)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold transition-all cursor-pointer touch-manipulation select-none active:scale-95 ${
                    isApplied
                      ? 'bg-emerald-600 text-white cursor-default'
                      : 'bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white shadow-sm'
                  }`}
                  aria-label="Apply hook to script"
                >
                  {isApplied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Active Hook</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Apply to Script</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
