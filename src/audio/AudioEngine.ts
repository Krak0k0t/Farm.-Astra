import {
  createShuffledTrackOrder,
  getCarouselNextIndex,
  getCarouselPrevIndex,
  pickRandomTrackIndex,
} from '../game/gameLogic';
import { EndingType, InteriorId } from '../game/types';
import { computeStereoPan } from '../scene/characterMotion';

export type MusicContext = 'menu' | 'meadow' | 'evening' | 'dread';

export interface AudioTrackInfo {
  id: string;
  context: MusicContext;
  url: string;
  titleEn: string;
  titleRu: string;
  moodEn: string;
  moodRu: string;
}

export const SILENT_FARM_TRACKS: AudioTrackInfo[] = [
  {
    id: 'the-silent-farm',
    context: 'menu',
    url: './audio/the-silent-farm.ogg',
    titleEn: 'Quiet Meadow Lullaby',
    titleRu: 'Колыбельная Тихой Поляны',
    moodEn: 'Morning porch & pastel sky',
    moodRu: 'Утреннее крыльцо и пастельное небо',
  },
  {
    id: 'garden-bounty',
    context: 'meadow',
    url: './audio/garden-bounty.ogg',
    titleEn: 'Sunlit Furrows & Clover',
    titleRu: 'Борозды в тёплом клевере',
    moodEn: 'Sprouts, water & busy hens',
    moodRu: 'Ростки, лейка и семь кур',
  },
  {
    id: 'old-macdonald',
    context: 'evening',
    url: './audio/old-macdonald.ogg',
    titleEn: "Aunt Ro's Porch Waltz",
    titleRu: 'Вальс крылечка тётушки Ро',
    moodEn: 'Hearthlight & twenty-one rows',
    moodRu: 'Огонёк очага и двадцать один ряд',
  },
  {
    id: 'shadows-in-the-orchard',
    context: 'meadow',
    url: './audio/shadows-in-the-orchard.ogg',
    titleEn: 'Long Shadows in the Orchard',
    titleRu: 'Длинные тени в саду',
    moodEn: 'Greenhouse whispers behind your back',
    moodRu: 'Шёпот теплицы за спиной',
  },
  {
    id: 'shadows-over-the-fields',
    context: 'dread',
    url: './audio/shadows-over-the-fields.ogg',
    titleEn: 'Low Sun Over the Pastures',
    titleRu: 'Низкое солнце над пашней',
    moodEn: 'Shadows leaning toward Garr',
    moodRu: 'Тени тянутся к Гарру',
  },
  {
    id: 'something-in-the-dark',
    context: 'dread',
    url: './audio/something-in-the-dark.ogg',
    titleEn: 'Beneath the Cellar Hatch',
    titleRu: 'Дыхание из-под половиц',
    moodEn: 'Midnight soil & polite eyes',
    moodRu: 'Ночная борозда и вежливые глаза',
  },
];

// Subdued initial auto-start level (soft atmospheric underscore)
const DEFAULT_SUBDUED_VOLUME = 0.22;

class SilentFarmAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private ambientBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private stillnessOsc: OscillatorNode | null = null;
  private stillnessGain: GainNode | null = null;
  private currentRegionId = 'R01_QUIET_MEADOW';
  private stillness1700Active = false;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private usingMediaSource = false;

  private isStarted = false;
  private isMuted = false;
  private isMusicPlaying = true;
  private carouselEnabled = true;
  private userSelectedTrack = false;
  private isDucked = false;
  private musicVolume = DEFAULT_SUBDUED_VOLUME;
  private ambientVolume = 0.28;
  private shuffledOrder: number[] = [];
  private shuffleCursor = 0;
  private currentTrackIndex = 0;
  private hasInitializedContext = false;
  private currentContext: MusicContext = 'menu';
  private dreadLevel = 0;
  private unevenLoop = false;

  private ambientTimer: number | null = null;
  private interiorAmbientTimer: number | null = null;
  private spatialAmbienceAccum = 0;
  private currentInteriorAmbience: InteriorId | null = null;
  private currentEndingAmbience: EndingType | null = null;
  private unlockBound = false;
  private listeners = new Set<() => void>();

  constructor() {
    this.shuffledOrder = createShuffledTrackOrder(SILENT_FARM_TRACKS.length);
    this.shuffleCursor = 0;
    this.currentTrackIndex = this.shuffledOrder[0] ?? 0;
    if (typeof window !== 'undefined') {
      this.setupAudioElement();
      this.bindAutoplayUnlock();
      // Attempt subdued auto-start immediately; if blocked by autoplay policy, unlock listener picks it up
      window.setTimeout(() => {
        if (this.isMusicPlaying && !this.isMuted) {
          void this.playCurrentAudioElement();
        }
      }, 120);
    }
  }

  private setupAudioElement(): void {
    if (typeof Audio === 'undefined' || this.audioEl) return;
    const el = new Audio();
    el.preload = 'metadata';
    el.crossOrigin = 'anonymous';
    el.src = SILENT_FARM_TRACKS[this.currentTrackIndex].url;
    el.volume = this.musicVolume;
    el.loop = !this.carouselEnabled;

    el.addEventListener('ended', () => {
      if (this.carouselEnabled && this.isMusicPlaying) {
        this.advanceCarousel(1, false);
      }
    });

    el.addEventListener('error', () => {
      // Skip cleanly to next track if one source fails to load
      if (this.isMusicPlaying && this.carouselEnabled) {
        window.setTimeout(() => this.advanceCarousel(1, false), 500);
      }
    });

    this.audioEl = el;
  }

  private bindAutoplayUnlock(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const unlock = () => {
      this.ensureContext();
      if (this.isMusicPlaying && !this.isMuted && this.audioEl?.paused) {
        void this.playCurrentAudioElement();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.computeEffectiveMusicGain();

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 18000;
      this.musicBus.connect(this.musicFilter);
      this.musicFilter.connect(this.masterGain);

      this.ambientBus = this.ctx.createGain();
      this.ambientBus.gain.value = this.ambientVolume;
      this.ambientBus.connect(this.masterGain);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.56;
      this.sfxBus.connect(this.masterGain);

      this.connectAudioElementToWebAudio();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private connectAudioElementToWebAudio(): void {
    if (!this.ctx || !this.musicBus || !this.audioEl || this.mediaSource) return;
    try {
      this.mediaSource = this.ctx.createMediaElementSource(this.audioEl);
      this.mediaSource.connect(this.musicBus);
      // When routed through WebAudio GainNode, keep raw element volume at 1.0 so musicBus scales accurately
      this.audioEl.volume = 1.0;
      this.usingMediaSource = true;
    } catch {
      this.usingMediaSource = false;
      this.syncDirectElementVolume();
    }
  }

  private computeEffectiveMusicGain(): number {
    if (this.isMuted || !this.isMusicPlaying) return 0;
    if (this.isDucked) return Math.min(0.02, this.musicVolume * 0.1);
    return this.musicVolume;
  }

  private syncDirectElementVolume(): void {
    if (!this.audioEl || this.usingMediaSource) return;
    this.audioEl.volume = Math.max(0, Math.min(1, this.computeEffectiveMusicGain()));
  }

  private syncMusicBusGain(timeConstant = 0.14): void {
    const target = this.computeEffectiveMusicGain();
    if (this.ctx && this.musicBus && this.usingMediaSource) {
      this.musicBus.gain.setTargetAtTime(target, this.ctx.currentTime, timeConstant);
    } else {
      this.syncDirectElementVolume();
    }
  }

  private async playCurrentAudioElement(): Promise<void> {
    if (!this.audioEl) this.setupAudioElement();
    if (!this.audioEl) return;
    this.syncMusicBusGain(0.12);
    try {
      await this.audioEl.play();
    } catch {
      // Browser blocked autoplay prior to user interaction; first pointerdown/keydown unlocks seamlessly
    }
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  public start(): void {
    const ctx = this.ensureContext();
    if (!this.isStarted && ctx) {
      this.isStarted = true;
      this.startAmbientLoop();
      this.ensureSubDrone();
    }
    if (this.isMusicPlaying && !this.isMuted && this.audioEl?.paused) {
      void this.playCurrentAudioElement();
    }
    this.notify();
  }

  private ensureSubDrone(): void {
    if (!this.ctx || !this.musicBus || this.droneOsc) return;
    this.droneOsc = this.ctx.createOscillator();
    this.droneGain = this.ctx.createGain();
    this.droneOsc.type = 'sine';
    this.droneOsc.frequency.value = 55;
    this.droneGain.gain.value = 0;
    this.droneOsc.connect(this.droneGain);
    this.droneGain.connect(this.musicBus);
    this.droneOsc.start();
  }

  public setDread(dread: number): void {
    const clamped = Math.max(0, Math.min(1, dread));
    if (Math.abs(clamped - this.dreadLevel) < 0.002) return;
    this.dreadLevel = clamped;
    if (this.ctx && this.droneGain) {
      const targetDrone = this.dreadLevel > 0.55 ? (this.dreadLevel - 0.55) * 0.16 : 0;
      this.droneGain.gain.setTargetAtTime(targetDrone, this.ctx.currentTime, 0.8);
    }
    if (this.ctx && this.musicFilter) {
      // Warm gentle roll-off as dread deepens
      const cutoff = 18000 - this.dreadLevel * 11500;
      this.musicFilter.frequency.setTargetAtTime(Math.max(3200, cutoff), this.ctx.currentTime, 1.0);
    }
    if (this.audioEl) {
      const targetRate = this.unevenLoop ? 0.96 : 1.0;
      if (this.audioEl.playbackRate !== targetRate) this.audioEl.playbackRate = targetRate;
    }
  }

  public setUnevenLoop(enabled: boolean): void {
    if (this.unevenLoop === enabled) return;
    this.unevenLoop = enabled;
    if (this.audioEl) {
      this.audioEl.playbackRate = enabled ? 0.96 : 1.0;
    }
  }

  /** Abruptly stops music & ambient (Day 21 Ending B: "словно дверь захлопнулась") */
  public cutMusicHard(): void {
    this.isMusicPlaying = false;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.musicBus) {
        this.musicBus.gain.cancelScheduledValues(now);
        this.musicBus.gain.setValueAtTime(0, now);
      }
      if (this.ambientBus) {
        this.ambientBus.gain.cancelScheduledValues(now);
        this.ambientBus.gain.setValueAtTime(0, now);
      }
    }
    this.notify();
  }

  public setContext(context: MusicContext): void {
    if (!this.hasInitializedContext) {
      this.hasInitializedContext = true;
      this.currentContext = context;
      return;
    }
    if (this.currentContext === context) return;
    const prevContext = this.currentContext;
    this.currentContext = context;
    // Keep the randomized initial track flowing when clicking Play from Title; switch randomly on deeper mood changes
    if (!this.userSelectedTrack && !(prevContext === 'menu' && context === 'meadow')) {
      const matchingIndices: number[] = [];
      for (let i = 0; i < SILENT_FARM_TRACKS.length; i++) {
        if (SILENT_FARM_TRACKS[i].context === context) {
          matchingIndices.push(i);
        }
      }
      if (matchingIndices.length > 0 && !matchingIndices.includes(this.currentTrackIndex)) {
        const matchIdx = pickRandomTrackIndex(matchingIndices);
        const pos = this.shuffledOrder.indexOf(matchIdx);
        if (pos >= 0) this.shuffleCursor = pos;
        this.loadTrackIndex(matchIdx, this.isMusicPlaying);
      }
    }
    this.notify();
  }

  private loadTrackIndex(index: number, autoPlay: boolean): void {
    const safeIdx = ((index % SILENT_FARM_TRACKS.length) + SILENT_FARM_TRACKS.length) % SILENT_FARM_TRACKS.length;
    this.currentTrackIndex = safeIdx;
    if (!this.audioEl) this.setupAudioElement();
    if (this.audioEl) {
      const nextUrl = SILENT_FARM_TRACKS[safeIdx].url;
      if (!this.audioEl.src.endsWith(nextUrl)) {
        this.audioEl.src = nextUrl;
      }
      this.audioEl.loop = !this.carouselEnabled;
      this.audioEl.currentTime = 0;
      if (autoPlay && !this.isMuted) {
        void this.playCurrentAudioElement();
      } else {
        this.audioEl.pause();
      }
    }
    this.notify();
  }

  private advanceCarousel(step: 1 | -1, markUserSelected: boolean): void {
    if (markUserSelected) this.userSelectedTrack = true;
    const order = this.shuffledOrder;
    let nextIdx: number;
    if (this.carouselEnabled && order.length === SILENT_FARM_TRACKS.length) {
      const rawNext = this.shuffleCursor + step;
      if (rawNext >= order.length && !markUserSelected) {
        // Re-shuffle for next full cycle while avoiding immediate track repeat
        const lastPlayed = this.currentTrackIndex;
        const fresh = createShuffledTrackOrder(SILENT_FARM_TRACKS.length);
        if (fresh.length > 1 && fresh[0] === lastPlayed) {
          const swap = fresh[0];
          fresh[0] = fresh[1];
          fresh[1] = swap;
        }
        this.shuffledOrder = fresh;
        this.shuffleCursor = 0;
        nextIdx = fresh[0];
      } else {
        this.shuffleCursor = ((rawNext % order.length) + order.length) % order.length;
        nextIdx = order[this.shuffleCursor];
      }
    } else {
      nextIdx =
        step > 0
          ? getCarouselNextIndex(this.currentTrackIndex, SILENT_FARM_TRACKS.length)
          : getCarouselPrevIndex(this.currentTrackIndex, SILENT_FARM_TRACKS.length);
    }
    this.isMusicPlaying = true;
    this.loadTrackIndex(nextIdx, true);
  }

  public selectTrack(index: number): void {
    this.start();
    this.userSelectedTrack = true;
    this.isMusicPlaying = true;
    const pos = this.shuffledOrder.indexOf(
      ((index % SILENT_FARM_TRACKS.length) + SILENT_FARM_TRACKS.length) % SILENT_FARM_TRACKS.length
    );
    if (pos >= 0) this.shuffleCursor = pos;
    this.loadTrackIndex(index, true);
  }

  public togglePlay(): void {
    this.start();
    this.isMusicPlaying = !this.isMusicPlaying;
    if (this.isMusicPlaying) {
      void this.playCurrentAudioElement();
    } else {
      this.audioEl?.pause();
    }
    this.syncMusicBusGain(0.12);
    this.notify();
  }

  public toggleCarouselMode(): void {
    this.carouselEnabled = !this.carouselEnabled;
    if (this.audioEl) {
      this.audioEl.loop = !this.carouselEnabled;
    }
    this.notify();
  }

  public nextTrack(): void {
    this.start();
    this.advanceCarousel(1, true);
  }

  public prevTrack(): void {
    this.start();
    this.advanceCarousel(-1, true);
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.syncMusicBusGain(0.06);
    this.notify();
  }

  public setAmbientVolume(v: number): void {
    this.ambientVolume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.ambientBus && !this.isMuted) {
      this.ambientBus.gain.setTargetAtTime(this.ambientVolume, this.ctx.currentTime, 0.08);
    }
    this.notify();
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.08);
    }
    if (!muted && this.isMusicPlaying && this.audioEl?.paused) {
      void this.playCurrentAudioElement();
    }
    this.syncMusicBusGain(0.08);
    this.notify();
  }

  public getState() {
    const track = SILENT_FARM_TRACKS[this.currentTrackIndex] ?? SILENT_FARM_TRACKS[0];
    return {
      isPlaying: this.isMusicPlaying,
      isMuted: this.isMuted,
      carouselEnabled: this.carouselEnabled,
      musicVolume: this.musicVolume,
      ambientVolume: this.ambientVolume,
      currentTrackIndex: this.currentTrackIndex,
      currentTrack: track,
      tracks: SILENT_FARM_TRACKS,
    };
  }

  private startAmbientLoop(): void {
    if (this.ambientTimer !== null || !this.ctx || !this.ambientBus) return;

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 390;
    filter.Q.value = 0.7;
    this.windFilter = filter;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.065;
    this.windGain = windGain;

    noise.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.ambientBus);
    noise.start();

    // 52 Hz subtle karst stillness resonator (silent unless 17:00 Stillness episode triggers)
    this.stillnessOsc = this.ctx.createOscillator();
    this.stillnessGain = this.ctx.createGain();
    this.stillnessOsc.type = 'sine';
    this.stillnessOsc.frequency.value = 52;
    this.stillnessGain.gain.value = 0;
    this.stillnessOsc.connect(this.stillnessGain);
    this.stillnessGain.connect(this.ambientBus);
    this.stillnessOsc.start();

    const chirp = () => {
      if (this.ctx && this.ambientBus && !this.isMuted && !this.stillness1700Active && this.dreadLevel < 0.75) {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        if (this.currentRegionId === 'R04_LAKE_COUNTRY') {
          // Gentle Mirror Lake shore water lap
          osc.type = 'sine';
          const base = 310 + Math.random() * 140;
          osc.frequency.setValueAtTime(base, now);
          osc.frequency.exponentialRampToValueAtTime(base * 0.78, now + 0.18);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.011, now + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
          osc.connect(g);
          g.connect(this.ambientBus);
          osc.start(now);
          osc.stop(now + 0.26);
        } else if (this.currentRegionId === 'R02_OLD_VILLAGE') {
          // Warm village distance forge tap or swallow chirp
          osc.type = Math.random() > 0.45 ? 'sine' : 'triangle';
          const base = osc.type === 'sine' ? 1420 + Math.random() * 640 : 620 + Math.random() * 120;
          osc.frequency.setValueAtTime(base, now);
          osc.frequency.exponentialRampToValueAtTime(base * 1.12, now + 0.09);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.01, now + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
          osc.connect(g);
          g.connect(this.ambientBus);
          osc.start(now);
          osc.stop(now + 0.18);
        } else if (this.currentRegionId !== 'R08_ROOT_GALLERY') {
          osc.type = 'sine';
          const base = this.currentRegionId === 'R03_GREAT_FOREST' ? 1180 + Math.random() * 620 : 1580 + Math.random() * 880;
          osc.frequency.setValueAtTime(base, now);
          osc.frequency.exponentialRampToValueAtTime(base * 1.24, now + 0.07);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.012, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
          osc.connect(g);
          g.connect(this.ambientBus);
          osc.start(now);
          osc.stop(now + 0.16);
        }
      }
      this.ambientTimer = window.setTimeout(chirp, 3200 + Math.random() * 4800);
    };
    this.ambientTimer = window.setTimeout(chirp, 1800);
  }

  public playUiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480 + (Math.random() - 0.5) * 40, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.055);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  /** Soft botanical leaf/wood click for radial wheel & organic switches */
  public playLeafRustle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340 + Math.random() * 60, now);
    osc.frequency.exponentialRampToValueAtTime(610, now + 0.07);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playStartChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    this.start();
    const now = ctx.currentTime;
    [196.0, 293.66, 392.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now + i * 0.07);
      g.gain.linearRampToValueAtTime(0.09, now + i * 0.07 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
      osc.connect(g);
      g.connect(this.sfxBus!);
      osc.start(now + i * 0.07);
      osc.stop(now + 1.35);
    });
  }

  public playSliderRustle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(860 + Math.random() * 180, now);
    g.gain.setValueAtTime(0.015, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playActionSfx(kind: 'step' | 'jump' | 'land' | 'water' | 'plant' | 'harvest' | 'knit' | 'eerie'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    const pitchVar = 1 + (Math.random() - 0.5) * 0.14;
    if (kind === 'jump') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(420 * pitchVar, now + 0.12);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    } else if (kind === 'land' || kind === 'step') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((kind === 'land' ? 120 : 155) * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.06);
      g.gain.setValueAtTime(kind === 'land' ? 0.09 : 0.035, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    } else if (kind === 'water') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(980 * pitchVar, now + 0.16);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    } else if (kind === 'harvest' || kind === 'plant') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((kind === 'harvest' ? 523 : 330) * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'harvest' ? 784 : 440, now + 0.14);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    } else if (kind === 'knit') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(840 * pitchVar, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.05);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.linearRampToValueAtTime(68, now + 0.8);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    }

    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  public playChickenStepSfx(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const base = 260 + Math.random() * 85;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.032);
    g.gain.setValueAtTime(0.026, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /**
   * Day 7 Chicken Choir via SpeechSynthesis API:
   * - rate: 0.55, pitch: 0.42
   * - 180ms pause between queued lines:
   *   1) "Гарр... Гарр..."
   *   2) "Гарр... мы не смогли остановиться" (quieter)
   *   3) "хороший. тёплый. Гарр." (whisper)
   */
  public speakChickenChoir(playerName: string, lang = 'ru-RU'): void {
    if (this.isMuted || typeof window === 'undefined') return;
    this.playActionSfx('eerie');

    const ru = lang.toLowerCase().startsWith('ru');
    const name = playerName.trim() || (ru ? 'Гарр' : 'Garr');
    const queues: Array<{ text: string; volume: number }> = [
      { text: `${name}... ${name}...`, volume: 0.44 },
      {
        text: ru ? `${name}... мы не смогли остановиться` : `${name}... we could not stop`,
        volume: 0.25,
      },
      {
        text: ru ? `хороший. тёплый. ${name}.` : `good. warm. ${name}.`,
        volume: 0.13,
      },
    ];

    if (!('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      const matchedVoice = this.findVoiceForLang(synth, lang);

      const speakQueueIndex = (idx: number) => {
        if (idx >= queues.length || this.isMuted) return;
        const item = queues[idx];
        try {
          const utt = new SpeechSynthesisUtterance(item.text);
          if (matchedVoice) utt.voice = matchedVoice;
          utt.lang = lang;
          utt.rate = 0.55;
          utt.pitch = 0.42;
          utt.volume = item.volume;
          let advanced = false;
          const scheduleNext = () => {
            if (advanced) return;
            advanced = true;
            window.setTimeout(() => speakQueueIndex(idx + 1), 180);
          };
          utt.onend = scheduleNext;
          utt.onerror = scheduleNext;
          synth.speak(utt);
          // Fallback in case headless synth neither emits onend nor speaks
          window.setTimeout(scheduleNext, 2400);
        } catch {
          window.setTimeout(() => speakQueueIndex(idx + 1), 180);
        }
      };

      speakQueueIndex(0);
    } catch {
      // Safe fallback
    }
  }

  /**
   * Bee Chorus Echo (Lore-accurate):
   * At t + 0.4s plays an eerie harmonic buzzing swarm via Web Audio API
   * (detuned swarm oscillators + 34Hz wing-beat AM + vocal formant sweep)
   * mirroring Pukhlya's line in a multi-bee chorus whisper.
   */
  public playBeeChoirEcho(delaySec = 0.4): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const start = ctx.currentTime + Math.max(0.05, delaySec);
    const dur = 1.45;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, start);
    filter.frequency.linearRampToValueAtTime(920, start + 0.45);
    filter.frequency.linearRampToValueAtTime(410, start + dur);
    filter.Q.value = 3.2;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, start);
    masterGain.gain.linearRampToValueAtTime(0.055, start + 0.14);
    masterGain.gain.linearRampToValueAtTime(0.038, start + 0.9);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    // Wing-flutter AM LFO (~34Hz)
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 34;
    lfoGain.gain.value = 0.024;
    lfo.connect(lfoGain).connect(masterGain.gain);

    // 3 detuned buzzing bee voices
    [186, 203, 224].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.linearRampToValueAtTime(freq * 0.92, start + dur);
      osc.connect(filter);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    });

    filter.connect(masterGain).connect(this.sfxBus);
    lfo.start(start);
    lfo.stop(start + dur + 0.05);
  }

  public speakWhisper(
    text: string,
    mode: 'whisper' | 'choir' | 'bee' | 'seventh' | 'aunt_ro' = 'whisper',
    lang = 'ru-RU',
    echoTextOverride?: string
  ): void {
    if (this.isMuted || typeof window === 'undefined') return;
    if (mode === 'bee') {
      this.playBeeChoirEcho(0.4);
    } else if (mode !== 'seventh') {
      this.playActionSfx('eerie');
    }

    if (!('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      const matchedVoice = this.findVoiceForLang(synth, lang);

      const speakOnce = (
        spokenText: string,
        delayMs: number,
        pitch: number,
        rate: number,
        vol: number
      ) => {
        window.setTimeout(() => {
          try {
            const utt = new SpeechSynthesisUtterance(spokenText);
            if (matchedVoice) utt.voice = matchedVoice;
            utt.lang = lang;
            utt.pitch = pitch;
            utt.rate = rate;
            utt.volume = vol;
            synth.speak(utt);
          } catch {
            // Ignore headless restrictions
          }
        }, delayMs);
      };

      const echoPhrase = echoTextOverride ?? text;

      if (mode === 'choir') {
        speakOnce(text, 0, 0.42, 0.55, 0.35);
        speakOnce(text, 180, 0.42, 0.55, 0.24);
        speakOnce(text, 360, 0.42, 0.55, 0.14);
      } else if (mode === 'bee') {
        // Elder Pukhlya speaks first, followed 0.4s later by layered whispering bee swarm echo
        speakOnce(text, 0, 0.82, 0.9, 0.44);
        speakOnce(echoPhrase, 400, 1.38, 0.94, 0.2);
        speakOnce(echoPhrase, 430, 0.58, 0.86, 0.18);
      } else if (mode === 'seventh') {
        speakOnce(text, 0, 1.0, 1.0, 0.58);
      } else if (mode === 'aunt_ro') {
        speakOnce(text, 0, 0.78, 0.84, 0.46);
      } else {
        speakOnce(text, 0, 0.42, 0.55, 0.35);
      }
    } catch {
      // Safe fallback
    }
  }

  public playDay12TitleNote(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 329.63;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    if (pan) {
      pan.pan.value = 0.55;
      osc.connect(g).connect(pan).connect(this.sfxBus);
    } else {
      osc.connect(g).connect(this.sfxBus);
    }
    osc.start(now);
    osc.stop(now + 2.5);
  }

  public setEventSilenceDuck(ducked: boolean): void {
    this.isDucked = ducked;
    this.syncMusicBusGain(0.18);
    if (this.ctx && this.ambientBus) {
      const targetAmbient = ducked ? 0.01 : this.isMuted ? 0 : this.ambientVolume;
      this.ambientBus.gain.setTargetAtTime(targetAmbient, this.ctx.currentTime, 0.2);
    }
  }

  public playCocoaPourSfx(muffled = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const dur = 1.15;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < bufferSize; i++) {
      const w = Math.random() * 2 - 1;
      lp = lp * 0.88 + w * 0.12;
      data[i] = lp * (0.65 + 0.35 * Math.sin((i / ctx.sampleRate) * 42));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = muffled ? 320 : 620;
    const g = ctx.createGain();
    const peak = muffled ? 0.09 : 0.16;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter).connect(g).connect(this.sfxBus);
    src.start(now);
    src.stop(now + dur + 0.05);
  }

  public playPureWaveChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    [261.63, 329.63, 392.0].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.08, now + 0.25);
      g.gain.linearRampToValueAtTime(0.06, now + 1.1);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
      osc.connect(g).connect(this.sfxBus!);
      osc.start(now);
      osc.stop(now + 1.6);
    });
  }

  public playRoofCreakSfx(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.38);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  public speakDay12Pleased(playerName: string, lang = 'ru-RU'): void {
    if (this.isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const ru = lang.startsWith('ru');
    const lines = ru
      ? ['оно довольно', 'довольно', `Оно довольно, ${playerName}`]
      : ['it is pleased', 'pleased', `It is pleased, ${playerName}`];
    const pitches = [0.5, 0.56, 0.62];
    const delays = [0, 750, 1450];
    try {
      const synth = window.speechSynthesis;
      const matched = this.findVoiceForLang(synth, lang);
      lines.forEach((txt, i) => {
        window.setTimeout(() => {
          try {
            const utt = new SpeechSynthesisUtterance(txt);
            if (matched) utt.voice = matched;
            utt.lang = lang;
            utt.pitch = pitches[i];
            utt.rate = 0.56;
            utt.volume = 0.42;
            synth.speak(utt);
          } catch {
            // Safe ignore
          }
        }, delays[i]);
      });
    } catch {
      // Safe ignore
    }
  }

  /** Steady wooden needle click (1 beat/sec in Cellar, accelerated in Ending B) */
  public playNeedlesTickSfx(fast = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(fast ? 1120 : 880, now);
    osc.frequency.exponentialRampToValueAtTime(fast ? 760 : 540, now + 0.028);
    g.gain.setValueAtTime(fast ? 0.065 : 0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playSoftDoorSfx(closing = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(closing ? 210 : 160, now);
    osc.frequency.exponentialRampToValueAtTime(closing ? 95 : 225, now + 0.16);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playLetterDropSfx(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.09);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /**
   * Subtle, cozy room soundscapes per house:
   * - pukhlya_house: warm gentle bee-hive drone pulse
   * - mila_house: soft jam bubbling behind basement latch + porcelain chime
   * - hero_house / third_house: faint warm kettle simmer breath
   * - cellar: deep earthen hush
   * - greenhouse: soft glass mist settle
   * - coop_interior / barn: warm dry straw/timber settles
   */
  public setInteriorAmbience(id: InteriorId | null, ending: EndingType | null = null): void {
    this.currentInteriorAmbience = id;
    this.currentEndingAmbience = ending;
    if (this.interiorAmbientTimer !== null) {
      window.clearTimeout(this.interiorAmbientTimer);
      this.interiorAmbientTimer = null;
    }
    if (this.ctx && this.ambientBus) {
      const targetGain = this.isMuted ? 0 : id !== null ? this.ambientVolume * 0.42 : this.ambientVolume;
      this.ambientBus.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.25);
    }
    if (id !== null) {
      const schedulePulse = () => {
        if (this.currentInteriorAmbience !== id) return;
        this.triggerInteriorSoundPulse(id, this.currentEndingAmbience);
        const delayMs =
          id === 'pukhlya_house'
            ? 1100
            : id === 'mila_house'
              ? 1350
              : id === 'greenhouse'
                ? 1700
                : 1950;
        this.interiorAmbientTimer = window.setTimeout(schedulePulse, delayMs);
      };
      this.interiorAmbientTimer = window.setTimeout(schedulePulse, 420);
    }
  }

  private triggerInteriorSoundPulse(id: InteriorId, ending: EndingType | null): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    if (id === 'pukhlya_house') {
      // Soft golden beehive hum (warm 122Hz buzz)
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      osc.frequency.setValueAtTime(118 + Math.random() * 14, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.022, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
      osc.connect(filter).connect(g).connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 1.0);
      return;
    }

    if (id === 'mila_house') {
      // Soft cellar "jam" bubble bloop synced quietly
      osc.type = 'sine';
      const startF = 240 + Math.random() * 90;
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(startF * 1.65, now + 0.085);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.028, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    } else if (id === 'hero_house' || id === 'third_house') {
      // Cozy faint stove kettle harmonic breath
      osc.type = 'sine';
      osc.frequency.setValueAtTime(415 + Math.random() * 16, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.012, now + 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    } else if (id === 'cellar') {
      // Deep earthen warmth tone
      osc.type = 'sine';
      osc.frequency.setValueAtTime(ending === 'sweater' ? 110 : 78, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.02, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    } else if (id === 'greenhouse') {
      // High gentle glass mist droplet
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180 + Math.random() * 320, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.09);
      g.gain.setValueAtTime(0.016, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    } else {
      // Barn / Coop gentle timber settle creak
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(155 + Math.random() * 40, now);
      osc.frequency.exponentialRampToValueAtTime(98, now + 0.14);
      g.gain.setValueAtTime(0.02, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    }

    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 1.15);
  }

  /**
   * Directional StereoPanner outdoor ambience tying the meadow pond (7.6, 4.6)
   * and Pukhlya's apiary hives (11.5, -4.5) to camera position & horizontal heading.
   */
  public updateOutdoorSpatialAmbience(
    camX: number,
    camZ: number,
    camFwdX: number,
    camFwdZ: number,
    isOutdoor: boolean,
    dt: number
  ): void {
    if (!isOutdoor || this.isMuted || this.isDucked || !this.ctx || !this.ambientBus) {
      return;
    }
    this.spatialAmbienceAccum += dt;
    if (this.spatialAmbienceAccum < 0.92) return;
    this.spatialAmbienceAccum = 0;

    const ctx = this.ctx;
    if (ctx.state !== 'running') return;

    const emitSpatial = (
      sourceX: number,
      sourceZ: number,
      maxRange: number,
      kind: 'pond' | 'hive'
    ) => {
      const { pan: panVal, gain: atten } = computeStereoPan(
        camX,
        camZ,
        camFwdX,
        camFwdZ,
        sourceX,
        sourceZ,
        maxRange
      );
      if (atten <= 0.002) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      let dest: AudioNode = this.ambientBus!;

      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(panVal, now);
        panner.connect(this.ambientBus!);
        dest = panner;
      }

      if (kind === 'pond') {
        osc.type = 'sine';
        const baseF = 340 + Math.random() * 190;
        osc.frequency.setValueAtTime(baseF, now);
        osc.frequency.exponentialRampToValueAtTime(baseF * 1.24, now + 0.16);
        filter.type = 'bandpass';
        filter.frequency.value = 620;
        filter.Q.value = 1.8;
        const peak = 0.026 * atten * (this.ambientVolume / 0.28);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        osc.connect(filter).connect(g).connect(dest);
        osc.start(now);
        osc.stop(now + 0.28);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(116 + Math.random() * 16, now);
        filter.type = 'lowpass';
        filter.frequency.value = 310;
        const peak = 0.02 * atten * (this.ambientVolume / 0.28);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.18);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
        osc.connect(filter).connect(g).connect(dest);
        osc.start(now);
        osc.stop(now + 0.75);
      }
    };

    emitSpatial(7.6, 4.6, 17.5, 'pond');
    emitSpatial(11.5, -4.5, 16.0, 'hive');
  }

  /**
   * Region-distinct atmospheric soundscape & rare "Stillness 17:00" artistic silence controller.
   */
  public setRegionSoundscape(regionId: string, stillness1700 = false): void {
    this.currentRegionId = regionId;
    this.stillness1700Active = stillness1700;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const regionFreqMap: Record<string, { freq: number; gain: number }> = {
      R01_QUIET_MEADOW: { freq: 390, gain: 0.065 },
      R02_OLD_VILLAGE: { freq: 340, gain: 0.055 },
      R03_GREAT_FOREST: { freq: 270, gain: 0.082 },
      R04_LAKE_COUNTRY: { freq: 470, gain: 0.072 },
      R05_OLD_HIGHWAY: { freq: 620, gain: 0.085 },
      R06_ABANDONED_PARK: { freq: 310, gain: 0.05 },
      R07_NORTHERN_LANDS: { freq: 740, gain: 0.095 },
      R08_ROOT_GALLERY: { freq: 145, gain: 0.06 },
    };
    const profile = regionFreqMap[regionId] ?? regionFreqMap.R01_QUIET_MEADOW;

    if (this.windFilter && this.windGain) {
      this.windFilter.frequency.setTargetAtTime(stillness1700 ? 115 : profile.freq, now, 0.8);
      this.windGain.gain.setTargetAtTime(stillness1700 ? 0.012 : profile.gain, now, 0.8);
    }
    if (this.stillnessGain) {
      this.stillnessGain.gain.setTargetAtTime(stillness1700 ? 0.055 : 0, now, 0.9);
    }
    // Gently pull music into uncanny quiet during the 17:00 stillness peak so silence itself speaks
    this.setEventSilenceDuck(stillness1700);
  }

  public playFishingRippleSfx(isBite = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const f0 = isBite ? 540 : 390;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(isBite ? 860 : 210, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(isBite ? 0.085 : 0.06, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g).connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playAcousticBuoyTone(freqHz: number, aligned: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    const partials = aligned ? [1, 2.0, 3.0] : [1, 1.41];
    partials.forEach((mul, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freqHz * mul, now);
      const peak = (aligned ? 0.095 : 0.06) / (idx + 1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (aligned ? 2.1 : 0.95));
      osc.connect(g).connect(this.sfxBus!);
      osc.start(now);
      osc.stop(now + (aligned ? 2.2 : 1.0));
    });
  }

  public playBronzeBelfryBell(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    [220, 440, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11 / (i + 1), now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.1 - i * 0.45);
      osc.connect(g).connect(this.sfxBus!);
      osc.start(now);
      osc.stop(now + 3.2);
    });
  }

  public playCozyHearthReturnChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || this.isMuted) return;
    const now = ctx.currentTime;
    [261.63, 329.63, 392.0, 493.88, 587.33].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = now + i * 0.08;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.055, start + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
      osc.connect(g).connect(this.sfxBus!);
      osc.start(start);
      osc.stop(start + 2.25);
    });
  }

  private findVoiceForLang(synth: SpeechSynthesis, lang: string): SpeechSynthesisVoice | undefined {
    const voices = synth.getVoices();
    const prefix = lang.slice(0, 2).toLowerCase();
    return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ?? voices[0];
  }

  public dispose(): void {
    if (this.ambientTimer !== null) {
      window.clearTimeout(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.interiorAmbientTimer !== null) {
      window.clearTimeout(this.interiorAmbientTimer);
      this.interiorAmbientTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
    }
    this.listeners.clear();
  }
}

export const audioEngine = new SilentFarmAudioEngine();
