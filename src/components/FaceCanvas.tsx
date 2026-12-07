import { useMemo } from 'react';
import { renderCategoryPreviewSvg, renderFaceSvg } from '../engine/faceRenderer';
import { svgToDataUrl } from '../engine/exportUtils';
import type { FaceRecipe } from '../engine/types';

interface FaceCanvasProps {
  recipe: FaceRecipe;
  alt?: string;
  className?: string;
  showGuides?: boolean;
  focus?: 'full' | 'eyes' | 'nose' | 'mouth' | 'hair' | 'facial-hair' | 'kit';
  idPrefix?: string;
  testId?: string;
}

export function FaceCanvas({
  recipe,
  alt = '2D Athlete Portrait',
  className = 'w-full h-full object-contain',
  showGuides = false,
  focus,
  idPrefix = 'pf',
  testId,
}: FaceCanvasProps) {
  const dataUrl = useMemo(() => {
    const svg = focus
      ? renderCategoryPreviewSvg(recipe, focus, idPrefix)
      : renderFaceSvg(recipe, { includeXmlns: true, idPrefix, showGuides });
    return svgToDataUrl(svg);
  }, [recipe, focus, idPrefix, showGuides]);

  return (
    <img
      src={dataUrl}
      alt={alt}
      data-testid={testId}
      className={className}
      draggable={false}
    />
  );
}
