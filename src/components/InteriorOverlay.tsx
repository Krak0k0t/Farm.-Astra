import React from 'react';
import { DoorOpen, Eye, Flame, HeartHandshake, Lock, Maximize2, Minimize2, Sparkles } from 'lucide-react';
import { InteriorSceneData, InteriorSpecialActionId } from '../game/interiors';
import { InteriorId, LanguageCode } from '../game/types';
import { isRussianFamily } from '../game/chapters';
import { audioEngine } from '../audio/AudioEngine';

const STAGE_LABEL_MAP: Record<'early' | 'mid' | 'late', { ru: string; en: string }> = {
  early: { ru: 'начало', en: 'early' },
  mid: { ru: 'середина', en: 'midway' },
  late: { ru: 'финал', en: 'late' },
};

interface InteriorOverlayProps {
  data: InteriorSceneData;
  language: LanguageCode;
  selectedItemId: string;
  feedbackText: string;
  day13MirrorLag?: boolean;
  isFullscreen?: boolean;
  fullscreenLabel?: string;
  onToggleFullscreen?: () => void;
  onSelectItem: (itemId: string) => void;
  onSpecialAction: (
    itemId: string,
    action: InteriorSpecialActionId
  ) => void;
  onSwitchToExteriorEndingB?: () => void;
  onExit: () => void;
}

export const InteriorOverlay: React.FC<InteriorOverlayProps> = React.memo(({
  data,
  language,
  selectedItemId,
  feedbackText,
  day13MirrorLag = false,
  isFullscreen = false,
  fullscreenLabel,
  onToggleFullscreen,
  onSelectItem,
  onSpecialAction,
  onSwitchToExteriorEndingB,
  onExit,
}) => {
  const ru = isRussianFamily(language);
  const selectedItem = data.items.find((i) => i.id === selectedItemId) ?? data.items[0];
  const exitLabel = ru ? 'Выйти на двор' : 'Step Outside';

  return (
    <div
      data-testid="interior-overlay"
      data-interior-id={data.id}
      className={`fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 transition-transform duration-150 ${
        day13MirrorLag ? 'translate-x-1 opacity-90' : ''
      }`}
    >
      {/* Top Bar: Room Header + Optional Host/Atmosphere Strip (Left) + Soft Exit / Lock (Right) */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex flex-col items-start gap-1.5 max-w-md">
          <div className="pointer-events-auto cozy-parchment rounded-xl px-3 py-2 w-full shadow-lg border border-[#b89763]/45">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#7a522d]">
              <Flame className="w-3.5 h-3.5 text-[#c27328]" />
              <span>{data.subtitle}</span>
              <span className="ml-auto tabular-nums opacity-75">
                {ru ? `Визит ${data.visitCount}` : `Visit #${data.visitCount}`}
              </span>
            </div>
            <h2 className="font-hand text-xl sm:text-2xl font-bold text-[#3d2b1f] leading-tight">
              {data.title}
            </h2>
            {data.isThirdVisitQuiet ? (
              <p className="text-[11px] italic text-[#6b4d37] mt-0.5">
                {ru
                  ? 'Тихий третий визит — в доме ничего не происходит.'
                  : 'Calm third visit — nothing uncanny stirs here.'}
              </p>
            ) : (
              <p className="text-[11px] text-[#7a5a42] mt-0.5">
                {ru
                  ? 'WASD — пройтись · E или клик — осмотреть'
                  : 'WASD — walk · E or click — inspect'}
              </p>
            )}
          </div>

          {(data.hostLine || data.dailyAtmosphereNote || data.exitLockReason) && (
            <div className="pointer-events-auto cozy-parchment rounded-lg px-3 py-1.5 max-w-sm shadow-md border border-[#b89763]/40">
              {data.hostName && (
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#8a4759] mb-0.5">
                  <HeartHandshake className="w-3 h-3" />
                  <span>{data.hostName}</span>
                </div>
              )}
              <p className="text-xs text-[#3d2b1f] leading-snug">
                {data.exitLockReason ?? data.hostLine ?? data.dailyAtmosphereNote}
              </p>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {data.exitOpen ? (
            <button
              type="button"
              data-testid="interior-exit-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playSoftDoorSfx(true);
                onExit();
              }}
              className="rounded-full px-5 py-2.5 cozy-parchment border border-[#a8824e] font-hand text-lg font-bold text-[#3d2b1f] shadow-md flex items-center gap-2 hover:bg-[#fcf5e6] active:scale-95 transition-all duration-150"
            >
              <DoorOpen className="w-4 h-4 text-[#7a522d]" />
              <span>{exitLabel}</span>
            </button>
          ) : (
            <div className="flex flex-col items-end gap-1.5">
              <div
                data-testid="cellar-locked-badge"
                className="rounded-full px-4 py-2 bg-[#4a2b1d]/95 text-[#fde8cc] border border-[#c9884f] font-hand text-base font-bold shadow-md flex items-center gap-2"
              >
                <Lock className="w-4 h-4 text-[#f5b46e]" />
                <span>{ru ? 'Дверь погреба закрыта' : 'Cellar Door Shut'}</span>
              </div>
              {onSwitchToExteriorEndingB && (
                <button
                  type="button"
                  onClick={onSwitchToExteriorEndingB}
                  className="rounded-full px-4 py-1.5 bg-[#f4dec0] text-[#3d2b1f] border border-[#b89763] text-xs font-semibold shadow"
                >
                  {ru ? 'Надеть готовый свитер' : 'Put On Finished Sweater'}
                </button>
              )}
            </div>
          )}

          {onToggleFullscreen && (
            <button
              type="button"
              data-testid="fullscreen-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playUiClick();
                onToggleFullscreen();
              }}
              className="cozy-brass-btn w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              aria-label={fullscreenLabel ?? (isFullscreen ? 'Exit Fullscreen' : 'Fullscreen')}
              title={fullscreenLabel ?? (isFullscreen ? 'Exit Fullscreen' : 'Fullscreen')}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Bottom Interactive Inspection Dock */}
      <div className="pointer-events-auto cozy-parchment rounded-xl p-2.5 sm:p-3 max-w-3xl w-full mx-auto shadow-xl border border-[#b89763]/50 space-y-2">
        {/* Item Chips Row */}
        <div className="flex flex-wrap gap-1.5">
          {data.items.map((item) => {
            const active = selectedItem?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`interior-item-${item.id}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playLeafRustle();
                  onSelectItem(item.id);
                }}
                className={`px-2.5 py-1 rounded-lg font-hand text-sm sm:text-base font-bold flex items-center gap-1.5 border transition-colors ${
                  active
                    ? 'bg-[#e6c999] border-[#7a522d] text-[#2e1e14] shadow-sm'
                    : 'bg-[#fbf4e6]/80 border-[#c9b086]/60 text-[#5e4432] hover:bg-[#f4e4c7]'
                }`}
              >
                <Eye className="w-3.5 h-3.5 opacity-75" />
                <span>{item.label}</span>
                {item.counterLabel && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded bg-[#7a522d]/15 text-[10px] font-mono text-[#5a3b22] tabular-nums">
                    {item.counterLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Object Detail Readout */}
        {selectedItem && (
          <div
            data-testid="interior-inspection-readout"
            className="rounded-lg bg-[#fcf7ed]/90 border border-[#cbb082]/60 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider font-semibold text-[#8c6239]">
                <span>{selectedItem.label}</span>
                <span>·</span>
                <span>{STAGE_LABEL_MAP[selectedItem.stage][ru ? 'ru' : 'en']}</span>
              </div>
              <p className="text-sm text-[#38261a] leading-relaxed">
                {selectedItem.description}
              </p>
              {feedbackText && (
                <p
                  data-testid="interior-action-feedback"
                  className="mt-1 rounded-md border-l-2 border-[#a86a28] bg-[#f4e2c2] px-2.5 py-1 text-xs sm:text-sm font-semibold text-[#3d2513] leading-snug"
                >
                  {feedbackText}
                </p>
              )}
            </div>

            {selectedItem.specialActionLabel && selectedItem.specialActionId && (
              <button
                type="button"
                data-testid={`interior-action-${selectedItem.specialActionId}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playUiClick();
                  onSpecialAction(selectedItem.id, selectedItem.specialActionId!);
                }}
                className="shrink-0 rounded-xl px-3.5 py-2 bg-[#edd5ae] hover:bg-[#e5c592] border border-[#9e7442] text-xs font-bold text-[#3d2b1f] flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{selectedItem.specialActionLabel}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

export function getInteriorHintLabel(id: InteriorId, lang: LanguageCode): string {
  const ru = isRussianFamily(lang);
  switch (id) {
    case 'hero_house':
      return ru ? 'Войти в дом Ро' : 'Enter Farmhouse';
    case 'mila_house':
      return ru ? 'Зайти к Миле' : "Enter Mila's Cottage";
    case 'pukhlya_house':
      return ru ? 'Дом деда Пухли' : "Enter Pukhlya's House";
    case 'cellar':
      return ru ? 'Спуститься в погреб' : 'Enter Cellar';
    case 'greenhouse':
      return ru ? 'Войти в теплицу' : 'Enter Greenhouse';
    case 'coop_interior':
      return ru ? 'Войти в курятник' : 'Enter Chicken Coop';
    case 'barn':
      return ru ? 'Войти в сарай' : 'Enter Barn';
    case 'third_house':
      return ru ? 'Войти в третий дом' : 'Enter Third House';
    case 'post_office':
      return ru ? 'Войти в почту' : 'Enter Post Office';
    case 'root_gallery':
      return ru ? 'Спуститься в Галерею корней' : 'Enter Root Gallery';
  }
}
