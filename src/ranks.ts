import bronze1 from '../assets/ranks/bronze_1.png';
import bronze2 from '../assets/ranks/bronze_2.png';
import bronze3 from '../assets/ranks/bronze_3.png';
import bronze4 from '../assets/ranks/bronze_4.png';
import bronze5 from '../assets/ranks/bronze_5.png';
import prata1 from '../assets/ranks/prata_1.png';
import prata2 from '../assets/ranks/prata_2.png';
import prata3 from '../assets/ranks/prata_3.png';
import prata4 from '../assets/ranks/prata_4.png';
import prata5 from '../assets/ranks/prata_5.png';
import ouro1 from '../assets/ranks/ouro_1.png';
import ouro2 from '../assets/ranks/ouro_2.png';
import ouro3 from '../assets/ranks/ouro_3.png';
import ouro4 from '../assets/ranks/ouro_4.png';
import ouro5 from '../assets/ranks/ouro_5.png';
import platina1 from '../assets/ranks/platina_1.png';
import platina2 from '../assets/ranks/platina_2.png';
import platina3 from '../assets/ranks/platina_3.png';
import platina4 from '../assets/ranks/platina_4.png';
import platina5 from '../assets/ranks/platina_5.png';
import diamante1 from '../assets/ranks/diamante_1.png';
import diamante2 from '../assets/ranks/diamante_2.png';
import diamante3 from '../assets/ranks/diamante_3.png';
import diamante4 from '../assets/ranks/diamante_4.png';
import diamante5 from '../assets/ranks/diamante_5.png';

export type RankTierId = 'bronze' | 'prata' | 'ouro' | 'platina' | 'diamante';

export interface RankMedalInfo {
  id: string;
  tier: RankTierId;
  division: number;
  label: string;
  minTier11: number;
  iconSrc: string;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V'] as const;

const TIER_CONFIG: Array<{
  tier: RankTierId;
  name: string;
  icons: readonly [string, string, string, string, string];
}> = [
  { tier: 'bronze', name: 'Bronze', icons: [bronze1, bronze2, bronze3, bronze4, bronze5] },
  { tier: 'prata', name: 'Prata', icons: [prata1, prata2, prata3, prata4, prata5] },
  { tier: 'ouro', name: 'Ouro', icons: [ouro1, ouro2, ouro3, ouro4, ouro5] },
  { tier: 'platina', name: 'Platina', icons: [platina1, platina2, platina3, platina4, platina5] },
  { tier: 'diamante', name: 'Diamante', icons: [diamante1, diamante2, diamante3, diamante4, diamante5] },
];

export const RANK_MEDALS: RankMedalInfo[] = TIER_CONFIG.flatMap((cfg, tierIdx) =>
  cfg.icons.map((iconSrc, divIdx) => {
    const division = divIdx + 1;
    const minTier11 = tierIdx * 5 + division;
    return {
      id: `${cfg.tier}_${division}`,
      tier: cfg.tier,
      division,
      label: `${cfg.name} ${ROMAN[divIdx]}`,
      minTier11,
      iconSrc,
    };
  })
);

/**
 * Returns the rank medal corresponding to the number of Tier 11 helmets forged
 * in an Infinite Mode match:
 * - 1..5   -> Bronze I..V
 * - 6..10  -> Prata I..V
 * - 11..15 -> Ouro I..V
 * - 16..20 -> Platina I..V
 * - 21..25+ -> Diamante I..V
 */
export function getRankMedalByTier11Count(tier11Count: number): RankMedalInfo | null {
  const count = Math.floor(Number(tier11Count) || 0);
  if (count <= 0) return null;
  const idx = Math.min(RANK_MEDALS.length - 1, count - 1);
  return RANK_MEDALS[idx] ?? null;
}
