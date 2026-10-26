import React, { useState } from 'react';
import {
  X,
  Sparkles,
  TrendingUp,
  Flame,
  Check,
  RefreshCw,
  Lightbulb,
  ArrowRight,
} from 'lucide-react';
import { ChannelId, DailyIdea } from '../types/content';
import { CHANNELS } from '../constants/channels';
import { generateDailyIdeasAI } from '../services/api';

interface TopicSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentChannel: ChannelId;
  onSelectTopic: (topic: string, category?: string) => void;
}

export const TopicSelectorModal: React.FC<TopicSelectorModalProps> = ({
  isOpen,
  onClose,
  currentChannel,
  onSelectTopic,
}) => {
  const channel = CHANNELS[currentChannel];
  const [aiIdeas, setAiIdeas] = useState<DailyIdea[]>([]);
  const [isGeneratingIdeas, setIsGeneratingIdeas] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const isSubmittingRef = React.useRef(false);

  const handleBrainstorm = async () => {
    if (isSubmittingRef.current || isGeneratingIdeas) return;
    isSubmittingRef.current = true;
    setIsGeneratingIdeas(true);
    setErrorMsg('');
    try {
      const generated = await generateDailyIdeasAI({
        channelId: currentChannel,
        niche: currentChannel === 'instagram-india' ? 'Indian Money & Startup Hacks' : 'US Business & Wealth Secrets',
        count: 5,
      });
      setAiIdeas(generated);
      setErrorMsg('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to brainstorm ideas. Please tap Retry.');
    } finally {
      setIsGeneratingIdeas(false);
      isSubmittingRef.current = false;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">{channel.flag}</span>
            <div>
              <h3 className="text-base font-bold text-white">
                Viral Topic Bank & Brainstorm
              </h3>
              <p className="text-xs text-slate-400">
                Tailored for {channel.name} ({channel.currencySymbol} • {channel.languageDesc})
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

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-6">
          {/* AI Brainstorm CTA Bar */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-950/60 to-purple-950/40 border border-indigo-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-indigo-200">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>AI Daily Concept Generator</span>
              </div>
              <p className="text-xs text-indigo-300/80">
                Generate 5 fresh, algorithm-optimized angles with Gemini Flash
              </p>
            </div>
            <button
              onClick={handleBrainstorm}
              disabled={isGeneratingIdeas}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/30 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isGeneratingIdeas ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Thinking...</span>
                </>
              ) : (
                <>
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Generate Fresh Ideas</span>
                </>
              )}
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2">
                <RefreshCw className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={handleBrainstorm}
                disabled={isGeneratingIdeas}
                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${isGeneratingIdeas ? 'animate-spin' : ''}`} />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* AI Generated Ideas Section */}
          {aiIdeas.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                <Flame className="w-3.5 h-3.5" />
                <span>AI Brainstormed Concepts</span>
              </div>
              <div className="grid gap-2.5">
                {aiIdeas.map((idea) => (
                  <div
                    key={idea.id || idea.title}
                    onClick={() => {
                      onSelectTopic(idea.title, idea.category);
                      onClose();
                    }}
                    className="p-3.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 hover:border-indigo-500/50 cursor-pointer transition-all group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                            {idea.category}
                          </span>
                          <span className="text-[10px] font-semibold text-amber-400">
                            {idea.estimatedViewsTier}
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold text-white group-hover:text-indigo-300 transition-colors">
                          {idea.title}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1">
                          Angle: {idea.angle}
                        </p>
                        <p className="text-[11px] text-slate-500 italic mt-0.5">
                          Hook: "{idea.hookSample}"
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all flex-shrink-0 mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Curated Popular Categories */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
              <span>Curated High-Retention Presets</span>
            </div>

            {channel.popularTopics.map((group) => (
              <div key={group.category} className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                  {group.category}
                </h4>
                <div className="grid gap-2">
                  {group.topics.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        onSelectTopic(t, group.category);
                        onClose();
                      }}
                      className="text-left p-3.5 min-h-[44px] rounded-xl bg-slate-950/60 hover:bg-slate-800/80 active:bg-slate-800 border border-slate-800/80 hover:border-slate-700 text-xs text-slate-200 hover:text-white transition-all flex items-center justify-between group cursor-pointer touch-manipulation select-none active:scale-98"
                    >
                      <span className="pr-2">{t}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer touch-manipulation select-none active:scale-95"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
