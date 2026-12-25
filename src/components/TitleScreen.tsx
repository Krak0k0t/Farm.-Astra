import React, { useEffect, useState } from 'react';
import './title.css';
import {
  Globe,
  ChevronDown,
  BookOpen,
  Maximize2,
  Minimize2,
  Play,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LanguageCode } from '../game/types';
import { LANGUAGES, UIStrings } from '../game/localization';
import { audioEngine } from '../audio/AudioEngine';

interface TitleScreenProps {
  strings: UIStrings;
  language: LanguageCode;
  isFullscreen: boolean;
  activeRunDay?: number | null;
  hasSavedWorld?: boolean;
  preferredHintsEnabled: boolean;
  onChangePreferredHints: (enabled: boolean) => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onStartNewGame: () => void;
  onStartFreshGame?: () => void;
  onOpenChapters?: () => void;
  onOpenSettings: () => void;
  onToggleFullscreen: () => void;
  onSecretTitleClick?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  strings,
  language,
  isFullscreen,
  activeRunDay = null,
  hasSavedWorld = false,
  preferredHintsEnabled,
  onChangePreferredHints,
  onChangeLanguage,
  onStartNewGame,
  onStartFreshGame,
  onOpenChapters,
  onOpenSettings,
  onToggleFullscreen,
  onSecretTitleClick,
}) => {
  const [audioState, setAudioState] = useState(() => audioEngine.getState());

  useEffect(() => {
    return audioEngine.subscribe(() => setAudioState(audioEngine.getState()));
  }, []);

  const resetDialog = React.useRef<HTMLDialogElement>(null);
  const hasSavedRun = (typeof activeRunDay === 'number' && activeRunDay >= 1) || hasSavedWorld;
  const primaryLabel = hasSavedRun
    ? `${strings.continueGame}${typeof activeRunDay === 'number' && activeRunDay >= 1 ? ` · ${strings.dayLabel} ${activeRunDay}` : ''}`
    : strings.newGame;

  return (
    <main className="night-menu" lang={language}>
      <div className="embers" aria-hidden="true">{Array.from({length:44},(_,i)=><i key={i} style={{left:`${(i*37)%100}%`,bottom:`${(i*17)%43}%`,animationDelay:`-${i*1.36}s`,animationDuration:`${6+i%11}s`}}/>)}</div>
      <div className="menu-tools">
        <label>
          <Globe />
          <span>{LANGUAGES.find((l) => l.code === language)?.label}</span>
          <ChevronDown />
          <select
            aria-label={strings.languageLabel}
            value={language}
            onChange={(e) => {
              audioEngine.playUiClick();
              onChangeLanguage(e.target.value as LanguageCode);
            }}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <button
          aria-label={strings.soundLabel}
          title={strings.soundLabel}
          aria-pressed={!audioState.isMuted}
          onClick={() => {
            audioEngine.playUiClick();
            audioEngine.setMuted(!audioState.isMuted);
          }}
        >
          {audioState.isMuted ? <VolumeX /> : <Volume2 />}
        </button>
        <button
          data-testid="fullscreen-btn"
          aria-label={
            isFullscreen ? strings.exitFullscreen : strings.fullscreen
          }
          onClick={() => {
            audioEngine.playUiClick();
            onToggleFullscreen();
          }}
        >
          {isFullscreen ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      <section className="night-panel">
        <svg
          className="farm-crest"
          viewBox="0 0 220 64"
          aria-hidden="true"
          fill="currentColor"
        >
          <path d="M112 7a21 21 0 1 0 20 26A19 19 0 0 1 112 7" />
          <path d="M123 8l2 9 6 2-6 2-2 9-2-9-6-2 6-2zM139 4l1 4 4 1-4 1-1 4-1-4-4-1 4-1z" />
          {[1, -1].map((d) => (
            <g key={d} transform={`translate(110 0) scale(${d} 1)`}>
              <path
                d="M3 59Q52 58 82 21"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <path
                  key={i}
                  transform={`translate(${20 + i * 10} ${57 - i * 2.5 - i * i * 0.55}) rotate(${-12 - i * 6})`}
                  d="M0 0Q3-11 12-14Q10-5 0 0Q10 1 16 6Q6 7 0 0"
                />
              ))}
              <path d="M79 25Q81 12 94 8Q90 19 79 25M54 14l2 6 5 2-5 1-2 7-2-7-5-1 5-2z" />
            </g>
          ))}
        </svg>
        <h1
          data-testid="secret-title-unlock"
          onClick={onSecretTitleClick}
          className={`${strings.gameTitle.length>13?'long':''} select-none cursor-pointer`}
        >
          {strings.gameTitle.split(' ').map((word,i)=><span key={i}>{word}</span>)}
        </h1>
        <div className="night-rule"><i/>✦<i/></div>
        <nav>
          <button
            data-start="true"
            onClick={() => {
              audioEngine.playStartChime();
              onStartNewGame();
            }}
          >
            <Play fill="currentColor" />
            {primaryLabel}
          </button>
          {hasSavedRun && onStartFreshGame && (
            <>
              <button
                data-testid="fresh-game-btn"
                onClick={() => resetDialog.current?.showModal()}
              >
                <Play />
                {strings.newGame}
              </button>
              <dialog
                ref={resetDialog}
                className="restart-dialog"
                aria-labelledby="reset-title"
                onKeyDown={(e) => e.stopPropagation()}
              >
                <h2 id="reset-title">{strings.newGame}?</h2>
                <p>
                  {language === 'ru'
                    ? `Текущая игра (день ${activeRunDay}) и прогресс открытых глав будут сброшены.`
                    : `Your current game (day ${activeRunDay}) and chapter progress will be reset.`}
                </p>
                <button onClick={() => resetDialog.current?.close()}>
                  {strings.backLabel}
                </button>
                <button
                  data-testid="confirm-fresh-game-btn"
                  onClick={() => {
                    resetDialog.current?.close();
                    audioEngine.playStartChime();
                    onStartFreshGame();
                  }}
                >
                  {strings.newGame}
                </button>
              </dialog>
            </>
          )}
          {onOpenChapters && (
            <button
              data-testid="title-chapters-btn"
              onClick={() => {
                audioEngine.playUiClick();
                onOpenChapters();
              }}
            >
              <BookOpen />
              {language==='ru'?'Главы':strings.expansionsTabLabel}
            </button>
          )}
          <button
            onClick={() => {
              audioEngine.playUiClick();
              onOpenSettings();
            }}
          >
            <Settings />
            {strings.settings}
          </button>
        </nav>
      </section>
      <button
        className="hint-toggle"
        data-testid="title-mode-choice"
        role="switch"
        aria-checked={preferredHintsEnabled}
        title={
          preferredHintsEnabled
            ? strings.guideModeDesc
            : strings.classicModeDesc
        }
        onClick={() => {
          audioEngine.playLeafRustle();
          onChangePreferredHints(!preferredHintsEnabled);
        }}
      >
        <i />
        {strings.hintsLabel}
      </button>
    <small className="release">V 2.0.0</small>
    </main>
  );
};
