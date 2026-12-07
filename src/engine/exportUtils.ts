import { renderFaceSvg } from './faceRenderer';
import type { AthleteProfile, FaceRecipe } from './types';

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function renderRecipeToPngDataUrl(
  recipe: FaceRecipe,
  size: number = 256
): Promise<string> {
  const svg = renderFaceSvg(recipe, { size, includeXmlns: true, idPrefix: 'exp' });
  const img = new Image();
  img.crossOrigin = 'anonymous';
  const url = svgToDataUrl(svg);

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to rasterize SVG portrait.'));
    img.src = url;
  });

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(img, 0, 0, size, size);
  return canvas.toDataURL('image/png');
}

export function triggerDownload(filename: string, href: string): void {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string = 'application/json'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  triggerDownload(filename, url);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadRecipePng(
  recipe: FaceRecipe,
  filename: string,
  size: number = 256
): Promise<void> {
  const dataUrl = await renderRecipeToPngDataUrl(recipe, size);
  triggerDownload(filename, dataUrl);
}

export function downloadRecipeSvg(recipe: FaceRecipe, filename: string): void {
  const svg = renderFaceSvg(recipe, { size: 256, includeXmlns: true, idPrefix: 'pf' });
  downloadTextFile(filename, svg, 'image/svg+xml;charset=utf-8');
}

export interface SpriteSheetExport {
  pngDataUrl: string;
  atlasJson: {
    meta: {
      app: string;
      tileSize: number;
      columns: number;
      rows: number;
      width: number;
      height: number;
      count: number;
    };
    frames: Array<{
      id: string;
      name: string;
      position: string;
      number: number;
      x: number;
      y: number;
      w: number;
      h: number;
      recipe: FaceRecipe;
    }>;
  };
}

export async function generateSpriteSheet(
  athletes: AthleteProfile[],
  tileSize: number = 256,
  columns: number = 4
): Promise<SpriteSheetExport> {
  const cols = Math.max(1, Math.min(columns, athletes.length || 1));
  const rows = Math.max(1, Math.ceil(athletes.length / cols));
  const width = cols * tileSize;
  const height = rows * tileSize;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.clearRect(0, 0, width, height);

  const frames: SpriteSheetExport['atlasJson']['frames'] = [];

  for (let i = 0; i < athletes.length; i++) {
    const athlete = athletes[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * tileSize;
    const y = row * tileSize;

    const svg = renderFaceSvg(athlete.recipe, {
      size: tileSize,
      includeXmlns: true,
      idPrefix: `sheet-${i}`,
    });
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Failed to rasterize ${athlete.name}`));
      img.src = svgToDataUrl(svg);
    });

    ctx.drawImage(img, x, y, tileSize, tileSize);
    frames.push({
      id: athlete.id,
      name: athlete.name,
      position: athlete.position,
      number: athlete.number,
      x,
      y,
      w: tileSize,
      h: tileSize,
      recipe: athlete.recipe,
    });
  }

  return {
    pngDataUrl: canvas.toDataURL('image/png'),
    atlasJson: {
      meta: {
        app: 'PitchFace Studio',
        tileSize,
        columns: cols,
        rows,
        width,
        height,
        count: athletes.length,
      },
      frames,
    },
  };
}
