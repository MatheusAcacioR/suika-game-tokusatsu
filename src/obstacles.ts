import metalBeamUrl from '../assets/kenney_physics-assets/PNG/Metal elements/elementMetal013.png';
import metalBlockUrl from '../assets/kenney_physics-assets/PNG/Metal elements/elementMetal011.png';
import metalPillarUrl from '../assets/kenney_physics-assets/PNG/Metal elements/elementMetal017.png';
import metalTriangleUrl from '../assets/kenney_physics-assets/PNG/Metal elements/elementMetal000.png';
import metalCircleUrl from '../assets/kenney_physics-assets/PNG/Metal elements/elementMetal002.png';

import stoneBeamUrl from '../assets/kenney_physics-assets/PNG/Stone elements/elementStone013.png';
import stoneBlockUrl from '../assets/kenney_physics-assets/PNG/Stone elements/elementStone011.png';
import stoneTriangleUrl from '../assets/kenney_physics-assets/PNG/Stone elements/elementStone000.png';
import stoneCircleUrl from '../assets/kenney_physics-assets/PNG/Stone elements/elementStone002.png';

import glassIceRingUrl from '../assets/kenney_physics-assets/PNG/Glass elements/elementGlass011.png';
import glassBlockUrl from '../assets/kenney_physics-assets/PNG/Glass elements/elementGlass012.png';
import starGoldUrl from '../assets/kenney_physics-assets/PNG/Other/starGold.png';

export interface KenneySprites {
  metalBeam: HTMLImageElement;
  metalBlock: HTMLImageElement;
  metalPillar: HTMLImageElement;
  metalTriangle: HTMLImageElement;
  metalCircle: HTMLImageElement;
  stoneBeam: HTMLImageElement;
  stoneBlock: HTMLImageElement;
  stoneTriangle: HTMLImageElement;
  stoneCircle: HTMLImageElement;
  glassIceRing: HTMLImageElement;
  glassBlock: HTMLImageElement;
  starGoldSrc: string;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Falha ao carregar asset Kenney: ${src}`));
    img.src = src;
  });
}

export async function preloadKenneySprites(): Promise<KenneySprites> {
  const [
    metalBeam,
    metalBlock,
    metalPillar,
    metalTriangle,
    metalCircle,
    stoneBeam,
    stoneBlock,
    stoneTriangle,
    stoneCircle,
    glassIceRing,
    glassBlock,
  ] = await Promise.all([
    loadImg(metalBeamUrl),
    loadImg(metalBlockUrl),
    loadImg(metalPillarUrl),
    loadImg(metalTriangleUrl),
    loadImg(metalCircleUrl),
    loadImg(stoneBeamUrl),
    loadImg(stoneBlockUrl),
    loadImg(stoneTriangleUrl),
    loadImg(stoneCircleUrl),
    loadImg(glassIceRingUrl),
    loadImg(glassBlockUrl),
  ]);

  return {
    metalBeam,
    metalBlock,
    metalPillar,
    metalTriangle,
    metalCircle,
    stoneBeam,
    stoneBlock,
    stoneTriangle,
    stoneCircle,
    glassIceRing,
    glassBlock,
    starGoldSrc: starGoldUrl,
  };
}
