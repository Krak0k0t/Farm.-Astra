/// <reference types="vite/client" />
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { createProceduralTextures, ProceduralTextureSet } from './textures';

export type LoadingStagePhase = 'cache' | 'ktx2' | 'scene' | 'shaders' | 'ready';

export interface AssetLoadProgress {
  loaded: number;
  total: number;
  percent: number;
  phase: LoadingStagePhase;
  stageLabel: string;
}

/**
 * Deterministic loading progress tracker emitting clamped 0..100 milestones
 * across texture cache hydration, optional KTX2/Basis setup, world assembly, and shader compilation.
 */
export class AssetProgressTracker {
  private readonly total: number;
  private loaded = 0;
  private readonly onUpdate?: (progress: AssetLoadProgress) => void;

  constructor(totalSteps: number, onUpdate?: (progress: AssetLoadProgress) => void) {
    this.total = Math.max(1, totalSteps);
    this.onUpdate = onUpdate;
  }

  advance(phase: LoadingStagePhase, stageLabel: string, steps = 1): AssetLoadProgress {
    this.loaded = Math.min(this.total, this.loaded + steps);
    const percent = Math.round((this.loaded / this.total) * 100);
    const payload: AssetLoadProgress = {
      loaded: this.loaded,
      total: this.total,
      percent,
      phase,
      stageLabel,
    };
    this.onUpdate?.(payload);
    return payload;
  }

  complete(stageLabel = 'Ready'): AssetLoadProgress {
    this.loaded = this.total;
    const payload: AssetLoadProgress = {
      loaded: this.total,
      total: this.total,
      percent: 100,
      phase: 'ready',
      stageLabel,
    };
    this.onUpdate?.(payload);
    return payload;
  }
}

export interface CachedTextureEntry {
  bitmap: ImageBitmap | null;
  colorSpace: string;
  repeatX: number;
  repeatY: number;
}

/**
 * Module-level procedural texture cache preventing redundant CanvasTexture synthesis
 * when remounting the WebGL scene or adjusting anisotropy settings.
 */
export class ProceduralTextureCache {
  private readonly entries = new Map<string, CachedTextureEntry>();
  private baseSet: ProceduralTextureSet | null = null;
  private hits = 0;
  private misses = 0;
  private warmupIdleId: number | null = null;
  private warmupTimerId: ReturnType<typeof setTimeout> | null = null;

  getStats(): { size: number; hits: number; misses: number; bitmapCount: number } {
    let bitmapCount = 0;
    for (const entry of this.entries.values()) {
      if (entry.bitmap) bitmapCount++;
    }
    return { size: this.entries.size, hits: this.hits, misses: this.misses, bitmapCount };
  }

  has(key: string): boolean {
    return this.entries.has(key);
  }

  setEntry(key: string, entry: CachedTextureEntry): void {
    const old = this.entries.get(key)?.bitmap;
    if (old && old !== entry.bitmap) old.close();
    this.entries.set(key, entry);
  }

  acquireProceduralSetSync(maxAnisotropy: number): {
    textures: ProceduralTextureSet;
    fromCache: boolean;
  } {
    if (this.baseSet && this.entries.size > 0) {
      this.hits++;
      const keys = Object.keys(this.baseSet) as (keyof ProceduralTextureSet)[];
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const tex = this.baseSet[k];
        const targetAniso = k === 'contactShadow' || k === 'warmSpillAlpha' ? 1 : maxAnisotropy;
        if (tex && tex.anisotropy !== targetAniso) {
          tex.anisotropy = targetAniso;
          tex.needsUpdate = true;
        }
      }
      return { textures: this.baseSet, fromCache: true };
    }
    this.misses++;
    const generated = createProceduralTextures(maxAnisotropy);
    this.baseSet = generated;

    const keys = Object.keys(generated) as (keyof ProceduralTextureSet)[];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const tex = generated[k];
      tex.userData = { ...(tex.userData ?? {}), sharedResource: true };
      this.entries.set(String(k), {
        bitmap: null,
        colorSpace: tex.colorSpace,
        repeatX: tex.repeat.x,
        repeatY: tex.repeat.y,
      });
    }
    this.scheduleCharacterBitmapWarmup(generated);
    return { textures: generated, fromCache: false };
  }

  private scheduleCharacterBitmapWarmup(set: ProceduralTextureSet): void {
    if (typeof createImageBitmap !== 'function') return;
    const warmKeys: (keyof ProceduralTextureSet)[] = [
      'skinColor',
      'heroIrisColor',
      'eyeIrisColor',
      'knittedCableNormal',
      'milaGinghamColor',
    ];
    const runWarmup = () => {
      this.warmupIdleId = null;
      this.warmupTimerId = null;
      if (this.baseSet !== set) return;
      for (let i = 0; i < warmKeys.length; i++) {
        const k = warmKeys[i];
        const tex = set[k];
        const entry = this.entries.get(String(k));
        const img = tex?.image as HTMLCanvasElement | undefined;
        if (!entry || entry.bitmap || !img) continue;
        createImageBitmap(img)
          .then((bmp) => {
            const cur = this.entries.get(String(k));
            if (this.baseSet === set && cur && !cur.bitmap) {
              cur.bitmap = bmp;
            } else {
              bmp.close?.();
            }
          })
          .catch(() => {
            // Optional browser ImageBitmap warmup — safe to ignore if unsupported
          });
      }
    };
    if (typeof requestIdleCallback === 'function') {
      this.warmupIdleId = requestIdleCallback(runWarmup, { timeout: 600 });
    } else if (typeof setTimeout === 'function') {
      this.warmupTimerId = setTimeout(runWarmup, 40);
    }
  }

  clear(): void {
    if (this.warmupIdleId !== null && typeof cancelIdleCallback === 'function') {
      cancelIdleCallback(this.warmupIdleId);
      this.warmupIdleId = null;
    }
    if (this.warmupTimerId !== null) {
      clearTimeout(this.warmupTimerId);
      this.warmupTimerId = null;
    }
    for (const entry of this.entries.values()) {
      entry.bitmap?.close?.();
    }
    this.entries.clear();
    this.baseSet = null;
  }
}

export const sharedTextureCache = new ProceduralTextureCache();

export interface Ktx2PipelineHandle {
  loader: KTX2Loader | null;
  supported: boolean;
  loadOptionalTexture: (url: string, isColor?: boolean) => Promise<THREE.CompressedTexture | null>;
  dispose: () => void;
}

/**
 * Configures Basis Universal KTX2Loader lazily for compressed GPU textures (ASTC / BC7 / ETC2).
 * Only initializes KTX2Loader and fetches `.ktx2` files when explicitly requested so boot and offline
 * builds pay zero overhead and produce zero stray 404 console errors.
 */
export function createKtx2Pipeline(
  renderer: THREE.WebGLRenderer,
  transcoderBasePath?: string
): Ktx2PipelineHandle {
  const configuredPath =
    transcoderBasePath ??
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_KTX2_TRANSCODER_PATH) ??
    '/basis/';

  const hasCompressedExt =
    typeof renderer.extensions?.has === 'function' &&
    Boolean(
      renderer.extensions.has('WEBGL_compressed_texture_astc') ||
        renderer.extensions.has('EXT_texture_compression_bptc') ||
        renderer.extensions.has('WEBGL_compressed_texture_etc') ||
        renderer.extensions.has('WEBGL_compressed_texture_s3tc')
    );

  let loader: KTX2Loader | null = null;
  let initAttempted = false;

  const ensureLoader = (): KTX2Loader | null => {
    if (initAttempted) return loader;
    initAttempted = true;
    try {
      loader = new KTX2Loader();
      loader.setTranscoderPath(String(configuredPath));
      loader.detectSupport(renderer);
      return loader;
    } catch {
      loader?.dispose();
      loader = null;
      return null;
    }
  };

  return {
    get loader() {
      return loader;
    },
    supported: hasCompressedExt,
    async loadOptionalTexture(url: string, isColor = true): Promise<THREE.CompressedTexture | null> {
      if (!url) return null;
      const activeLoader = ensureLoader();
      if (!activeLoader) return null;
      try {
        const tex = await activeLoader.loadAsync(url);
        tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.needsUpdate = true;
        return tex;
      } catch {
        return null;
      }
    },
    dispose() {
      loader?.dispose();
      loader = null;
    },
  };
}
