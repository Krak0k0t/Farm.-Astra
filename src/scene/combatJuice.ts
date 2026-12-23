export interface HitStopStepResult {
  simDt: number;
  hitStopActive: boolean;
  hitStopRemaining: number;
  flashAlpha: number;
}

/**
 * Tactile Hit-Stop controller: freezes simulation `simDt` for 50–100 ms on weighty
 * hits / parries so impacts land crisply while camera shake, HUD, and hit-flash
 * keep running cleanly on `realDt`.
 */
export class HitStopController {
  private remainingSec = 0;
  private totalSec = 0.075;

  trigger(durationMs = 75): void {
    // Clamp strictly into 50..100 ms per specification
    const clampedSec = Math.max(0.05, Math.min(0.1, durationMs / 1000));
    this.remainingSec = Math.max(this.remainingSec, clampedSec);
    this.totalSec = this.remainingSec;
  }

  step(realDt: number, out?: HitStopStepResult): HitStopStepResult {
    const dt = Math.max(0, realDt);
    let simDt = dt;
    let hitStopActive = false;
    let hitStopRemaining = 0;
    let flashAlpha = 0;

    if (this.remainingSec > 0) {
      if (dt < this.remainingSec) {
        this.remainingSec -= dt;
        simDt = 0;
        hitStopActive = true;
        hitStopRemaining = this.remainingSec;
        flashAlpha = Math.max(0, Math.min(1, this.remainingSec / (this.totalSec || 0.075)));
      } else {
        simDt = dt - this.remainingSec;
        this.remainingSec = 0;
      }
    }

    if (out) {
      out.simDt = simDt;
      out.hitStopActive = hitStopActive;
      out.hitStopRemaining = hitStopRemaining;
      out.flashAlpha = flashAlpha;
      return out;
    }
    return { simDt, hitStopActive, hitStopRemaining, flashAlpha };
  }

  isActive(): boolean {
    return this.remainingSec > 0;
  }

  reset(): void {
    this.remainingSec = 0;
    this.totalSec = 0.075;
  }
}

export interface CameraShakeOffset {
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  rotZ: number;
  pitchX: number;
  active: boolean;
}

/**
 * Decaying Trauma-based Camera Shake rig (`trauma * trauma`) with optional directional recoil bias.
 * Respects `reducedShake` accessibility option cleanly and outputs bounded offsets
 * to apply right before render and undo prior to OrbitControls next frame.
 */
export class CameraShakeRig {
  trauma = 0;
  private dirBiasX = 0;
  private dirBiasZ = 0;

  addTrauma(amount: number): void {
    this.trauma = Math.max(0, Math.min(1, this.trauma + Math.max(0, amount)));
  }

  addDirectionalTrauma(amount: number, dirX: number, dirZ: number): void {
    this.addTrauma(amount);
    const len = Math.hypot(dirX, dirZ);
    if (len > 0.0001) {
      const k = Math.max(0, Math.min(1, amount));
      this.dirBiasX = Math.max(-1, Math.min(1, this.dirBiasX + (dirX / len) * k));
      this.dirBiasZ = Math.max(-1, Math.min(1, this.dirBiasZ + (dirZ / len) * k));
    }
  }

  step(realDt: number, elapsed: number, reducedShake = false, out?: CameraShakeOffset): CameraShakeOffset {
    const dt = Math.max(0, realDt);
    let offsetX = 0;
    let offsetY = 0;
    let offsetZ = 0;
    let rotZ = 0;
    let pitchX = 0;
    let active = false;

    if (this.trauma <= 0.001) {
      this.trauma = 0;
      this.dirBiasX = 0;
      this.dirBiasZ = 0;
    } else {
      const sq = this.trauma * this.trauma;
      const posAmp = reducedShake ? 0.045 : 0.24;
      const rotAmp = reducedShake ? 0.005 : 0.024;
      const biasAmp = reducedShake ? 0.025 : 0.14;

      // Multi-harmonic shake avoids harsh uniform jitter and settles organically
      offsetX =
        (Math.sin(elapsed * 53.1) * 0.65 + Math.cos(elapsed * 89.3) * 0.35) * sq * posAmp +
        this.dirBiasX * this.trauma * biasAmp;
      offsetY = (Math.cos(elapsed * 61.7) * 0.7 + Math.sin(elapsed * 97.1) * 0.3) * sq * posAmp;
      offsetZ =
        Math.sin(elapsed * 47.9) * sq * posAmp * 0.45 +
        this.dirBiasZ * this.trauma * biasAmp;
      rotZ = Math.sin(elapsed * 71.3) * sq * rotAmp;
      pitchX = Math.cos(elapsed * 67.4) * sq * rotAmp * 0.6;
      active = true;

      this.trauma = Math.max(0, this.trauma - dt * 2.1);
      const biasDecay = Math.exp(-dt * 6.5);
      this.dirBiasX *= biasDecay;
      this.dirBiasZ *= biasDecay;
    }

    if (out) {
      out.offsetX = offsetX;
      out.offsetY = offsetY;
      out.offsetZ = offsetZ;
      out.rotZ = rotZ;
      out.pitchX = pitchX;
      out.active = active;
      return out;
    }
    return { offsetX, offsetY, offsetZ, rotZ, pitchX, active };
  }

  reset(): void {
    this.trauma = 0;
    this.dirBiasX = 0;
    this.dirBiasZ = 0;
  }
}

export interface ParryEvaluation {
  isParry: boolean;
  hitStopMs: number;
  trauma: number;
}

/**
 * Evaluates whether a fencing strike lands inside a sparring target's active swing telegraph
 * or live counter-rebound window to award a crisp Perfect Parry (95 ms HitStop + 0.72 trauma).
 */
export function evaluateParryWindow(
  telegraphSin: number,
  targetWobbleVel: number,
  isMeleeLunge: boolean
): ParryEvaluation {
  if (isMeleeLunge && (telegraphSin >= 0.6 || Math.abs(targetWobbleVel) >= 2.1)) {
    return { isParry: true, hitStopMs: 95, trauma: 0.72 };
  }
  return { isParry: false, hitStopMs: 72, trauma: 0.48 };
}

