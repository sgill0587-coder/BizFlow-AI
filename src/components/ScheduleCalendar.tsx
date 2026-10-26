import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Trash2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  Video,
} from 'lucide-react';
import { VideoItem, ChannelId } from '../types/content';
import { CHANNELS } from '../constants/channels';
import { saveVideo } from '../services/api';

interface ScheduleCalendarProps {
  currentChannel: ChannelId;
  videos: VideoItem[];
  activeVideo: VideoItem | null;
  onUpdateActiveVideo: (video: VideoItem) => void;
  onSelectVideoToPlay: (video: VideoItem) => void;
  onOpenPublishModal: (video: VideoItem) => void;
}

export const ScheduleCalendar: React.FC<ScheduleCalendarProps> = ({
  currentChannel,
  videos,
  activeVideo,
  onUpdateActiveVideo,
  onSelectVideoToPlay,
  onOpenPublishModal,
}) => {
  const channel = CHANNELS[currentChannel];

  // Scheduling state for active video
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedTime, setSelectedTime] = useState(
    currentChannel === 'instagram-india' ? '19:00' : '12:00'
  );
  const [isScheduling, setIsScheduling] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Filter channel videos
  const channelVideos = videos.filter((v) => v.channelId === currentChannel);
  const scheduledVideos = channelVideos.filter(
    (v) => v.scheduledFor || v.publicationStatus === 'scheduled'
  );

  // Generate 7-day schedule grid
  const days: { dateStr: string; label: string; isToday: boolean }[] = [];
  const baseDate = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = d.getDate();
    const month = d.toLocaleDateString('en-US', { month: 'short' });
    days.push({
      dateStr,
      label: `${dayName}, ${month} ${dayNum}`,
      isToday: i === 0,
    });
  }

  const handleScheduleActiveVideo = async () => {
    if (!activeVideo) {
      setStatusMessage('Please select a video script to schedule.');
      return;
    }
    setIsScheduling(true);
    setStatusMessage('');

    try {
      const updated: VideoItem = {
        ...activeVideo,
        scheduledFor: selectedDate,
        scheduledTime: selectedTime,
        publicationStatus: 'scheduled',
        updatedAt: new Date().toISOString(),
      };
      await saveVideo(updated);
      onUpdateActiveVideo(updated);
      setStatusMessage(`Successfully queued for ${selectedDate} at ${selectedTime}!`);
      setTimeout(() => setStatusMessage(''), 3000);
    } catch (e: any) {
      setStatusMessage(e.message || 'Failed to update schedule.');
    } finally {
      setIsScheduling(false);
    }
  };

  const handleAutoCadenceQueue = async () => {
    // Finds unscheduled videos and fills the next 7 days at optimal times!
    const unscheduled = channelVideos.filter((v) => !v.scheduledFor);
    if (unscheduled.length === 0) {
      setStatusMessage('All channel videos are already scheduled!');
      setTimeout(() => setStatusMessage(''), 3000);
      return;
    }

    const optimalTime = currentChannel === 'instagram-india' ? '19:00' : '12:00';
    let assigned = 0;

    for (let i = 0; i < days.length && assigned < unscheduled.length; i++) {
      const targetDate = days[i].dateStr;
      const alreadyHasVideo = scheduledVideos.some((s) => s.scheduledFor === targetDate);
      if (!alreadyHasVideo) {
        const videoToSchedule = unscheduled[assigned];
        const updated: VideoItem = {
          ...videoToSchedule,
          scheduledFor: targetDate,
          scheduledTime: optimalTime,
          publicationStatus: 'scheduled',
          updatedAt: new Date().toISOString(),
        };
        await saveVideo(updated);
        if (activeVideo?.id === videoToSchedule.id) {
          onUpdateActiveVideo(updated);
        }
        assigned++;
      }
    }

    setStatusMessage(`Auto-Cadence applied! ${assigned} videos queued into daily slots.`);
    setTimeout(() => setStatusMessage(''), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Calendar Header Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <CalendarIcon className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-white">
              Daily Automation Queue • {channel.name}
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Recommended Cadence: 1 video/day at{' '}
            <strong className="text-emerald-300 font-semibold">{channel.optimalTime}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={handleAutoCadenceQueue}
          className="flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all cursor-pointer whitespace-nowrap touch-manipulation select-none active:scale-95"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>Apply 1-Per-Day Auto Cadence</span>
        </button>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-xs text-indigo-300">
          {statusMessage}
        </div>
      )}

      {/* 7-Day Visual Queue Grid */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-indigo-400" />
          <span>Upcoming 7-Day Posting Schedule ({channel.timezone})</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
          {days.map((day) => {
            const dayVideos = scheduledVideos.filter(
              (v) => v.scheduledFor === day.dateStr
            );

            return (
              <div
                key={day.dateStr}
                className={`p-3.5 rounded-2xl border flex flex-col justify-between min-h-[160px] transition-all ${
                  day.isToday
                    ? 'bg-slate-900 border-indigo-500/60 shadow-lg shadow-indigo-500/10'
                    : 'bg-slate-900/60 border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-slate-300">
                      {day.label}
                    </span>
                    {day.isToday && (
                      <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                        Today
                      </span>
                    )}
                  </div>

                  {dayVideos.length > 0 ? (
                    <div className="space-y-2">
                      {dayVideos.map((v) => (
                        <div
                          key={v.id}
                          className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition-colors space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-mono text-emerald-400 font-bold">
                              ⏰ {v.scheduledTime || '19:00'}
                            </span>
                            <span
                              className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                v.publicationStatus === 'published'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {v.publicationStatus === 'published' ? 'Verified Live' : 'Queued'}
                            </span>
                          </div>

                          <p className="text-[11px] font-semibold text-white line-clamp-2 leading-tight">
                            {v.title}
                          </p>

                          <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                            <button
                              onClick={() => onSelectVideoToPlay(v)}
                              className="text-[10px] text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer"
                            >
                              Preview
                            </button>

                            <button
                              onClick={() => onOpenPublishModal(v)}
                              className="text-[10px] text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
                            >
                              Publish Check
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-20 flex flex-col items-center justify-center text-center p-2 rounded-xl bg-slate-950/40 border border-dashed border-slate-800">
                      <span className="text-[10px] text-slate-500">Slot Open</span>
                      <span className="text-[9px] text-slate-600">
                        Target: {channel.optimalTime.split(' ')[0]}
                      </span>
                    </div>
                  )}
                </div>

                {activeVideo && !dayVideos.some((v) => v.id === activeVideo.id) && (
                  <button
                    onClick={async () => {
                      const updated: VideoItem = {
                        ...activeVideo,
                        scheduledFor: day.dateStr,
                        scheduledTime: currentChannel === 'instagram-india' ? '19:00' : '12:00',
                        publicationStatus: 'scheduled',
                        updatedAt: new Date().toISOString(),
                      };
                      await saveVideo(updated);
                      onUpdateActiveVideo(updated);
                    }}
                    className="mt-2 w-full py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-semibold transition-colors cursor-pointer"
                  >
                    + Assign Active Video
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Manual Slot Customizer for Active Video */}
      {activeVideo && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-indigo-400" />
              <span>Schedule Active Script: "{activeVideo.title.slice(0, 45)}..."</span>
            </h3>
            <span className="text-xs text-slate-400">
              Channel: {channel.name} ({channel.timezone})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">
                Time ({channel.timezone.includes('Kolkata') ? 'IST' : 'EST'})
              </label>
              <input
                type="time"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={handleScheduleActiveVideo}
                disabled={isScheduling}
                className="w-full py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold text-xs transition-all shadow-md cursor-pointer disabled:opacity-50 touch-manipulation select-none active:scale-95"
              >
                {isScheduling ? 'Saving Schedule...' : 'Confirm Daily Slot'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
