import { HELMET_TIERS } from './helmets';

export type LevelObjective =
  | { type: 'score'; target: number }
  | { type: 'forge'; tier: number; count: number }
  | { type: 'combo'; minCombo: number; count: number }
  | { type: 'unfreeze'; count: number };

export interface LevelObstacleSpec {
  kind: 'rect' | 'circle' | 'triangle';
  material: 'metal' | 'stone' | 'glass';
  x: number;
  y: number;
  w: number;
  h: number;
  angleDeg?: number;
}

export interface InitialHelmetSpec {
  tier: number;
  x: number;
  y: number;
  frozen?: boolean;
}

export interface LevelConfig {
  id: number;
  chapter: number;
  chapterName: string;
  title: string;
  objective: LevelObjective;
  totalSeconds?: number;
  moveSeconds?: number;
  maxDrops?: number;
  dangerLineY?: number;
  gravityScale?: number;
  dropPool?: number[];
  initialHelmets?: InitialHelmetSpec[];
  obstacles?: LevelObstacleSpec[];
  starThresholds: [number, number, number];
}

export const CHAPTER_NAMES = [
  'Cap. 1 — Origem Sentai',
  'Cap. 2 — Câmara Estreita',
  'Cap. 3 — Muralha de Aço',
  'Cap. 4 — Gelo & Gravidade',
  'Cap. 5 — Desafio Supremo',
] as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatObjectiveText(obj: LevelObjective): string {
  switch (obj.type) {
    case 'score':
      return `Alcance ${obj.target.toLocaleString('pt-BR')} pts`;
    case 'forge': {
      const name = HELMET_TIERS[obj.tier]?.name ?? `Nível ${obj.tier + 1}`;
      return `Forje ${obj.count}× ${name}`;
    }
    case 'combo':
      return `Faça ${obj.count}× Combo x${obj.minCombo}`;
    case 'unfreeze':
      return `Descongele ${obj.count} capacetes`;
  }
}

function buildObstaclePreset(preset: number, material: 'metal' | 'stone' | 'glass'): LevelObstacleSpec[] {
  switch (preset % 6) {
    case 0:
      // Center small divider bump at the bottom
      return [{ kind: 'triangle', material, x: 210, y: 560, w: 86, h: 48 }];
    case 1:
      // Two side ledges deflecting drops inward
      return [
        { kind: 'rect', material, x: 78, y: 310, w: 92, h: 24, angleDeg: 18 },
        { kind: 'rect', material, x: 342, y: 310, w: 92, h: 24, angleDeg: -18 },
      ];
    case 2:
      // Center floating bumper circle
      return [{ kind: 'circle', material, x: 210, y: 325, w: 54, h: 54 }];
    case 3:
      // Central low pillar dividing the floor
      return [{ kind: 'rect', material, x: 210, y: 515, w: 28, h: 136 }];
    case 4:
      // Two floating bumpers
      return [
        { kind: 'circle', material, x: 135, y: 335, w: 46, h: 46 },
        { kind: 'circle', material, x: 285, y: 335, w: 46, h: 46 },
      ];
    default:
      // Asymmetric ramp + block
      return [
        { kind: 'rect', material, x: 120, y: 350, w: 108, h: 24, angleDeg: 20 },
        { kind: 'rect', material, x: 320, y: 470, w: 46, h: 46 },
      ];
  }
}

function buildInitialHelmets(
  count: number,
  maxTier: number,
  frozenCount: number,
  rand: () => number
): InitialHelmetSpec[] {
  const list: InitialHelmetSpec[] = [];
  const cols = Math.min(5, count);
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 68 + col * 71 + (rand() - 0.5) * 18;
    const y = 542 - row * 56;
    const tier = Math.min(maxTier, Math.floor(rand() * (maxTier + 1)));
    list.push({
      tier,
      x,
      y,
      frozen: i < frozenCount,
    });
  }
  return list;
}

function createLevel(id: number): LevelConfig {
  const chapter = Math.floor((id - 1) / 20) + 1;
  const chapterName = CHAPTER_NAMES[chapter - 1];
  const localIndex = ((id - 1) % 20) + 1;
  const rand = mulberry32(id * 2654435761);

  // Curated milestone levels
  if (id === 1) {
    return {
      id,
      chapter,
      chapterName,
      title: 'Primeiro Passo',
      objective: { type: 'score', target: 250 },
      starThresholds: [250, 450, 750],
    };
  }
  if (id === 5) {
    return {
      id,
      chapter,
      chapterName,
      title: 'Forja Dino',
      objective: { type: 'forge', tier: 3, count: 1 },
      starThresholds: [300, 600, 950],
    };
  }
  if (id === 20) {
    return {
      id,
      chapter,
      chapterName,
      title: 'Chefe: Furacão',
      objective: { type: 'forge', tier: 4, count: 2 },
      totalSeconds: 95,
      initialHelmets: [
        { tier: 2, x: 130, y: 540 },
        { tier: 2, x: 290, y: 540 },
      ],
      starThresholds: [600, 1000, 1450],
    };
  }
  if (id === 100) {
    return {
      id,
      chapter,
      chapterName,
      title: 'Final: Lenda Suprema',
      objective: { type: 'forge', tier: 8, count: 1 },
      totalSeconds: 150,
      moveSeconds: 4.5,
      dangerLineY: 132,
      initialHelmets: [
        { tier: 5, x: 115, y: 525, frozen: true },
        { tier: 5, x: 305, y: 525, frozen: true },
        { tier: 2, x: 210, y: 545 },
      ],
      obstacles: [{ kind: 'triangle', material: 'metal', x: 210, y: 562, w: 80, h: 44 }],
      starThresholds: [2200, 3200, 4500],
    };
  }

  // Procedural balanced curve across Chapters 1..5 (100 levels)
  const progress = (id - 1) / 99;
  const isBoss = localIndex === 10 || localIndex === 20;

  let objective: LevelObjective;
  const objRoll = id % 4;

  if (chapter === 4 && (objRoll === 1 || objRoll === 2)) {
    const frozenTarget = Math.min(4, 2 + Math.floor(localIndex / 8));
    objective = { type: 'unfreeze', count: frozenTarget };
  } else if (objRoll === 0) {
    const target = Math.round((300 + id * 28 + (isBoss ? 350 : 0)) / 50) * 50;
    objective = { type: 'score', target };
  } else if (objRoll === 1) {
    const targetTier = Math.min(8, 2 + Math.floor(progress * 6) + (isBoss ? 1 : 0));
    const count = targetTier <= 4 ? 2 : 1;
    objective = { type: 'forge', tier: targetTier, count };
  } else if (objRoll === 2) {
    const minCombo = id < 35 ? 2 : 3;
    const count = minCombo === 2 ? (id < 20 ? 1 : 2) : 1;
    objective = { type: 'combo', minCombo, count };
  } else {
    const target = Math.round((400 + id * 24) / 50) * 50;
    objective = { type: 'score', target };
  }

  // Modifiers per chapter
  const totalSeconds =
    id >= 12 ? Math.max(55, Math.round(115 - progress * 40 + (isBoss ? 15 : 0))) : undefined;
  const moveSeconds =
    chapter >= 2 && (id % 3 === 0 || isBoss)
      ? Number(Math.max(3.2, 6.2 - progress * 2.4).toFixed(1))
      : undefined;
  const dangerLineY =
    chapter >= 2 ? Math.round(98 + progress * 52 + (isBoss ? 10 : 0)) : 88;
  const gravityScale =
    chapter === 4 && id % 5 === 0 ? 0.95 : chapter >= 4 && id % 5 === 2 ? 1.85 : 1.42;

  let initialHelmets: InitialHelmetSpec[] | undefined;
  if (objective.type === 'unfreeze') {
    initialHelmets = buildInitialHelmets(objective.count + 2, 3, objective.count, rand);
  } else if (id >= 14 && (id % 2 === 0 || isBoss)) {
    const count = Math.min(6, 2 + Math.floor(progress * 4));
    const frozenCount = chapter >= 4 ? Math.min(2, Math.floor(count / 2)) : 0;
    initialHelmets = buildInitialHelmets(count, Math.min(4, 1 + Math.floor(progress * 3)), frozenCount, rand);
  }

  let obstacles: LevelObstacleSpec[] | undefined;
  if (chapter >= 3 && (id % 2 === 1 || isBoss)) {
    const material = chapter === 3 ? 'metal' : chapter === 4 ? 'glass' : id % 3 === 0 ? 'stone' : 'metal';
    obstacles = buildObstaclePreset(id, material);
  }

  const baseStar = objective.type === 'score' ? objective.target : Math.round(350 + id * 18);
  return {
    id,
    chapter,
    chapterName,
    title: isBoss ? `Desafio ${id}` : `Missão ${id}`,
    objective,
    totalSeconds,
    moveSeconds,
    dangerLineY,
    gravityScale,
    initialHelmets,
    obstacles,
    starThresholds: [baseStar, Math.round(baseStar * 1.45), Math.round(baseStar * 2.0)],
  };
}

export const LEVELS: LevelConfig[] = Array.from({ length: 100 }, (_, i) => createLevel(i + 1));
