import React, { useEffect, useState } from 'react';
import {
  Disc3,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../audio/AudioEngine';
import { isRussianFamily } from '../game/chapters';
import { UIStrings } from '../game/localization';
import { LanguageCode } from '../game/types';

interface AudioMiniPlayerProps {
  strings: UIStrings;
  language: LanguageCode;
  variant?: 'menu' | 'hud';
}

export const AudioMiniPlayer: React.FC<AudioMiniPlayerProps> = ({
  strings,
  language,
  variant = 'hud',
}) => {
  const [audioState, setAudioState] = useState(() => audioEngine.getState());
  const ru = isRussianFamily(language);

  useEffect(() => {
    return audioEngine.subscribe(() => setAudioState(audioEngine.getState()));
  }, []);

  const currentTitle = ru ? audioState.currentTrack.titleRu : audioState.currentTrack.titleEn;
  const currentMood = ru ? audioState.currentTrack.moodRu : audioState.currentTrack.moodEn;

  if (variant === 'menu') {
    return (
      <div
        className="wi-panel px-3.5 py-3 text-xs pointer-events-auto max-w-md w-full sm:w-auto"
        aria-label={strings.audioPlayer}
      >
        <div className="flex items-center gap-3">
          {/* Brass & Wax Gramophone Indicator */}
          <div className="relative w-10 h-10 shrink-0 rounded-full border border-amber-300/45 bg-[#161322] flex items-center justify-center shadow-inner">
            <Disc3
              className={`w-6 h-6 text-amber-300/90 ${
                audioState.isPlaying && !audioState.isMuted ? 'wi-vinyl-spin' : ''
              }`}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-display text-[10px] tracking-wider uppercase text-amber-300/75">
                {strings.audioPlayer}
              </span>
              <span className="text-[10px] text-emerald-200/75 tabular-nums">
                {audioState.currentTrackIndex + 1}/{audioState.tracks.length}
              </span>
            </div>
            <div
              className="font-display text-sm text-amber-100 truncate wi-text-shadow"
              title={currentTitle}
            >
              {currentTitle}
            </div>
            <div className="text-[11px] text-amber-100/65 truncate">{currentMood}</div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.playLeafRustle();
                audioEngine.prevTrack();
              }}
              className="wi-btn p-2 rounded-lg border border-amber-200/20 bg-[#181526] text-amber-100/85 hover:text-amber-200"
              aria-label="Previous Track"
              title="Previous Track"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                audioEngine.togglePlay();
              }}
              className="wi-btn p-2 rounded-lg border border-amber-300/50 bg-amber-500/20 text-amber-100"
              aria-label={audioState.isPlaying ? 'Pause Music' : 'Play Music'}
              title={audioState.isPlaying ? 'Pause' : 'Play'}
            >
              {audioState.isPlaying ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.playLeafRustle();
                audioEngine.nextTrack();
              }}
              className="wi-btn p-2 rounded-lg border border-amber-200/20 bg-[#181526] text-amber-100/85 hover:text-amber-200"
              aria-label="Next Track"
              title="Next Track"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.playLeafRustle();
                audioEngine.toggleCarouselMode();
              }}
              className={`wi-btn p-2 rounded-lg border text-[10px] flex items-center gap-1 ${
                audioState.carouselEnabled
                  ? 'border-emerald-300/45 bg-emerald-950/55 text-emerald-100'
                  : 'border-amber-200/20 bg-[#181526] text-amber-100/75'
              }`}
              aria-label={audioState.carouselEnabled ? strings.carouselMode : strings.singleTrackMode}
              title={audioState.carouselEnabled ? strings.carouselMode : strings.singleTrackMode}
            >
              {audioState.carouselEnabled ? (
                <Shuffle className="w-3.5 h-3.5" />
              ) : (
                <Repeat className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Subdued Volume + Compact 6-Record Carousel Switcher */}
        <div className="mt-2.5 pt-2 border-t border-amber-200/15 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiClick();
              audioEngine.setMuted(!audioState.isMuted);
            }}
            className="wi-btn p-1.5 rounded-md border border-amber-200/20 text-amber-100/80 hover:text-amber-200"
            aria-label={audioState.isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {audioState.isMuted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={audioState.musicVolume}
            aria-label={strings.musicVolume}
            onChange={(e) => {
              audioEngine.playSliderRustle();
              audioEngine.setMusicVolume(Number(e.target.value));
            }}
            className="w-20 accent-amber-400 cursor-pointer"
          />

          <div
            className="flex-1 flex flex-wrap items-center justify-end gap-1"
            aria-label={strings.trackListLabel}
          >
            {audioState.tracks.map((tr, idx) => {
              const active = idx === audioState.currentTrackIndex;
              const tTitle = ru ? tr.titleRu : tr.titleEn;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => {
                    audioEngine.playLeafRustle();
                    audioEngine.selectTrack(idx);
                  }}
                  title={tTitle}
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-display transition-colors whitespace-nowrap ${
                    active
                      ? 'border-amber-300/65 bg-amber-500/25 text-amber-100'
                      : 'border-amber-200/15 bg-[#151221] text-amber-100/60 hover:text-amber-100'
                  }`}
                >
                  {idx + 1}. {tTitle.split(' ').slice(0, 2).join(' ')}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Ultra-compact in-game Gramophone Pocket Strip
  return (
    <div
      className="wi-panel-soft px-2.5 py-1.5 flex items-center gap-1.5 text-xs pointer-events-auto"
      aria-label={strings.audioPlayer}
      data-testid="hud-mini-player"
    >
      <Disc3
        className={`w-4 h-4 text-amber-300 shrink-0 ${
          audioState.isPlaying && !audioState.isMuted ? 'wi-vinyl-spin' : ''
        }`}
      />

      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          audioEngine.playLeafRustle();
          audioEngine.prevTrack();
        }}
        className="wi-btn p-1.5 rounded-md border border-amber-200/20 text-amber-100/80 hover:text-amber-200"
        aria-label="Previous Track"
        title="Previous Track"
      >
        <SkipBack className="w-3 h-3" />
      </button>

      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          audioEngine.playUiClick();
          audioEngine.togglePlay();
        }}
        className="wi-btn p-1.5 rounded-md border border-amber-300/45 bg-amber-500/15 text-amber-100"
        aria-label={audioState.isPlaying ? 'Pause Music' : 'Play Music'}
        title={currentTitle}
      >
        {audioState.isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
      </button>

      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          audioEngine.playLeafRustle();
          audioEngine.nextTrack();
        }}
        className="wi-btn p-1.5 rounded-md border border-amber-200/20 text-amber-100/80 hover:text-amber-200"
        aria-label="Next Track"
        title="Next Track"
      >
        <SkipForward className="w-3 h-3" />
      </button>

      <span className="hidden lg:inline font-display text-[11px] text-amber-100/85 truncate max-w-[138px] wi-text-shadow">
        {currentTitle}
      </span>

      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          audioEngine.playUiClick();
          audioEngine.setMuted(!audioState.isMuted);
        }}
        className="wi-btn p-1.5 rounded-md border border-amber-200/20 text-amber-100/80 hover:text-amber-200"
        aria-label={audioState.isMuted ? 'Unmute Audio' : 'Mute Audio'}
      >
        {audioState.isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
      </button>
    </div>
  );
};
