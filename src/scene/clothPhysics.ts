import * as THREE from 'three';

export interface VerletClothConfig {
  cols: number;
  rows: number;
  widthTop: number;
  widthBottom: number;
  length: number;
  damping: number;
  constraintIterations: number;
  gravity: number;
  anchorY: number;
  anchorZ: number;
  backBarrierZ: number;
  floorY: number;
}

export interface ClothStepInput {
  dt: number;
  elapsed: number;
  forwardSpeed: number; // +forward in Garr local Z, normalized-ish (0..8)
  verticalVel: number; // +up / -down Y velocity
  yawDelta: number; // radians turned this step
  isGrounded: boolean;
  isFlying: boolean;
  isSwimming: boolean;
  isFencing: boolean;
  windStrength?: number;
  winterGust?: number;
}

const DEFAULT_CLOAK_CONFIG: VerletClothConfig = {
  cols: 7,
  rows: 6,
  widthTop: 0.46,
  widthBottom: 0.72,
  length: 0.74,
  damping: 0.91,
  constraintIterations: 3,
  gravity: 8.8,
  anchorY: 0.435,
  anchorZ: -0.23,
  backBarrierZ: -0.305,
  floorY: -0.49,
};

/**
 * Pure decoupled Verlet integration cloth solver for Garr's woven meadow cloak.
 * Simulates in torsoPivot local space with zero heap allocations inside step()
 * so updates stay sub-0.05ms per frame on WebGL2 and software WebGL.
 */
export class VerletClothSolver {
  readonly cfg: VerletClothConfig;
  readonly count: number;
  readonly cur: Float32Array;
  readonly prev: Float32Array;
  readonly restX: Float32Array;
  readonly restY: Float32Array;
  readonly restZ: Float32Array;
  private readonly structPairs: Int32Array;
  private readonly structRest: Float32Array;
  private readonly structCount: number;
  lastApronFlutter = 0;
  lastBowTilt = 0;

  constructor(config: Partial<VerletClothConfig> = {}) {
    this.cfg = { ...DEFAULT_CLOAK_CONFIG, ...config };
    const { cols, rows, widthTop, widthBottom, length } = this.cfg;
    this.count = cols * rows;
    this.cur = new Float32Array(this.count * 3);
    this.prev = new Float32Array(this.count * 3);
    this.restX = new Float32Array(this.count);
    this.restY = new Float32Array(this.count);
    this.restZ = new Float32Array(this.count);

    // Build initial curved cape geometry wrapping behind Garr's shoulders & sweater back
    const { anchorY, anchorZ } = this.cfg;
    for (let r = 0; r < rows; r++) {
      const v = r / (rows - 1);
      const halfW = (widthTop + (widthBottom - widthTop) * v) * 0.5;
      const y = anchorY - v * length;
      for (let c = 0; c < cols; c++) {
        const u = (c / (cols - 1)) * 2 - 1; // -1..+1
        const x = u * halfW;
        // Wrap upper collar slightly around shoulders, drape smoothly backward
        const shoulderCurve = (1 - u * u) * -0.048;
        const z = anchorZ - v * 0.095 + shoulderCurve;
        const idx = r * cols + c;
        this.restX[idx] = x;
        this.restY[idx] = y;
        this.restZ[idx] = z;
        this.cur[idx * 3] = x;
        this.cur[idx * 3 + 1] = y;
        this.cur[idx * 3 + 2] = z;
        this.prev[idx * 3] = x;
        this.prev[idx * 3 + 1] = y;
        this.prev[idx * 3 + 2] = z;
      }
    }

    // Precompute structural + shear + bend constraints
    const pairs: number[] = [];
    const rests: number[] = [];
    const addPair = (a: number, b: number) => {
      const dx = this.restX[b] - this.restX[a];
      const dy = this.restY[b] - this.restY[a];
      const dz = this.restZ[b] - this.restZ[a];
      pairs.push(a, b);
      rests.push(Math.hypot(dx, dy, dz));
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (c + 1 < cols) addPair(idx, idx + 1);
        if (r + 1 < rows) addPair(idx, idx + cols);
        if (c + 1 < cols && r + 1 < rows) addPair(idx, idx + cols + 1);
        if (c - 1 >= 0 && r + 1 < rows) addPair(idx, idx + cols - 1);
        // Subtle vertical bend stiffness to preserve woven wool drape
        if (r + 2 < rows) addPair(idx, idx + cols * 2);
      }
    }

    this.structCount = rests.length;
    this.structPairs = Int32Array.from(pairs);
    this.structRest = Float32Array.from(rests);
  }

  step(input: ClothStepInput): void {
    if (input.dt <= 0) return;
    const dt = Math.min(Math.max(input.dt, 0.0001), 0.035);
    const dt2 = dt * dt;
    const { cols, rows, damping, gravity, constraintIterations } = this.cfg;
    const windAmp = Math.max(0.2, Math.min(2.6, input.windStrength ?? 1.0));
    const winterGust = Math.max(0, Math.min(1.5, input.winterGust ?? 0));

    // Inertia & aerodynamic forces in local torso space (+Z is character forward, -Z is behind cloak)
    const backwardDrag = -Math.max(0, input.forwardSpeed) * (input.isSwimming ? 1.55 : 2.15);
    const flightLift = input.isFlying ? 4.8 : input.isSwimming ? 5.9 : 0;
    const verticalLift = -input.verticalVel * 1.45;
    const angularRate = dt > 0.0001 ? Math.max(-9, Math.min(9, input.yawDelta / dt)) : 0;
    const lateralWhip = -angularRate * 1.18;
    const swirlFlare = -Math.abs(angularRate) * 0.36;
    const lungeKick = input.isFencing ? -3.4 : 0;
    const activeDamping = Math.pow(input.isSwimming ? Math.min(damping, 0.85) : damping, dt * 60);

    // Zero-GC apron & ribbon follow-through scalar for playable Mila costume
    const speedNorm = Math.min(1, Math.max(0, input.forwardSpeed) / 7.5);
    this.lastApronFlutter =
      speedNorm * 0.095 +
      Math.sin(input.elapsed * 3.8) * (0.015 + windAmp * 0.012 + winterGust * 0.018);
    this.lastBowTilt += (1 - Math.exp(-dt * 12)) * (
      -0.06 - speedNorm * 0.14 - winterGust * 0.05 + Math.cos(input.elapsed * 2.9) * 0.025 - angularRate * 0.009 - this.lastBowTilt);

    // 1. Verlet Integration on unpinned vertices (row >= 1)
    for (let r = 1; r < rows; r++) {
      const depthNorm = r / (rows - 1);
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const i3 = i * 3;
        const rawCx = this.cur[i3];
        const rawCy = this.cur[i3 + 1];
        const rawCz = this.cur[i3 + 2];
        const cx = Number.isFinite(rawCx) ? rawCx : this.restX[i];
        const cy = Number.isFinite(rawCy) ? rawCy : this.restY[i];
        const cz = Number.isFinite(rawCz) ? rawCz : this.restZ[i];

        const vx = (cx - (Number.isFinite(this.prev[i3]) ? this.prev[i3] : cx)) * activeDamping;
        const vy = (cy - (Number.isFinite(this.prev[i3 + 1]) ? this.prev[i3 + 1] : cy)) * activeDamping;
        const vz = (cz - (Number.isFinite(this.prev[i3 + 2]) ? this.prev[i3 + 2] : cz)) * activeDamping;

        this.prev[i3] = cx;
        this.prev[i3 + 1] = cy;
        this.prev[i3 + 2] = cz;

        // Traveling wind ripple wave across meadow breeze + winter gust eddies + swimming water ripple
        const uNorm = c / (cols - 1) - 0.5;
        const wave = Math.sin(input.elapsed * 3.1 + c * 0.72 - r * 0.85);
        const crossGust = Math.cos(input.elapsed * 2.2 + c * 0.55 + r * 0.4);
        const winterEddy =
          winterGust > 0
            ? Math.sin(input.elapsed * 4.4 + r * 0.9 - c * 0.6) * winterGust * 1.45
            : 0;
        const swimBuoyancy = input.isSwimming ? Math.sin(input.elapsed * 3.6 + c * 0.6) * 1.15 * depthNorm : 0;
        const fx =
          (crossGust * 0.95 * windAmp + winterEddy + lateralWhip + angularRate * uNorm * 0.85) * depthNorm +
          (input.isFlying ? uNorm * 3.4 : 0);
        const fy = -gravity + flightLift + swimBuoyancy + verticalLift * (0.5 + depthNorm * 0.6);
        const fz =
          backwardDrag * (0.65 + depthNorm * 0.6) +
          swirlFlare * depthNorm +
          lungeKick * depthNorm +
          (-0.75 + wave * (1.15 * windAmp + winterGust * 0.45)) * (0.4 + depthNorm * 0.8);

        this.cur[i3] = cx + vx + fx * dt2;
        this.cur[i3 + 1] = cy + vy + fy * dt2;
        this.cur[i3 + 2] = cz + vz + fz * dt2;
      }
    }

    // 2. Pin upper collar row + satisfy structural constraints + push out of sweater back
    for (let iter = 0; iter < constraintIterations; iter++) {
      for (let c = 0; c < cols; c++) {
        const i3 = c * 3;
        this.cur[i3] = this.restX[c];
        this.cur[i3 + 1] = this.restY[c];
        this.cur[i3 + 2] = this.restZ[c];
      }

      for (let s = 0; s < this.structCount; s++) {
        const a = this.structPairs[s * 2];
        const b = this.structPairs[s * 2 + 1];
        const rest = this.structRest[s];
        const a3 = a * 3;
        const b3 = b * 3;

        const dx = this.cur[b3] - this.cur[a3];
        const dy = this.cur[b3 + 1] - this.cur[a3 + 1];
        const dz = this.cur[b3 + 2] - this.cur[a3 + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.0001;
        const diff = (dist - rest) / dist;

        const pinA = a < cols;
        const pinB = b < cols;
        if (pinA && pinB) continue;
        if (pinA) {
          this.cur[b3] -= dx * diff;
          this.cur[b3 + 1] -= dy * diff;
          this.cur[b3 + 2] -= dz * diff;
        } else if (pinB) {
          this.cur[a3] += dx * diff;
          this.cur[a3 + 1] += dy * diff;
          this.cur[a3 + 2] += dz * diff;
        } else {
          const half = diff * 0.5;
          this.cur[a3] += dx * half;
          this.cur[a3 + 1] += dy * half;
          this.cur[a3 + 2] += dz * half;
          this.cur[b3] -= dx * half;
          this.cur[b3 + 1] -= dy * half;
          this.cur[b3 + 2] -= dz * half;
        }
      }

      // Soft back/torso clearance barrier so wool cape never clips into sweater or backpack/satchel
      for (let r = 1; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const i3 = idx * 3;
          const px = this.cur[i3];
          const py = this.cur[i3 + 1];
          const pz = this.cur[i3 + 2];

          // Sweater torso clearance barrier so wool cape never clips into torso or satchel
          const upperBarrier = this.cfg.backBarrierZ;
          const lowerBarrier = upperBarrier + 0.05;
          const backBarrierZ = py > -0.04 ? upperBarrier + Math.abs(px) * 0.14 : lowerBarrier;
          if (pz > backBarrierZ) {
            this.cur[i3 + 2] = backBarrierZ;
          }
          // Floor safety barrier
          if (py < this.cfg.floorY) {
            this.cur[i3 + 1] = this.cfg.floorY;
          }
        }
      }
    }
  }

  /**
   * Builds an indexed BufferGeometry matching the Verlet grid layout (zero runtime allocations afterward).
   */
  createGeometry(): THREE.BufferGeometry {
    const { cols, rows } = this.cfg;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(this.cur);
    const uvs = new Float32Array(this.count * 2);
    const indices: number[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        uvs[idx * 2] = c / (cols - 1);
        uvs[idx * 2 + 1] = 1 - r / (rows - 1);
        if (r + 1 < rows && c + 1 < cols) {
          const a = idx;
          const b = idx + 1;
          const d = idx + cols;
          const e = idx + cols + 1;
          indices.push(a, d, b);
          indices.push(b, d, e);
        }
      }
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Copies updated Verlet positions into active cloak BufferGeometry & refreshes shading normals.
   */
  syncGeometry(geo: THREE.BufferGeometry, skipNormals = false): void {
    const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr) return;
    const arr = posAttr.array as Float32Array;
    if (arr.length === this.cur.length) {
      arr.set(this.cur);
      // High frequency wool folds are visual only and never feed energy into the solver.
      const {cols,rows}=this.cfg;
      if(cols>=24)for(let i=cols;i<this.count;i++){
        const u=(i%cols)/(cols-1),v=Math.floor(i/cols)/(rows-1);
        arr[i*3+2]+=(.008+v*.023)*Math.sin(35*u+Math.sin(v*4+u*3)*.58)+.006*Math.cos(57*u);
        arr[i*3+1]+=v*v*(.024*Math.cos(14*u)+.01*Math.sin(42*u));
      }
      posAttr.needsUpdate = true;
      if (!skipNormals) {
        geo.computeVertexNormals();
      }
    }
  }
}
