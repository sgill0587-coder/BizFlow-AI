/**
 * Free Audio Synthesizer & Speech Narration Engine
 * Uses Web Audio API for synthetic background beats (zero copyright, zero external server cost)
 * Uses Web Speech API + Gemini Flash Lite TTS for voice narration.
 */

export type BeatStyle = 'lofi-groove' | 'hype-trap' | 'ambient-pulse' | 'none';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private isPlayingBgm = false;
  private bgmInterval: any = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.25; // Gentle background level
      this.bgmGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setBgmVolume(volume: number) {
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime);
    }
  }

  // Play a short synth kick drum
  private playKick(time: number) {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.frequency.setValueAtTime(120, time);
    osc.frequency.exponentialRampToValueAtTime(30, time + 0.15);

    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

    osc.connect(gain);
    gain.connect(this.bgmGain);

    osc.start(time);
    osc.stop(time + 0.25);
  }

  // Play a crisp closed hi-hat
  private playHiHat(time: number) {
    if (!this.ctx || !this.bgmGain) return;
    // White noise buffer
    const bufferSize = this.ctx.sampleRate * 0.04;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7000, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);

    noise.start(time);
  }

  // Play a soft rhodes chord or synth pad
  private playChord(freqs: number[], time: number, duration: number = 0.5) {
    if (!this.ctx || !this.bgmGain) return;
    freqs.forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.08, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      osc.connect(gain);
      gain.connect(this.bgmGain!);

      osc.start(time);
      osc.stop(time + duration);
    });
  }

  public startBgm(style: BeatStyle = 'lofi-groove') {
    if (style === 'none') {
      this.stopBgm();
      return;
    }
    this.initContext();
    if (this.isPlayingBgm) {
      this.stopBgm();
    }
    this.isPlayingBgm = true;

    const tempoBpm = style === 'hype-trap' ? 140 : style === 'ambient-pulse' ? 110 : 90;
    const stepDuration = 60 / tempoBpm / 4; // 16th note in seconds
    let step = 0;

    // Chords (Cmaj9, Am7, Fmaj7, G7)
    const chordsProgression = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7
    ];

    const scheduler = () => {
      if (!this.isPlayingBgm || !this.ctx) return;
      const now = this.ctx.currentTime;
      const barStep = step % 16;
      const chordIdx = Math.floor((step % 64) / 16);

      // Hi-hat on every 8th or 16th
      if (barStep % 2 === 0 || style === 'hype-trap') {
        this.playHiHat(now);
      }

      // Kick drum
      if (style === 'hype-trap') {
        if (barStep === 0 || barStep === 6 || barStep === 10) {
          this.playKick(now);
        }
      } else {
        if (barStep === 0 || barStep === 8) {
          this.playKick(now);
        }
      }

      // Chord pad on bar start
      if (barStep === 0) {
        this.playChord(chordsProgression[chordIdx], now, stepDuration * 14);
      }

      step++;
    };

    this.bgmInterval = setInterval(scheduler, stepDuration * 1000);
  }

  public stopBgm() {
    this.isPlayingBgm = false;
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  public getContextDestinationNode(): AudioNode | null {
    this.initContext();
    return this.masterGain;
  }
}

export const audioEngine = new AudioEngine();

/**
 * Free Browser Speech Synthesis Helper
 * Automatically selects natural Hindi/Indian English or US English voices.
 */
export function playBrowserTTS(
  text: string,
  langCode: 'hi-IN' | 'en-US' = 'en-US',
  onEnd?: () => void
): SpeechSynthesisUtterance | null {
  if (!('speechSynthesis' in window)) {
    console.warn('Speech synthesis not supported by browser.');
    if (onEnd) onEnd();
    return null;
  }

  window.speechSynthesis.cancel(); // Stop prior speech

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.05; // Slightly fast social media pacing
  utterance.pitch = 1.0;

  const voices = window.speechSynthesis.getVoices();

  if (langCode === 'hi-IN') {
    // Prefer Indian English or Hindi
    const targetVoice =
      voices.find((v) => v.lang === 'hi-IN' || v.lang.includes('hi')) ||
      voices.find((v) => v.lang === 'en-IN' || v.name.includes('India')) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (targetVoice) utterance.voice = targetVoice;
  } else {
    // Prefer US English
    const targetVoice =
      voices.find((v) => v.lang === 'en-US' && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha') || v.name.includes('Alex'))) ||
      voices.find((v) => v.lang === 'en-US') ||
      voices.find((v) => v.lang.startsWith('en'));
    if (targetVoice) utterance.voice = targetVoice;
  }

  if (onEnd) {
    utterance.onend = () => onEnd();
    utterance.onerror = () => onEnd();
  }

  window.speechSynthesis.speak(utterance);
  return utterance;
}

export function stopBrowserTTS() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
