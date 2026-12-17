import Matter from 'matter-js';
import { HELMET_TIERS, MAX_DROP_TIER, SUPREME_FINISHER_POINTS } from './helmets';
import type { LevelConfig, LevelObstacleSpec } from './levels';

export const ARENA_WIDTH = 420;
export const ARENA_HEIGHT = 590;
export const DANGER_LINE_Y = 88;
export const SPAWN_Y = 42;
export const WALL_VISUAL_INSET = 6;

const WALL_THICKNESS = 80;
const FIXED_STEP_MS = 1000 / 60;
const DANGER_LIMIT_SEC = 2.2;
const COMBO_WINDOW_SEC = 1.45;
const DROP_COOLDOWN_SEC = 0.42;

export interface HelmetEntity {
  body: Matter.Body;
  tier: number;
  /** Offset from body.position to geometric sprite center in local unrotated coordinates */
  spriteOffsetY: number;
  /** Spawn/merge pop-in scale progress (0 -> 1) */
  popAge: number;
  /** Seconds since spawned (used for drop grace & danger detection) */
  age: number;
  /** True once this helmet has touched anything or dropped safely below danger line */
  activeForDanger: boolean;
  /** Golden Henshin aura remaining seconds (on newly merged helmets) */
  glowSec: number;
  /** Frozen/sealed helmets do not merge until thawed by a nearby merge shockwave */
  frozen: boolean;
}

export interface MergeEvent {
  x: number;
  y: number;
  fromTier: number;
  toTier: number | null; // null = Double AkaRed Supreme Finisher!
  points: number;
  combo: number;
  isNewUnlock: boolean;
}

export interface BounceEvent {
  intensity: number;
}

export interface PhysicsCallbacks {
  onMerge: (ev: MergeEvent) => void;
  onBounce: (ev: BounceEvent) => void;
  onUnfreeze?: (x: number, y: number) => void;
  onAutoDrop?: () => void;
  onStateChange: () => void;
  onGameOver: () => void;
  onLevelComplete?: (won: boolean, reason: string) => void;
}

interface QueuedMerge {
  bodyA: Matter.Body;
  bodyB: Matter.Body;
  tier: number;
}

export class SuikaPhysics {
  readonly engine: Matter.Engine;
  readonly entities = new Map<number, HelmetEntity>();
  readonly obstacleEntries: Array<{ body: Matter.Body; spec: LevelObstacleSpec }> = [];

  level: LevelConfig | null = null;
  dangerLineY = DANGER_LINE_Y;
  totalTimeLeft: number | null = null;
  moveTimeLeft: number | null = null;
  dropsUsed = 0;
  forgedCounts: Record<number, number> = {};
  comboHitsAtLeast = 0;
  unfrozenCount = 0;
  levelFinished = false;

  score = 0;
  mergesCount = 0;
  comboCount = 0;
  bestSessionCombo = 0;
  maxSessionTier = 0;
  currentTier = 0;
  nextTier = 0;
  aimX = ARENA_WIDTH / 2;
  dropCooldown = 0;
  dangerTimer = 0;
  hadDangerWarning = false;
  isGameOver = false;

  private comboTimer = 0;
  private accumulatorMs = 0;
  private pendingMerges: QueuedMerge[] = [];
  private dropBag: number[] = [];
  private levelRng: (() => number) | null = null;
  private callbacks: PhysicsCallbacks;
  private unlockedSet: Set<number>;

  constructor(callbacks: PhysicsCallbacks, unlockedTiers: number[]) {
    this.callbacks = callbacks;
    this.unlockedSet = new Set(unlockedTiers);

    this.engine = Matter.Engine.create({
      gravity: { x: 0, y: 1.42, scale: 0.001 },
      positionIterations: 10,
      velocityIterations: 8,
      constraintIterations: 3,
    });

    this.createArenaWalls();
    this.bindCollisions();
    this.reset(unlockedTiers);
  }

  private createArenaWalls(): void {
    const wallOpts: Matter.IBodyDefinition = {
      isStatic: true,
      friction: 0.45,
      restitution: 0.15,
      label: 'wall',
    };

    const leftWall = Matter.Bodies.rectangle(
      WALL_VISUAL_INSET - WALL_THICKNESS / 2,
      ARENA_HEIGHT / 2,
      WALL_THICKNESS,
      ARENA_HEIGHT + 240,
      wallOpts
    );
    const rightWall = Matter.Bodies.rectangle(
      ARENA_WIDTH - WALL_VISUAL_INSET + WALL_THICKNESS / 2,
      ARENA_HEIGHT / 2,
      WALL_THICKNESS,
      ARENA_HEIGHT + 240,
      wallOpts
    );
    const floor = Matter.Bodies.rectangle(
      ARENA_WIDTH / 2,
      ARENA_HEIGHT - WALL_VISUAL_INSET + WALL_THICKNESS / 2,
      ARENA_WIDTH + 160,
      WALL_THICKNESS,
      { ...wallOpts, label: 'floor' }
    );

    Matter.Composite.add(this.engine.world, [leftWall, rightWall, floor]);
  }

  private bindCollisions(): void {
    Matter.Events.on(this.engine, 'collisionStart', (event) => {
      if (this.isGameOver) return;

      for (const pair of event.pairs) {
        const parentA = pair.bodyA.parent;
        const parentB = pair.bodyB.parent;
        if (parentA === parentB) continue;

        const entA = this.entities.get(parentA.id);
        const entB = this.entities.get(parentB.id);

        if (entA && entA.age > 0.14) entA.activeForDanger = true;
        if (entB && entB.age > 0.14) entB.activeForDanger = true;

        if (entA && entB && entA.tier === entB.tier && !entA.frozen && !entB.frozen) {
          this.pendingMerges.push({
            bodyA: parentA,
            bodyB: parentB,
            tier: entA.tier,
          });
        } else if (entA || entB) {
          const speedA = Math.hypot(parentA.velocity.x, parentA.velocity.y);
          const speedB = Math.hypot(parentB.velocity.x, parentB.velocity.y);
          const impact = speedA + speedB;
          if (impact > 2.2) {
            this.callbacks.onBounce({ intensity: impact });
          }
        }
      }
    });
  }

  reset(unlockedTiers?: number[], level: LevelConfig | null = this.level): void {
    if (unlockedTiers) {
      this.unlockedSet = new Set(unlockedTiers);
    }
    this.level = level;

    for (const ent of this.entities.values()) {
      Matter.Composite.remove(this.engine.world, ent.body);
    }
    this.entities.clear();

    for (const obs of this.obstacleEntries) {
      Matter.Composite.remove(this.engine.world, obs.body);
    }
    this.obstacleEntries.length = 0;

    this.pendingMerges = [];

    this.dangerLineY = level?.dangerLineY ?? DANGER_LINE_Y;
    this.engine.gravity.y = level?.gravityScale ?? 1.42;
    this.totalTimeLeft = level?.totalSeconds ?? null;
    this.moveTimeLeft = level?.moveSeconds ?? null;
    this.dropsUsed = 0;
    this.forgedCounts = {};
    this.comboHitsAtLeast = 0;
    this.unfrozenCount = 0;
    this.levelFinished = false;

    this.score = 0;
    this.mergesCount = 0;
    this.comboCount = 0;
    this.bestSessionCombo = 0;
    this.maxSessionTier = 0;
    this.comboTimer = 0;
    this.dropCooldown = 0;
    this.dangerTimer = 0;
    this.hadDangerWarning = false;
    this.accumulatorMs = 0;
    this.isGameOver = false;
    this.dropBag = [];
    this.levelRng = level ? this.createSeededRng(level.id * 9973 + 131) : null;

    if (level?.obstacles) {
      for (const spec of level.obstacles) {
        this.spawnObstacle(spec);
      }
    }

    if (level?.initialHelmets) {
      for (const h of level.initialHelmets) {
        const ent = this.spawnHelmet(h.tier, h.x, h.y, false, Boolean(h.frozen));
        ent.activeForDanger = true;
        ent.popAge = 1;
      }
    }

    this.currentTier = this.rollDropTier();
    this.nextTier = this.rollDropTier();
    this.aimX = ARENA_WIDTH / 2;
    this.clampAimX();
    this.callbacks.onStateChange();
  }

  private spawnObstacle(spec: LevelObstacleSpec): void {
    const angleRad = ((spec.angleDeg ?? 0) * Math.PI) / 180;
    const opts: Matter.IBodyDefinition = {
      isStatic: true,
      friction: 0.4,
      restitution: 0.25,
      angle: angleRad,
      label: 'obstacle',
    };

    let body: Matter.Body;
    if (spec.kind === 'circle') {
      body = Matter.Bodies.circle(spec.x, spec.y, spec.w / 2, opts);
    } else if (spec.kind === 'triangle') {
      const hw = spec.w / 2;
      const hh = spec.h / 2;
      body = Matter.Bodies.fromVertices(
        spec.x,
        spec.y,
        [[
          { x: 0, y: -hh },
          { x: hw, y: hh },
          { x: -hw, y: hh },
        ]],
        opts
      );
    } else {
      body = Matter.Bodies.rectangle(spec.x, spec.y, spec.w, spec.h, opts);
    }

    Matter.Composite.add(this.engine.world, body);
    this.obstacleEntries.push({ body, spec });
  }

  private createSeededRng(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  private refillDropBag(): void {
    const rng = this.levelRng ?? Math.random;
    const basePool =
      this.level?.dropPool && this.level.dropPool.length > 0
        ? [...this.level.dropPool, ...this.level.dropPool]
        : [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 4];

    for (let i = basePool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = basePool[i];
      basePool[i] = basePool[j];
      basePool[j] = tmp;
    }
    this.dropBag = basePool;
  }

  private rollDropTier(): number {
    if (this.level) {
      if (this.dropBag.length === 0) {
        this.refillDropBag();
      }
      return this.dropBag.pop() ?? 0;
    }
    // Weighted slightly toward smaller tiers, matching classic Suika cadence
    const weights = [30, 26, 20, 14, 10];
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i <= MAX_DROP_TIER; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  }

  getClampedX(x: number, tier: number): number {
    const spec = HELMET_TIERS[tier];
    const halfW = spec.width / 2 + 2;
    const minX = WALL_VISUAL_INSET + halfW;
    const maxX = ARENA_WIDTH - WALL_VISUAL_INSET - halfW;
    return Math.max(minX, Math.min(maxX, x));
  }

  setAimX(x: number): void {
    this.aimX = this.getClampedX(x, this.currentTier);
  }

  private clampAimX(): void {
    this.aimX = this.getClampedX(this.aimX, this.currentTier);
  }

  canDrop(): boolean {
    return !this.isGameOver && this.dropCooldown <= 0;
  }

  dropCurrent(): boolean {
    if (!this.canDrop()) return false;

    const dropX = this.getClampedX(this.aimX, this.currentTier);
    const ent = this.spawnHelmet(this.currentTier, dropX, SPAWN_Y, false);
    // Tiny zero-bias settle downward velocity for crisp response
    Matter.Body.setVelocity(ent.body, { x: 0, y: 0.8 });

    this.dropsUsed += 1;
    if (this.level?.moveSeconds) {
      this.moveTimeLeft = this.level.moveSeconds;
    }

    if (this.currentTier > this.maxSessionTier) {
      this.maxSessionTier = this.currentTier;
    }

    this.currentTier = this.nextTier;
    this.nextTier = this.rollDropTier();
    this.clampAimX();
    this.dropCooldown = DROP_COOLDOWN_SEC;
    this.callbacks.onStateChange();
    return true;
  }

  /**
   * Builds a smooth multi-circle compound Matter.js body tailored to the helmet silhouette:
   * uses per-variant `colliderCircles` for winged/spiky visors (e.g. Shinken Blue/Gold, Go-On Silver)
   * or the default 2-circle dome + tapered chin for oval helmets.
   */
  private spawnHelmet(
    tier: number,
    x: number,
    y: number,
    isMerged: boolean,
    frozen = false
  ): HelmetEntity {
    const spec = HELMET_TIERS[tier];
    const sharedPartOpts: Matter.IBodyDefinition = {
      restitution: 0.18,
      friction: 0.34,
      frictionStatic: 0.5,
      frictionAir: 0.008,
      density: 0.0016 * (1 + tier * 0.06),
      slop: 0.02,
    };

    const circleSpecs = spec.colliderCircles ?? [
      { x: 0, y: -0.105, r: 0.49 },
      { x: 0, y: 0.215, r: 0.35 },
    ];
    const parts = circleSpecs.map((c) =>
      Matter.Bodies.circle(c.x * spec.width, c.y * spec.height, c.r * spec.width, sharedPartOpts)
    );

    const body = Matter.Body.create({
      parts,
      restitution: 0.18,
      friction: 0.34,
      frictionStatic: 0.5,
      frictionAir: 0.008,
      label: `helmet-${tier}`,
    });

    // body.position before setPosition is the area-weighted Center of Mass relative to (0, 0).
    const comOffsetY = body.position.y;
    const spriteOffsetY = -comOffsetY;

    const clampedX = this.getClampedX(x, tier);
    const safeY = Math.min(ARENA_HEIGHT - WALL_VISUAL_INSET - spec.height / 2 - 1, y);

    Matter.Body.setPosition(body, { x: clampedX, y: safeY + comOffsetY });
    Matter.Composite.add(this.engine.world, body);

    const entity: HelmetEntity = {
      body,
      tier,
      spriteOffsetY,
      popAge: isMerged ? 0 : 0.72,
      age: 0,
      activeForDanger: isMerged,
      glowSec: isMerged ? 0.75 : 0,
      frozen,
    };
    this.entities.set(body.id, entity);
    return entity;
  }

  private processMerges(): void {
    if (this.pendingMerges.length === 0) return;

    const consumedIds = new Set<number>();
    const queue = this.pendingMerges;
    this.pendingMerges = [];

    for (const item of queue) {
      if (consumedIds.has(item.bodyA.id) || consumedIds.has(item.bodyB.id)) continue;

      const entA = this.entities.get(item.bodyA.id);
      const entB = this.entities.get(item.bodyB.id);
      if (!entA || !entB || entA.tier !== entB.tier || entA.frozen || entB.frozen) continue;

      consumedIds.add(item.bodyA.id);
      consumedIds.add(item.bodyB.id);

      const midX = (item.bodyA.position.x + item.bodyB.position.x) / 2;
      const midY = (item.bodyA.position.y + item.bodyB.position.y) / 2;

      Matter.Composite.remove(this.engine.world, item.bodyA);
      Matter.Composite.remove(this.engine.world, item.bodyB);
      this.entities.delete(item.bodyA.id);
      this.entities.delete(item.bodyB.id);

      this.mergesCount += 1;
      if (this.comboTimer > 0) {
        this.comboCount += 1;
      } else {
        this.comboCount = 1;
      }
      this.comboTimer = COMBO_WINDOW_SEC;
      if (this.comboCount > this.bestSessionCombo) {
        this.bestSessionCombo = this.comboCount;
      }
      if (this.level?.objective.type === 'combo' && this.comboCount === this.level.objective.minCombo) {
        this.comboHitsAtLeast += 1;
      }

      const comboBonusMult = 1 + Math.min(4, this.comboCount - 1) * 0.15;

      // Check if two Tier 10 (AkaRed) merged -> Supreme Finisher blast!
      if (item.tier >= HELMET_TIERS.length - 1) {
        const points = Math.round(SUPREME_FINISHER_POINTS * comboBonusMult);
        this.score += points;
        this.applyRadialPulse(midX, midY, 175, 0.045);
        this.unfreezeNearby(midX, midY, 185);
        this.callbacks.onMerge({
          x: midX,
          y: midY,
          fromTier: item.tier,
          toTier: null,
          points,
          combo: this.comboCount,
          isNewUnlock: false,
        });
        this.callbacks.onStateChange();
        this.checkLevelObjective();
        continue;
      }

      const nextTier = item.tier + 1;
      const nextSpec = HELMET_TIERS[nextTier];
      const points = Math.round(nextSpec.mergePoints * comboBonusMult);
      this.score += points;
      this.forgedCounts[nextTier] = (this.forgedCounts[nextTier] ?? 0) + 1;

      if (nextTier > this.maxSessionTier) {
        this.maxSessionTier = nextTier;
      }

      const isNewUnlock = !this.unlockedSet.has(nextTier);
      if (isNewUnlock) {
        this.unlockedSet.add(nextTier);
      }

      const merged = this.spawnHelmet(nextTier, midX, midY, true);
      // Slight upward pop & tiny spin for lively Suika tactile feel
      Matter.Body.setVelocity(merged.body, {
        x: (Math.random() - 0.5) * 0.6,
        y: -1.6,
      });
      Matter.Body.setAngularVelocity(merged.body, (Math.random() - 0.5) * 0.04);

      this.applyRadialPulse(midX, midY, nextSpec.width * 1.15, 0.018);
      this.unfreezeNearby(midX, midY, Math.max(125, nextSpec.width * 1.45));

      this.callbacks.onMerge({
        x: midX,
        y: midY,
        fromTier: item.tier,
        toTier: nextTier,
        points,
        combo: this.comboCount,
        isNewUnlock,
      });
      this.callbacks.onStateChange();
      this.checkLevelObjective();
    }
  }

  private unfreezeNearby(cx: number, cy: number, radius: number): void {
    for (const ent of this.entities.values()) {
      if (!ent.frozen) continue;
      const dist = Math.hypot(ent.body.position.x - cx, ent.body.position.y - cy);
      if (dist <= radius) {
        ent.frozen = false;
        ent.glowSec = 0.6;
        this.unfrozenCount += 1;
        this.callbacks.onUnfreeze?.(ent.body.position.x, ent.body.position.y);
      }
    }
  }

  private isObjectiveMet(): boolean {
    if (!this.level) return false;
    const obj = this.level.objective;
    switch (obj.type) {
      case 'score':
        return this.score >= obj.target;
      case 'forge':
        return (this.forgedCounts[obj.tier] ?? 0) >= obj.count;
      case 'combo':
        return this.comboHitsAtLeast >= obj.count;
      case 'unfreeze':
        return this.unfrozenCount >= obj.count;
    }
  }

  private checkLevelObjective(): void {
    if (!this.level || this.levelFinished || this.isGameOver) return;
    if (this.isObjectiveMet()) {
      this.levelFinished = true;
      this.isGameOver = true;
      this.callbacks.onLevelComplete?.(true, 'Objetivo concluído!');
    }
  }

  getObjectiveProgressLabel(): string {
    if (!this.level) return '';
    const obj = this.level.objective;
    switch (obj.type) {
      case 'score':
        return `${this.score.toLocaleString('pt-BR')} / ${obj.target.toLocaleString('pt-BR')} pts`;
      case 'forge': {
        const cur = this.forgedCounts[obj.tier] ?? 0;
        const name = HELMET_TIERS[obj.tier]?.name ?? `Nível ${obj.tier + 1}`;
        return `${name}: ${cur}/${obj.count}`;
      }
      case 'combo':
        return `Combo x${obj.minCombo}: ${this.comboHitsAtLeast}/${obj.count}`;
      case 'unfreeze':
        return `Descongelar: ${this.unfrozenCount}/${obj.count}`;
    }
  }

  private applyRadialPulse(cx: number, cy: number, radius: number, strength: number): void {
    for (const ent of this.entities.values()) {
      const dx = ent.body.position.x - cx;
      const dy = ent.body.position.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < radius) {
        const falloff = (1 - dist / radius) * strength * ent.body.mass;
        Matter.Body.applyForce(ent.body, ent.body.position, {
          x: (dx / dist) * falloff,
          y: ((dy / dist) - 0.25) * falloff,
        });
      }
    }
  }

  /**
   * Ray/circle sweep downward from the aiming position so players see
   * roughly where the hovering helmet will make first contact.
   */
  predictDropY(): number {
    const spec = HELMET_TIERS[this.currentTier];
    const halfW = spec.width * 0.49;
    const halfH = spec.height * 0.5;
    let bestY = ARENA_HEIGHT - WALL_VISUAL_INSET - halfH;

    for (const ent of this.entities.values()) {
      const otherSpec = HELMET_TIERS[ent.tier];
      const combinedW = halfW + otherSpec.width * 0.47;
      const dx = Math.abs(ent.body.position.x - this.aimX);
      if (dx < combinedW) {
        const verticalClear = Math.sqrt(Math.max(0, combinedW * combinedW - dx * dx));
        const contactY = ent.body.position.y - verticalClear - (otherSpec.height - otherSpec.width) * 0.25 - (halfH - halfW) * 0.35;
        if (contactY < bestY && contactY > SPAWN_Y) {
          bestY = contactY;
        }
      }
    }
    return bestY;
  }

  step(deltaMs: number): { dangerFraction: number } {
    if (this.isGameOver) {
      return { dangerFraction: 1 };
    }

    const clampedDelta = Math.min(50, Math.max(0, deltaMs));
    const dtSec = clampedDelta / 1000;

    if (this.dropCooldown > 0) {
      this.dropCooldown = Math.max(0, this.dropCooldown - dtSec);
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dtSec);
      if (this.comboTimer === 0) {
        this.comboCount = 0;
      }
    }

    if (this.level && !this.levelFinished) {
      if (this.totalTimeLeft !== null) {
        this.totalTimeLeft = Math.max(0, this.totalTimeLeft - dtSec);
        if (this.totalTimeLeft <= 0) {
          this.levelFinished = true;
          this.isGameOver = true;
          this.callbacks.onLevelComplete?.(false, 'Tempo esgotado!');
          return { dangerFraction: 0 };
        }
      }
      if (this.moveTimeLeft !== null && this.dropCooldown <= 0) {
        this.moveTimeLeft = Math.max(0, this.moveTimeLeft - dtSec);
        if (this.moveTimeLeft <= 0) {
          if (this.dropCurrent()) {
            this.callbacks.onAutoDrop?.();
          }
        }
      }
    }

    // Fixed-step accumulator keeps 60Hz and 120Hz mobile displays identical
    this.accumulatorMs += clampedDelta;
    let substeps = 0;
    while (this.accumulatorMs >= FIXED_STEP_MS && substeps < 4) {
      Matter.Engine.update(this.engine, FIXED_STEP_MS);
      this.processMerges();
      this.accumulatorMs -= FIXED_STEP_MS;
      substeps += 1;
    }

    // Check entity ages, pop animations, and danger-line overflow
    let inDanger = false;
    for (const ent of this.entities.values()) {
      ent.age += dtSec;
      if (ent.popAge < 1) {
        ent.popAge = Math.min(1, ent.popAge + dtSec * 4.5);
      }
      if (ent.glowSec > 0) {
        ent.glowSec = Math.max(0, ent.glowSec - dtSec);
      }

      const spec = HELMET_TIERS[ent.tier];
      const topApproxY = ent.body.bounds.min.y;
      if (!ent.activeForDanger && ent.body.position.y > this.dangerLineY + spec.height * 0.35) {
        ent.activeForDanger = true;
      }

      const speed = Math.hypot(ent.body.velocity.x, ent.body.velocity.y);
      if (ent.activeForDanger && ent.age > 0.85 && topApproxY < this.dangerLineY && speed < 3.2) {
        inDanger = true;
      }
    }

    if (inDanger) {
      this.dangerTimer += dtSec;
      if (this.dangerTimer / DANGER_LIMIT_SEC >= 0.15) {
        this.hadDangerWarning = true;
      }
      if (this.dangerTimer >= DANGER_LIMIT_SEC) {
        this.isGameOver = true;
        if (this.level && !this.levelFinished) {
          this.levelFinished = true;
          this.callbacks.onLevelComplete?.(false, 'Limite de Morfagem atingido!');
        } else {
          this.callbacks.onGameOver();
        }
      }
    } else {
      this.dangerTimer = Math.max(0, this.dangerTimer - dtSec * 2.5);
    }

    return {
      dangerFraction: Math.min(1, this.dangerTimer / DANGER_LIMIT_SEC),
    };
  }
}
