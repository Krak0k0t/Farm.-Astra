import React from 'react';
import { formatInteractionGlyph, getContextualPromptText } from '../game/guidance';
import { UIStrings } from '../game/localization';
import { GameSimulationState, InputMode, WorldPromptData } from '../game/types';

interface WorldPromptProps {
  prompt: WorldPromptData;
  sim: GameSimulationState;
  strings: UIStrings;
  ru: boolean;
  isMobile: boolean;
  interactBinding: string;
  inputMode: InputMode;
  onTrigger?: () => void;
}

export const WorldPrompt: React.FC<WorldPromptProps> = React.memo(({
  prompt,
  sim,
  strings,
  ru,
  isMobile,
  interactBinding,
  inputMode,
  onTrigger,
}) => {
  if (!sim.hintsEnabled || !prompt.visible || !prompt.label) return null;

  const actionText = prompt.kind
    ? getContextualPromptText(prompt.kind, prompt.id, sim, strings, ru)
    : prompt.label;

  const glyph = formatInteractionGlyph(
    interactBinding,
    isMobile && inputMode !== 'gamepad' ? 'touch' : inputMode
  );

  return (
    <button
      type="button"
      data-testid="world-prompt"
      onClick={onTrigger}
      style={{
        left: `${prompt.screenX}px`,
        top: `${prompt.screenY}px`,
        transform: 'translate(-50%, -100%)',
      }}
      className="fixed z-15 pointer-events-auto cozy-parchment rounded-full px-2.5 py-1 flex items-center gap-1.5 shadow-sm transition-opacity duration-150"
    >
      <span className="font-hand text-xs sm:text-[13px] font-bold text-[#3d2b1f] whitespace-nowrap leading-none">
        {actionText}
      </span>
      {glyph && (
        <span
          data-testid={glyph.isGamepad ? 'prompt-gamepad-glyph' : 'prompt-key-glyph'}
          className={`inline-flex items-center justify-center min-w-[18px] h-[16px] px-1 font-display text-[10px] font-bold leading-none ${
            glyph.isGamepad
              ? 'rounded-full bg-[#7ea37a]/35 border border-[#51734d]/65 text-[#274225]'
              : 'rounded bg-[#e6c88a]/45 border border-[#8c6239]/55 text-[#3d2b1f]'
          }`}
        >
          {glyph.isGamepad ? `(${glyph.text})` : `[${glyph.text}]`}
        </span>
      )}
    </button>
  );
});
