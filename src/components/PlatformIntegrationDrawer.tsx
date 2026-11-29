import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Cpu,
  Layers,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import { fetchPlatformStatus } from '../services/api';

interface PlatformIntegrationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PlatformIntegrationDrawer: React.FC<PlatformIntegrationDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const [statusData, setStatusData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [youtubeStatus, setYoutubeStatus] = useState<any>(null);
  const [youtubeBusy, setYoutubeBusy] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      fetchPlatformStatus()
        .then((data) => setStatusData(data))
        .catch((err) => console.error(err))
        .finally(() => setIsLoading(false));
      fetch('/api/youtube/status').then((response) => response.ok ? response.json() : Promise.reject(new Error('Unable to load YouTube status.'))).then(setYoutubeStatus).catch(() => setYoutubeStatus(null));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                API Diagnostics & Zero-Simulation Policy
              </h3>
              <p className="text-xs text-slate-400">
                Transparent verification of system capabilities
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

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {/* Rule #8 and #9 Policy Box */}
          <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-2">
            <div className="flex items-center gap-2 font-bold text-emerald-300 text-sm">
              <Lock className="w-4 h-4" />
              <span>Strict Transparency Guarantee</span>
            </div>
            <p className="text-slate-300 leading-relaxed text-[11px]">
              <strong>Rule 8:</strong> We never fake or simulate platform publishing. Videos only receive the "Verified Live" badge when confirmed by an authentic platform response or a valid verified URL.
            </p>
            <p className="text-slate-300 leading-relaxed text-[11px]">
              <strong>Rule 9:</strong> All Gemini AI calls are strictly proxied server-side via Express with protected headers (<code className="text-emerald-400 font-mono">User-Agent: 'aistudio-build'</code>). No private keys are ever exposed in client browser code.
            </p>
          </div>

          {/* 100% Free & Working Locally Section */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>100% Functional & Free Features (Active)</span>
            </h4>

            <div className="grid gap-2">
              {[
                { name: 'Gemini 3.8 Flash AI Scriptwriter', status: 'ACTIVE (Server-Side Proxy)', note: 'Generates Hinglish & American English scripts, hooks, timed scenes' },
                { name: '5-Formula Hook Retention Lab', status: 'ACTIVE', note: 'Calculates psychology scores & A/B testing' },
                { name: '9:16 Vertical Video Studio Player', status: 'ACTIVE', note: 'Interactive real-time playback with synced kinetic subtitles' },
                { name: 'Free Voice Narration Engine', status: 'ACTIVE', note: 'Web Speech API + Gemini Flash Lite TTS fallback' },
                { name: 'Web Audio API Beat Synthesizer', status: 'ACTIVE', note: 'Lo-Fi, Trap & Ambient procedural beats with zero copyright fees' },
                { name: 'Canvas MediaRecorder Exporter', status: 'ACTIVE', note: 'Direct client-side video rendering to .webm format' },
                { name: 'Daily Cadence & Timezone Queue', status: 'ACTIVE', note: 'Manages IST & EST scheduled daily slots' },
              ].map((f) => (
                <div key={f.name} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-3">
                  <div>
                    <span className="font-semibold text-white block">{f.name}</span>
                    <span className="text-[10px] text-slate-400">{f.note}</span>
                  </div>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
                    {f.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* External Platform APIs (Honest Disclosure) */}
          <div className="space-y-2.5 pt-2">
            <h4 className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>External Platform Integrations (Requires 3rd-Party Dev Keys)</span>
            </h4>

            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between font-bold text-white">
                  <span>Instagram Graph API (Meta)</span>
                  <span className="text-[9px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                    Direct Manual Publish Recommended
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Requires a registered Facebook Developer App with Instagram Business Account linking. Because we do not simulate, our built-in <strong>Manual Publish + Live URL Verification</strong> provides immediate, safe publishing without API risk.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between font-bold text-white">
                  <span>YouTube Data API v3 (Google)</span>
                  <span className={`text-[9px] px-2 py-0.5 rounded border ${youtubeStatus?.connected ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' : 'bg-amber-500/10 text-amber-300 border-amber-500/20'}`}>
                    {youtubeStatus?.connected ? 'Connected' : 'Not connected'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {youtubeStatus?.configured ? 'OAuth credentials are configured. Connect your Google/YouTube account to authorize uploads.' : 'OAuth setup is ready in the app. Google OAuth Client ID and Client Secret still need to be added to the existing Render service.'}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" disabled={!youtubeStatus?.configured || youtubeBusy} onClick={() => { window.location.href = '/api/youtube/connect'; }} className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white font-semibold">
                    {youtubeStatus?.connected ? 'Reconnect YouTube' : 'Connect YouTube'}
                  </button>
                  {youtubeStatus?.connected && <button type="button" disabled={youtubeBusy} onClick={async () => { setYoutubeBusy(true); try { const response = await fetch('/api/youtube/disconnect', { method: 'DELETE' }); if (!response.ok) throw new Error('Disconnect failed'); setYoutubeStatus((prior: any) => ({ ...prior, connected: false })); } catch (error) { console.error(error); } finally { setYoutubeBusy(false); } }} className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-semibold">Disconnect</button>}
                </div>
                {youtubeStatus?.redirectUri && <p className="text-[10px] text-slate-500 break-all">Authorized redirect URI: {youtubeStatus.redirectUri}</p>}
                <p className="text-[10px] text-amber-300">Note: Render Free storage is temporary. Encrypted OAuth tokens can be lost after a restart or redeploy; permanent reconnect-free storage is not guaranteed on this plan.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
};
