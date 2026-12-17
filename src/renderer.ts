import { HELMET_TIERS, LoadedSprites } from './helmets';
import type { KenneySprites } from './obstacles';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  SPAWN_Y,
  SuikaPhysics,
  WALL_VISUAL_INSET,
} from './physics';

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  isStar: boolean;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export class SuikaRenderer {
  private particles: SparkParticle[] = [];
  private rings: ShockwaveRing[] = [];
  private texts: FloatingText[] = [];
  private shakeTime = 0;
  private shakeStrength = 0;
  private readonly debugPhysics: boolean;

  constructor() {
    const params = new URLSearchParams(window.location.search);
    this.debugPhysics = params.get('debug') === '1';
  }

  clearEffects(): void {
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.shakeTime = 0;
    this.shakeStrength = 0;
  }

  spawnMergeFX(
    x: number,
    y: number,
    tier: number | null,
    points: number,
    combo: number,
    isNewUnlock: boolean
  ): void {
    const isFinisher = tier === null;
    const spec = isFinisher ? HELMET_TIERS[HELMET_TIERS.length - 1] : HELMET_TIERS[tier];
    const burstRadius = isFinisher ? 135 : Math.max(38, spec.width * 0.65);

    this.rings.push({
      x,
      y,
      radius: isFinisher ? 20 : spec.width * 0.25,
      maxRadius: burstRadius,
      color: isFinisher ? '#ffe066' : spec.accent,
      life: 0,
      maxLife: isFinisher ? 0.55 : 0.36,
    });

    if (isFinisher || (tier !== null && tier >= 6) || combo >= 3) {
      this.shakeTime = isFinisher ? 0.32 : 0.14;
      this.shakeStrength = isFinisher ? 6 : 2.6;
    }

    const count = isFinisher ? 34 : Math.min(24, 10 + (tier ?? 0) * 1.4);
    const palette = [spec.accent, '#ffd23f', '#ffffff', '#ff2e43'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = (isFinisher ? 180 : 95) + Math.random() * (isFinisher ? 190 : 120);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: (isFinisher ? 7 : 4.5) + Math.random() * 4.5,
        color: palette[i % palette.length],
        life: 0,
        maxLife: (isFinisher ? 0.65 : 0.42) + Math.random() * 0.22,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        isStar: i % 2 === 0,
      });
    }

    const label = isFinisher
      ? `HENSHIN SUPREMO! +${points}`
      : combo >= 2
      ? `+${points}  x${combo}!`
      : `+${points}`;
    const subtext = isFinisher
      ? 'ALMA SENTAI LIBERADA!'
      : isNewUnlock
      ? `NOVO: ${spec.name.toUpperCase()}!`
      : tier !== null && tier >= 6
      ? spec.callout.toUpperCase()
      : undefined;

    this.texts.push({
      x: Math.max(70, Math.min(ARENA_WIDTH - 70, x)),
      y: Math.max(95, y - 12),
      vy: -54,
      text: label,
      subtext,
      color: isFinisher ? '#ffe066' : combo >= 2 ? '#40c4ff' : '#ffd23f',
      scale: isFinisher ? 1.25 : combo >= 2 ? 1.12 : 1,
      life: 0,
      maxLife: isFinisher ? 1.35 : 0.9,
    });
  }

  spawnUnfreezeFX(x: number, y: number): void {
    this.rings.push({
      x,
      y,
      radius: 14,
      maxRadius: 68,
      color: '#80d8ff',
      life: 0,
      maxLife: 0.35,
    });
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const speed = 75 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: 4 + Math.random() * 3.5,
        color: i % 2 === 0 ? '#80d8ff' : '#ffffff',
        life: 0,
        maxLife: 0.4,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 10,
        isStar: false,
      });
    }
    this.texts.push({
      x: Math.max(70, Math.min(ARENA_WIDTH - 70, x)),
      y: Math.max(95, y - 14),
      vy: -44,
      text: 'DESCONGELADO!',
      color: '#80d8ff',
      scale: 0.95,
      life: 0,
      maxLife: 0.85,
    });
  }

  updateEffects(dtSec: number): void {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dtSec);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dtSec;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtSec;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 320 * dtSec;
      p.vx *= 1 - 1.5 * dtSec;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.rotation += p.vRot * dtSec;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life += dtSec;
      if (t.life >= t.maxLife) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dtSec;
      t.vy *= 1 - 2.2 * dtSec;
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    canvasCssW: number,
    canvasCssH: number,
    dpr: number,
    physics: SuikaPhysics,
    sprites: LoadedSprites,
    kenneySprites: KenneySprites | null,
    dangerFraction: number,
    timeSec: number
  ): void {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const scaleX = canvasCssW / ARENA_WIDTH;
    const scaleY = canvasCssH / ARENA_HEIGHT;
    ctx.scale(scaleX, scaleY);

    if (this.shakeTime > 0) {
      const decay = this.shakeTime * 3;
      const sx = (Math.random() - 0.5) * this.shakeStrength * Math.min(1, decay);
      const sy = (Math.random() - 0.5) * this.shakeStrength * Math.min(1, decay);
      ctx.translate(sx, sy);
    }

    this.drawChamberBackground(ctx, physics.dangerLineY, dangerFraction, timeSec);
    this.drawDangerLine(ctx, physics.dangerLineY, dangerFraction, timeSec);
    this.drawObstacles(ctx, physics, kenneySprites);
    this.drawAimGuide(ctx, physics, sprites, timeSec);
    this.drawHelmets(ctx, physics, sprites, kenneySprites);
    this.drawEffects(ctx);
    this.drawChamberFrame(ctx);

    ctx.restore();
  }

  private drawChamberBackground(
    ctx: CanvasRenderingContext2D,
    dangerLineY: number,
    dangerFraction: number,
    timeSec: number
  ): void {
    const grad = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
    grad.addColorStop(0, '#10162b');
    grad.addColorStop(0.55, '#0b1020');
    grad.addColorStop(1, '#141a33');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    // Subtle tint above lowered danger lines so tighter chambers are visually clear
    if (dangerLineY > 92) {
      ctx.fillStyle = 'rgba(255, 46, 67, 0.045)';
      ctx.fillRect(WALL_VISUAL_INSET, 0, ARENA_WIDTH - WALL_VISUAL_INSET * 2, dangerLineY);
    }

    // Top danger zone tint when close to overflowing
    if (dangerFraction > 0.02) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 14);
      const alpha = (0.08 + 0.14 * pulse) * Math.min(1, dangerFraction * 1.3);
      const warnGrad = ctx.createLinearGradient(0, 0, 0, dangerLineY + 22);
      warnGrad.addColorStop(0, `rgba(255, 34, 68, ${alpha})`);
      warnGrad.addColorStop(1, 'rgba(255, 34, 68, 0)');
      ctx.fillStyle = warnGrad;
      ctx.fillRect(WALL_VISUAL_INSET, 0, ARENA_WIDTH - WALL_VISUAL_INSET * 2, dangerLineY + 22);
    }
  }

  private drawDangerLine(
    ctx: CanvasRenderingContext2D,
    dangerLineY: number,
    dangerFraction: number,
    timeSec: number
  ): void {
    const isWarning = dangerFraction > 0.05;
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * (isWarning ? 15 : 3));

    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -timeSec * (isWarning ? 45 : 14);
    ctx.lineWidth = isWarning ? 2.4 : 1.4;
    ctx.strokeStyle = isWarning
      ? `rgba(255, 48, 82, ${0.55 + 0.45 * pulse})`
      : 'rgba(255, 70, 95, 0.34)';
    ctx.beginPath();
    ctx.moveTo(WALL_VISUAL_INSET + 4, dangerLineY);
    ctx.lineTo(ARENA_WIDTH - WALL_VISUAL_INSET - 4, dangerLineY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '700 9.5px "Chakra Petch", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = isWarning ? '#ff4d6d' : 'rgba(255, 110, 130, 0.55)';
    const text = isWarning
      ? `PERIGO! ${Math.max(0, 2.2 * (1 - dangerFraction)).toFixed(1)}s`
      : 'LIMITE DE MORFAGEM';
    ctx.fillText(text, ARENA_WIDTH - WALL_VISUAL_INSET - 10, dangerLineY - 6);

    if (isWarning) {
      const barW = ARENA_WIDTH - WALL_VISUAL_INSET * 2 - 20;
      const barX = WALL_VISUAL_INSET + 10;
      ctx.fillStyle = 'rgba(255, 46, 67, 0.22)';
      ctx.fillRect(barX, dangerLineY + 4, barW, 4);
      ctx.fillStyle = '#ff2e43';
      ctx.fillRect(barX, dangerLineY + 4, barW * dangerFraction, 4);
    }
    ctx.restore();
  }

  private drawObstacles(
    ctx: CanvasRenderingContext2D,
    physics: SuikaPhysics,
    kenney: KenneySprites | null
  ): void {
    if (physics.obstacleEntries.length === 0) return;

    for (const { body, spec } of physics.obstacleEntries) {
      ctx.save();
      ctx.translate(body.position.x, body.position.y);
      ctx.rotate(body.angle);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 8;

      let img: HTMLImageElement | null = null;
      if (kenney) {
        if (spec.kind === 'triangle') {
          img = spec.material === 'stone' ? kenney.stoneTriangle : kenney.metalTriangle;
        } else if (spec.kind === 'circle') {
          img = spec.material === 'stone' ? kenney.stoneCircle : kenney.metalCircle;
        } else if (spec.material === 'glass') {
          img = kenney.glassBlock;
        } else if (spec.material === 'stone') {
          img = spec.w > spec.h * 1.3 ? kenney.stoneBeam : kenney.stoneBlock;
        } else if (spec.h > spec.w * 1.3) {
          img = kenney.metalPillar;
        } else {
          img = spec.w > spec.h * 1.3 ? kenney.metalBeam : kenney.metalBlock;
        }
      }

      if (img) {
        ctx.drawImage(img, -spec.w / 2, -spec.h / 2, spec.w, spec.h);
      } else {
        ctx.fillStyle = '#607d8b';
        ctx.fillRect(-spec.w / 2, -spec.h / 2, spec.w, spec.h);
      }
      ctx.restore();
    }
  }

  private drawAimGuide(
    ctx: CanvasRenderingContext2D,
    physics: SuikaPhysics,
    sprites: LoadedSprites,
    timeSec: number
  ): void {
    if (physics.isGameOver) return;

    const spec = HELMET_TIERS[physics.currentTier];
    const sprite = sprites.cropped[physics.currentTier];
    if (!sprite) return;

    const readyAlpha = physics.dropCooldown <= 0 ? 1 : 0.35;
    const hoverY = SPAWN_Y + Math.sin(timeSec * 4.5) * 1.4;
    const dropY = physics.predictDropY();

    ctx.save();
    // Vertical laser trajectory line
    const beamGrad = ctx.createLinearGradient(physics.aimX, hoverY + spec.height * 0.45, physics.aimX, dropY);
    beamGrad.addColorStop(0, `rgba(0, 229, 255, ${0.42 * readyAlpha})`);
    beamGrad.addColorStop(1, `rgba(255, 210, 63, ${0.08 * readyAlpha})`);
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(physics.aimX, hoverY + spec.height * 0.42);
    ctx.lineTo(physics.aimX, dropY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ghost landing indicator
    ctx.globalAlpha = 0.22 * readyAlpha;
    ctx.strokeStyle = spec.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(physics.aimX, dropY, spec.width * 0.44, spec.height * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Hovering active helmet
    ctx.globalAlpha = readyAlpha;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(
      sprite,
      physics.aimX - spec.width / 2,
      hoverY - spec.height / 2,
      spec.width,
      spec.height
    );
    ctx.restore();
  }

  private drawHelmets(
    ctx: CanvasRenderingContext2D,
    physics: SuikaPhysics,
    sprites: LoadedSprites,
    kenney: KenneySprites | null
  ): void {
    for (const ent of physics.entities.values()) {
      const spec = HELMET_TIERS[ent.tier];
      const sprite = sprites.cropped[ent.tier];
      if (!sprite) continue;

      // Smooth overshoot pop curve
      let popScale = 1;
      if (ent.popAge < 1) {
        const t = ent.popAge;
        popScale = 0.65 + 0.35 * t + Math.sin(t * Math.PI) * 0.16;
      }

      ctx.save();
      ctx.translate(ent.body.position.x, ent.body.position.y);
      ctx.rotate(ent.body.angle);
      ctx.scale(popScale, popScale);

      if (ent.glowSec > 0) {
        const glowAlpha = Math.min(0.65, ent.glowSec);
        ctx.shadowColor = spec.accent;
        ctx.shadowBlur = 18 * glowAlpha;
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
      }

      ctx.drawImage(
        sprite,
        -spec.width / 2,
        -spec.height / 2 + ent.spriteOffsetY,
        spec.width,
        spec.height
      );

      if (ent.frozen && kenney) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        const iceSize = Math.max(spec.width, spec.height) * 1.06;
        ctx.drawImage(
          kenney.glassIceRing,
          -iceSize / 2,
          -iceSize / 2 + ent.spriteOffsetY,
          iceSize,
          iceSize
        );
        ctx.restore();
      }

      if (this.debugPhysics) {
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.rotate(-ent.body.angle);
        ctx.strokeStyle = 'rgba(0, 255, 160, 0.85)';
        ctx.lineWidth = 1.2;
        for (let i = 1; i < ent.body.parts.length; i++) {
          const part = ent.body.parts[i];
          const px = part.position.x - ent.body.position.x;
          const py = part.position.y - ent.body.position.y;
          ctx.beginPath();
          ctx.arc(px, py, part.circleRadius ?? 10, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawEffects(ctx: CanvasRenderingContext2D): void {
    for (const r of this.rings) {
      const p = r.life / r.maxLife;
      const curRadius = r.radius + (r.maxRadius - r.radius) * (1 - Math.pow(1 - p, 3));
      const alpha = 1 - p;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 4 * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, curRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of this.particles) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      if (pt.isStar) {
        this.drawFourPointStar(ctx, pt.size);
      } else {
        ctx.fillRect(-pt.size * 0.45, -pt.size * 0.45, pt.size * 0.9, pt.size * 0.9);
      }
      ctx.restore();
    }

    for (const t of this.texts) {
      const p = t.life / t.maxLife;
      const alpha = p < 0.7 ? 1 : Math.max(0, 1 - (p - 0.7) / 0.3);
      const pop = p < 0.15 ? 0.7 + (p / 0.15) * 0.4 : 1.0;

      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.scale(t.scale * pop, t.scale * pop);
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.font = '800 16px "Chakra Petch", system-ui, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(7, 10, 22, 0.92)';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);

      if (t.subtext) {
        ctx.font = '800 11px "Chakra Petch", system-ui, sans-serif';
        ctx.lineWidth = 3.2;
        ctx.strokeText(t.subtext, 0, 15);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(t.subtext, 0, 15);
      }
      ctx.restore();
    }
  }

  private drawFourPointStar(ctx: CanvasRenderingContext2D, r: number): void {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.34;
      const angle = (i * Math.PI) / 4;
      const x = Math.cos(angle) * rad;
      const y = Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  private drawChamberFrame(ctx: CanvasRenderingContext2D): void {
    // Left, right, and bottom metallic containment walls
    ctx.save();
    const borderGrad = ctx.createLinearGradient(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    borderGrad.addColorStop(0, '#ffd23f');
    borderGrad.addColorStop(0.5, '#ff2e43');
    borderGrad.addColorStop(1, '#00e5ff');

    ctx.fillStyle = '#1d2542';
    ctx.fillRect(0, 0, WALL_VISUAL_INSET, ARENA_HEIGHT);
    ctx.fillRect(ARENA_WIDTH - WALL_VISUAL_INSET, 0, WALL_VISUAL_INSET, ARENA_HEIGHT);
    ctx.fillRect(0, ARENA_HEIGHT - WALL_VISUAL_INSET, ARENA_WIDTH, WALL_VISUAL_INSET);

    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WALL_VISUAL_INSET, 0);
    ctx.lineTo(WALL_VISUAL_INSET, ARENA_HEIGHT - WALL_VISUAL_INSET);
    ctx.lineTo(ARENA_WIDTH - WALL_VISUAL_INSET, ARENA_HEIGHT - WALL_VISUAL_INSET);
    ctx.lineTo(ARENA_WIDTH - WALL_VISUAL_INSET, 0);
    ctx.stroke();
    ctx.restore();
  }
}
