import { hasUnlockedHelmet, isAllUnlocked } from './config';
import akarangerUrl from '../assets/akaranger_helmet_by_yurtigo_d8ki2dt-removebg-preview.png';
import aorangerUrl from '../assets/aoranger_helmet.png';
import kirengerUrl from '../assets/kirenger_helmet.png';
import midorengerUrl from '../assets/midorenger_helmet.png';
import momorengerUrl from '../assets/momorenger_helmet.png';
import redFlashUrl from '../assets/red_flash_helmet_by_yurtigo_deqevez-removebg-preview.png';
import blueFlashUrl from '../assets/blue_flash_helmet.png';
import greenFlashUrl from '../assets/green_flash_helmet.png';
import yellowFlashUrl from '../assets/yellow_flash_helmet.png';
import pinkFlashUrl from '../assets/pink_flash_helmet.png';
import redMaskUrl from '../assets/red_mask_helmet_by_yurtigo_db87q4n-removebg-preview.png';
import blueMaskUrl from '../assets/blue_mask_helmet.png';
import blackMaskUrl from '../assets/black_mask_helmet.png';
import tyrannoUrl from '../assets/tyranno_ranger_helmet_by_yurtigo_d7omk2m-removebg-preview.png';
import triceraUrl from '../assets/tricera_ranger_helmet.png';
import hurricaneUrl from '../assets/hurricane_red_helmet_by_yurtigo_ddbi3oe-removebg-preview.png';
import hurricaneBlueUrl from '../assets/hurricane_blue_helmet.png';
import kabutoRaigerUrl from '../assets/kabuto_raiger_helmet.png';
import kuwagaRaigerUrl from '../assets/kuwaga_raiger_helmet.png';
import shurikengerUrl from '../assets/shurikenger_helmet.png';
import magiredUrl from '../assets/magired_helmet_by_yurtigo_ddfx1sy.png';
import magiblueUrl from '../assets/magiblue_helmet.png';
import magigreenUrl from '../assets/magigreen_helmet.png';
import magiyellowUrl from '../assets/magiyellow_helmet.png';
import magipinkUrl from '../assets/magipink_helmet.png';
import magishineUrl from '../assets/magishine_helmet.png';
import gekiUrl from '../assets/geki_red_helmet_by_yurtigo_dd1o4qk-removebg-preview.png';
import gekiBlueUrl from '../assets/geki_blue_helmet.png';
import goOnUrl from '../assets/go_on_red_helmet_by_yurtigo_dcrmqdd-removebg-preview.png';
import goOnBlueUrl from '../assets/go_on_blue_helmet.png';
import goOnGoldUrl from '../assets/go_on_gold_helmet.png';
import goOnSilverUrl from '../assets/go_on_silver_helmet.png';
import shinkenUrl from '../assets/shinken_red_helmet_by_yurtigo_d8axlaf.png';
import shinkenBlueUrl from '../assets/shinken_blue_helmet.png';
import shinkenGoldUrl from '../assets/shinken_gold_helmet.png';
import gokaiUrl from '../assets/gokai_red_helmet_by_yurtigo_d7pikv9.png';
import gokaiBlueUrl from '../assets/gokai_blue_helmet.png';
import gokaiSilverUrl from '../assets/gokai_silver_helmet.png';
import akaredUrl from '../assets/akared_helmet_by_yurtigo_d8kithw-414w-2x-removebg-preview.png';
import dragonRangerUrl from '../assets/dragon_ranger_helmet.png';

export interface ColliderCircleSpec {
  /** Normalized X offset relative to width */
  x: number;
  /** Normalized Y offset relative to height */
  y: number;
  /** Normalized radius relative to width */
  r: number;
}

export interface HelmetVariant {
  id: string;
  tier: number;
  name: string;
  series: string;
  year: string;
  roleLabel: string;
  src: string;
  crop: readonly [number, number, number, number];
  width: number;
  height: number;
  mergePoints: number;
  accent: string;
  callout: string;
  colliderCircles?: ColliderCircleSpec[];
}

export interface TierSlot {
  tier: number;
  seasonLabel: string;
  baseSize: number;
  mergePoints: number;
  variants: HelmetVariant[];
}

interface RawVariantSpec {
  id: string;
  name: string;
  series: string;
  year: string;
  roleLabel: string;
  src: string;
  crop: readonly [number, number, number, number];
  accent: string;
  callout: string;
  colliderCircles?: ColliderCircleSpec[];
}

interface RawTierSpec {
  seasonLabel: string;
  baseSize: number;
  mergePoints: number;
  variants: RawVariantSpec[];
}

const RAW_TIERS: RawTierSpec[] = [
  {
    seasonLabel: 'Gorenger (1975)',
    baseSize: 37,
    mergePoints: 10,
    variants: [
      {
        id: 'akaranger',
        name: 'Akaranger',
        series: 'Gorenger',
        year: '1975',
        roleLabel: 'Red',
        src: akarangerUrl,
        crop: [72, 114, 318, 401],
        accent: '#ff4252',
        callout: '5 Estrelas!',
      },
      {
        id: 'aoranger',
        name: 'Aoranger',
        series: 'Gorenger',
        year: '1975',
        roleLabel: 'Blue',
        src: aorangerUrl,
        crop: [84, 114, 292, 399],
        accent: '#2979ff',
        callout: 'Blue Cherry!',
      },
      {
        id: 'kirenger',
        name: 'Kirenger',
        series: 'Gorenger',
        year: '1975',
        roleLabel: 'Yellow',
        src: kirengerUrl,
        crop: [70, 114, 320, 399],
        accent: '#ffd740',
        callout: 'Curry Power!',
      },
      {
        id: 'midorenger',
        name: 'Midorenger',
        series: 'Gorenger',
        year: '1975',
        roleLabel: 'Green',
        src: midorengerUrl,
        crop: [78, 114, 305, 399],
        accent: '#00e676',
        callout: 'Midomerang!',
      },
      {
        id: 'momorenger',
        name: 'Momorenger',
        series: 'Gorenger',
        year: '1975',
        roleLabel: 'Pink',
        src: momorengerUrl,
        crop: [61, 114, 338, 399],
        accent: '#ff66b2',
        callout: 'Iikoto!',
      },
    ],
  },
  {
    seasonLabel: 'Flashman (1986)',
    baseSize: 46,
    mergePoints: 30,
    variants: [
      {
        id: 'red-flash',
        name: 'Red Flash',
        series: 'Flashman',
        year: '1986',
        roleLabel: 'Red',
        src: redFlashUrl,
        crop: [61, 114, 340, 399],
        accent: '#40c4ff',
        callout: 'Prism Flash!',
      },
      {
        id: 'blue-flash',
        name: 'Blue Flash',
        series: 'Flashman',
        year: '1986',
        roleLabel: 'Blue',
        src: blueFlashUrl,
        crop: [53, 114, 354, 399],
        accent: '#29b6f6',
        callout: 'Star Condor!',
      },
      {
        id: 'green-flash',
        name: 'Green Flash',
        series: 'Flashman',
        year: '1986',
        roleLabel: 'Green',
        src: greenFlashUrl,
        crop: [53, 114, 355, 399],
        accent: '#00e676',
        callout: 'Prism Kaiser!',
      },
      {
        id: 'yellow-flash',
        name: 'Yellow Flash',
        series: 'Flashman',
        year: '1986',
        roleLabel: 'Yellow',
        src: yellowFlashUrl,
        crop: [54, 114, 353, 399],
        accent: '#ffd740',
        callout: 'Prism Baton!',
      },
      {
        id: 'pink-flash',
        name: 'Pink Flash',
        series: 'Flashman',
        year: '1986',
        roleLabel: 'Pink',
        src: pinkFlashUrl,
        crop: [56, 114, 349, 399],
        accent: '#ff66b2',
        callout: 'Prism Boots!',
      },
    ],
  },
  {
    seasonLabel: 'Maskman (1987)',
    baseSize: 56,
    mergePoints: 60,
    variants: [
      {
        id: 'red-mask',
        name: 'Red Mask',
        series: 'Maskman',
        year: '1987',
        roleLabel: 'Red',
        src: redMaskUrl,
        crop: [79, 114, 303, 399],
        accent: '#ff6b6b',
        callout: 'Aura Power!',
      },
      {
        id: 'blue-mask',
        name: 'Blue Mask',
        series: 'Maskman',
        year: '1987',
        roleLabel: 'Blue',
        src: blueMaskUrl,
        crop: [83, 114, 294, 399],
        accent: '#448aff',
        callout: 'Aura Blue!',
      },
      {
        id: 'black-mask',
        name: 'Black Mask',
        series: 'Maskman',
        year: '1987',
        roleLabel: 'Black',
        src: blackMaskUrl,
        crop: [84, 114, 293, 399],
        accent: '#90a4ae',
        callout: 'Masky Rod!',
      },
    ],
  },
  {
    seasonLabel: 'Zyuranger (1992)',
    baseSize: 68,
    mergePoints: 100,
    variants: [
      {
        id: 'tyranno-ranger',
        name: 'Tyranno Ranger',
        series: 'Zyuranger',
        year: '1992',
        roleLabel: 'Red',
        src: tyrannoUrl,
        crop: [80, 114, 301, 399],
        accent: '#ffa726',
        callout: 'Dino Buckler!',
      },
      {
        id: 'tricera-ranger',
        name: 'Tricera Ranger',
        series: 'Zyuranger',
        year: '1992',
        roleLabel: 'Blue',
        src: triceraUrl,
        crop: [82, 114, 297, 399],
        accent: '#2979ff',
        callout: 'Tricera Lance!',
      },
    ],
  },
  {
    seasonLabel: 'Hurricaneger (2002)',
    baseSize: 81,
    mergePoints: 150,
    variants: [
      {
        id: 'hurricane-red',
        name: 'Hurricane Red',
        series: 'Hurricaneger',
        year: '2002',
        roleLabel: 'Red',
        src: hurricaneUrl,
        crop: [70, 114, 321, 399],
        accent: '#ffd54f',
        callout: 'Shinobi Change!',
      },
      {
        id: 'hurricane-blue',
        name: 'Hurricane Blue',
        series: 'Hurricaneger',
        year: '2002',
        roleLabel: 'Blue',
        src: hurricaneBlueUrl,
        crop: [80, 114, 300, 399],
        accent: '#40c4ff',
        callout: 'Sonic Megaphone!',
      },
      {
        id: 'kabuto-raiger',
        name: 'Kabuto Raiger',
        series: 'Hurricaneger',
        year: '2002',
        roleLabel: 'Gouraiger',
        src: kabutoRaigerUrl,
        crop: [108, 114, 244, 399],
        accent: '#e53935',
        callout: 'Jinrai!',
        colliderCircles: [
          { x: 0, y: 0.04, r: 0.44 },
          { x: 0, y: 0.25, r: 0.34 },
          { x: 0, y: -0.32, r: 0.16 },
        ],
      },
      {
        id: 'kuwaga-raiger',
        name: 'Kuwaga Raiger',
        series: 'Hurricaneger',
        year: '2002',
        roleLabel: 'Gouraiger',
        src: kuwagaRaigerUrl,
        crop: [94, 114, 273, 399],
        accent: '#3949ab',
        callout: 'Ikazuchi!',
        colliderCircles: [
          { x: 0, y: 0.04, r: 0.44 },
          { x: 0, y: 0.24, r: 0.34 },
          { x: -0.18, y: -0.32, r: 0.14 },
          { x: 0.18, y: -0.32, r: 0.14 },
        ],
      },
    ],
  },
  {
    seasonLabel: 'Magiranger (2005)',
    baseSize: 96,
    mergePoints: 210,
    variants: [
      {
        id: 'magired',
        name: 'MagiRed',
        series: 'Magiranger',
        year: '2005',
        roleLabel: 'Red',
        src: magiredUrl,
        crop: [123, 189, 674, 864],
        accent: '#ff5252',
        callout: 'Maagi Magi!',
        colliderCircles: [
          { x: 0, y: -0.09, r: 0.45 },
          { x: 0, y: 0.22, r: 0.33 },
        ],
      },
      {
        id: 'magiblue',
        name: 'MagiBlue',
        series: 'Magiranger',
        year: '2005',
        roleLabel: 'Blue',
        src: magiblueUrl,
        crop: [81, 114, 298, 399],
        accent: '#2979ff',
        callout: 'Maagi Giruma!',
        colliderCircles: [
          { x: 0, y: -0.08, r: 0.45 },
          { x: 0, y: 0.22, r: 0.33 },
        ],
      },
      {
        id: 'magigreen',
        name: 'MagiGreen',
        series: 'Magiranger',
        year: '2005',
        roleLabel: 'Green',
        src: magigreenUrl,
        crop: [78, 114, 304, 399],
        accent: '#00e676',
        callout: 'Magi Bolt!',
        colliderCircles: [
          { x: 0, y: -0.08, r: 0.45 },
          { x: 0, y: 0.22, r: 0.33 },
        ],
      },
      {
        id: 'magiyellow',
        name: 'MagiYellow',
        series: 'Magiranger',
        year: '2005',
        roleLabel: 'Yellow',
        src: magiyellowUrl,
        crop: [92, 114, 277, 399],
        accent: '#ffd740',
        callout: 'Magi Thunder!',
        colliderCircles: [
          { x: 0, y: -0.08, r: 0.45 },
          { x: 0, y: 0.22, r: 0.33 },
        ],
      },
      {
        id: 'magipink',
        name: 'MagiPink',
        series: 'Magiranger',
        year: '2005',
        roleLabel: 'Pink',
        src: magipinkUrl,
        crop: [86, 114, 288, 399],
        accent: '#ff66b2',
        callout: 'Magi Wind!',
        colliderCircles: [
          { x: 0, y: -0.08, r: 0.45 },
          { x: 0, y: 0.22, r: 0.33 },
        ],
      },
    ],
  },
  {
    seasonLabel: 'Gekiranger (2007)',
    baseSize: 112,
    mergePoints: 280,
    variants: [
      {
        id: 'geki-red',
        name: 'Geki Red',
        series: 'Gekiranger',
        year: '2007',
        roleLabel: 'Red',
        src: gekiUrl,
        crop: [60, 97, 342, 416],
        accent: '#ff7043',
        callout: 'Beast-On!',
        colliderCircles: [
          { x: 0, y: -0.08, r: 0.46 },
          { x: 0, y: 0.22, r: 0.34 },
        ],
      },
      {
        id: 'geki-blue',
        name: 'Geki Blue',
        series: 'Gekiranger',
        year: '2007',
        roleLabel: 'Blue',
        src: gekiBlueUrl,
        crop: [75, 114, 311, 399],
        accent: '#2979ff',
        callout: 'Geki Tonfa!',
      },
    ],
  },
  {
    seasonLabel: 'Go-Onger (2008)',
    baseSize: 129,
    mergePoints: 360,
    variants: [
      {
        id: 'go-on-red',
        name: 'Go-On Red',
        series: 'Go-Onger',
        year: '2008',
        roleLabel: 'Red',
        src: goOnUrl,
        crop: [71, 114, 319, 399],
        accent: '#ffea00',
        callout: 'Mach Full!',
      },
      {
        id: 'go-on-blue',
        name: 'Go-On Blue',
        series: 'Go-Onger',
        year: '2008',
        roleLabel: 'Blue',
        src: goOnBlueUrl,
        crop: [60, 114, 341, 399],
        accent: '#00b0ff',
        callout: 'Bus-On!',
      },
    ],
  },
  {
    seasonLabel: 'Shinkenger (2009)',
    baseSize: 148,
    mergePoints: 450,
    variants: [
      {
        id: 'shinken-red',
        name: 'Shinken Red',
        series: 'Shinkenger',
        year: '2009',
        roleLabel: 'Red',
        src: shinkenUrl,
        crop: [141, 209, 638, 843],
        accent: '#ff1744',
        callout: 'Ippitsu Soujou!',
        colliderCircles: [
          { x: 0, y: -0.08, r: 0.44 },
          { x: 0, y: 0.23, r: 0.32 },
        ],
      },
      {
        id: 'shinken-blue',
        name: 'Shinken Blue',
        series: 'Shinkenger',
        year: '2009',
        roleLabel: 'Blue',
        src: shinkenBlueUrl,
        crop: [51, 114, 358, 399],
        accent: '#2979ff',
        callout: 'Water Arrow!',
        colliderCircles: [
          { x: 0, y: -0.09, r: 0.39 },
          { x: 0, y: 0.23, r: 0.31 },
          { x: 0, y: -0.35, r: 0.14 },
          { x: -0.35, y: -0.11, r: 0.14 },
          { x: 0.35, y: -0.11, r: 0.14 },
        ],
      },
    ],
  },
  {
    seasonLabel: 'Gokaiger (2011)',
    baseSize: 169,
    mergePoints: 550,
    variants: [
      {
        id: 'gokai-red',
        name: 'Gokai Red',
        series: 'Gokaiger',
        year: '2011',
        roleLabel: 'Red',
        src: gokaiUrl,
        crop: [114, 167, 692, 884],
        accent: '#ffd740',
        callout: 'Gokai Change!',
        colliderCircles: [
          { x: 0, y: -0.05, r: 0.44 },
          { x: 0, y: 0.23, r: 0.32 },
          { x: 0, y: -0.31, r: 0.22 },
        ],
      },
      {
        id: 'gokai-blue',
        name: 'Gokai Blue',
        series: 'Gokaiger',
        year: '2011',
        roleLabel: 'Blue',
        src: gokaiBlueUrl,
        crop: [73, 114, 315, 399],
        accent: '#2979ff',
        callout: 'Gokai Saber!',
        colliderCircles: [
          { x: 0, y: -0.05, r: 0.44 },
          { x: 0, y: 0.23, r: 0.32 },
          { x: 0, y: -0.31, r: 0.22 },
        ],
      },
    ],
  },
  {
    seasonLabel: 'Especiais / 6º Rangers',
    baseSize: 192,
    mergePoints: 1000,
    variants: [
      {
        id: 'akared',
        name: 'AkaRed',
        series: 'Espírito Red',
        year: '30º Aniv.',
        roleLabel: 'Especial',
        src: akaredUrl,
        crop: [78, 114, 305, 399],
        accent: '#ffe066',
        callout: 'Alma Sentai!',
      },
      {
        id: 'dragon-ranger',
        name: 'Dragon Ranger',
        series: 'Zyuranger',
        year: '1992 • 6º',
        roleLabel: '6º Ranger',
        src: dragonRangerUrl,
        crop: [89, 114, 282, 399],
        accent: '#00e676',
        callout: 'Zyusouken!',
      },
      {
        id: 'go-on-silver',
        name: 'Go-On Silver',
        series: 'Go-Onger',
        year: '2008 • 6º',
        roleLabel: '6º Ranger',
        src: goOnSilverUrl,
        crop: [55, 114, 350, 399],
        accent: '#cfd8dc',
        callout: 'Wing Trigger!',
        colliderCircles: [
          { x: 0, y: -0.01, r: 0.39 },
          { x: 0, y: 0.22, r: 0.34 },
          { x: 0, y: -0.35, r: 0.13 },
          { x: -0.35, y: 0.25, r: 0.13 },
          { x: 0.35, y: 0.25, r: 0.13 },
        ],
      },
      {
        id: 'shinken-gold',
        name: 'Shinken Gold',
        series: 'Shinkenger',
        year: '2009 • 6º',
        roleLabel: '6º Ranger',
        src: shinkenGoldUrl,
        crop: [46, 114, 369, 399],
        accent: '#ffd740',
        callout: 'Ikkan Kenjou!',
        colliderCircles: [
          { x: 0, y: -0.07, r: 0.37 },
          { x: 0, y: 0.23, r: 0.30 },
          { x: 0, y: -0.35, r: 0.13 },
          { x: -0.35, y: -0.01, r: 0.14 },
          { x: 0.35, y: -0.01, r: 0.14 },
        ],
      },
      {
        id: 'shurikenger',
        name: 'Shurikenger',
        series: 'Hurricaneger',
        year: '2002 • 6º',
        roleLabel: '6º Ranger',
        src: shurikengerUrl,
        crop: [73, 114, 315, 399],
        accent: '#00e676',
        callout: 'Tenkuu Ninja!',
      },
      {
        id: 'magishine',
        name: 'MagiShine',
        series: 'Magiranger',
        year: '2005 • 6º',
        roleLabel: '6º Ranger',
        src: magishineUrl,
        crop: [87, 114, 286, 399],
        accent: '#ffd740',
        callout: 'Goludiiro!',
        colliderCircles: [
          { x: 0, y: -0.06, r: 0.46 },
          { x: 0, y: 0.22, r: 0.35 },
          { x: 0, y: -0.33, r: 0.20 },
        ],
      },
      {
        id: 'go-on-gold',
        name: 'Go-On Gold',
        series: 'Go-Onger',
        year: '2008 • 6º',
        roleLabel: '6º Ranger',
        src: goOnGoldUrl,
        crop: [89, 114, 283, 399],
        accent: '#ffd740',
        callout: 'Take Off!',
        colliderCircles: [
          { x: 0, y: -0.01, r: 0.47 },
          { x: 0, y: 0.22, r: 0.36 },
          { x: 0, y: -0.36, r: 0.14 },
        ],
      },
      {
        id: 'gokai-silver',
        name: 'Gokai Silver',
        series: 'Gokaiger',
        year: '2011 • 6º',
        roleLabel: '6º Ranger',
        src: gokaiSilverUrl,
        crop: [74, 114, 312, 399],
        accent: '#e0f7fa',
        callout: 'Gokai Cellular!',
      },
    ],
  },
];

export const TIER_SLOTS: TierSlot[] = RAW_TIERS.map((rawTier, tier) => ({
  tier,
  seasonLabel: rawTier.seasonLabel,
  baseSize: rawTier.baseSize,
  mergePoints: rawTier.mergePoints,
  variants: rawTier.variants.map((v) => {
    const aspect = v.crop[2] / v.crop[3];
    const width = Math.round(rawTier.baseSize * Math.sqrt(aspect));
    const height = Math.round(rawTier.baseSize / Math.sqrt(aspect));
    return {
      ...v,
      tier,
      width,
      height,
      mergePoints: rawTier.mergePoints,
    };
  }),
}));

/** Currently equipped helmet per tier (updated when user changes selection in Inventário) */
export const HELMET_TIERS: HelmetVariant[] = TIER_SLOTS.map((slot) => slot.variants[0]);

export function isVariantUnlocked(variant: HelmetVariant): boolean {
  if (isAllUnlocked() || hasUnlockedHelmet(variant.id)) return true;
  const starter = TIER_SLOTS[variant.tier]?.variants[0];
  return Boolean(starter && starter.id === variant.id);
}

export function applySelectedHelmets(selectedVariants: Record<number, string>): void {
  for (let i = 0; i < TIER_SLOTS.length; i++) {
    const slot = TIER_SLOTS[i];
    const chosenId = selectedVariants[i];
    const found = slot.variants.find((v) => v.id === chosenId && isVariantUnlocked(v)) ?? slot.variants[0];
    HELMET_TIERS[i] = found;
  }
}

/** Only the first 5 tiers appear in the random drop queue */
export const MAX_DROP_TIER = 4;

/** Bonus awarded when two max-tier (Tier 11) helmets collide and vanish */
export const SUPREME_FINISHER_POINTS = 1500;

export interface VariantSprite {
  cropped: HTMLCanvasElement;
  dataUrl: string;
}

export interface LoadedSprites {
  /** Active cropped canvases indexed by tier (0..10), synced with HELMET_TIERS */
  cropped: HTMLCanvasElement[];
  /** Active dataUrls indexed by tier (0..10), synced with HELMET_TIERS */
  dataUrls: string[];
  /** All preloaded variant sprites keyed by variant.id */
  byVariantId: Map<string, VariantSprite>;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Falha ao carregar imagem: ${src}`));
    img.src = src;
  });
}

export async function preloadHelmetSprites(): Promise<LoadedSprites> {
  const allVariants = TIER_SLOTS.flatMap((slot) => slot.variants);
  const images = await Promise.all(allVariants.map((v) => loadImage(v.src)));
  const byVariantId = new Map<string, VariantSprite>();

  for (let i = 0; i < allVariants.length; i++) {
    const variant = allVariants[i];
    const [sx, sy, sw, sh] = variant.crop;
    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(images[i], sx, sy, sw, sh, 0, 0, sw, sh);
    }
    byVariantId.set(variant.id, {
      cropped: canvas,
      dataUrl: canvas.toDataURL('image/png'),
    });
  }

  const sprites: LoadedSprites = {
    cropped: [],
    dataUrls: [],
    byVariantId,
  };
  syncActiveSprites(sprites);
  return sprites;
}

export function syncActiveSprites(sprites: LoadedSprites): void {
  sprites.cropped = HELMET_TIERS.map((h) => sprites.byVariantId.get(h.id)!.cropped);
  sprites.dataUrls = HELMET_TIERS.map((h) => sprites.byVariantId.get(h.id)!.dataUrl);
}
