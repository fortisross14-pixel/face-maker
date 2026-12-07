import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Grid,
  RotateCcw,
  Save,
  Shuffle,
} from 'lucide-react';
import {
  ACCESSORY_COLORS,
  ACCESSORY_STYLES,
  BACKDROP_STYLES,
  BROW_STYLES,
  EYE_COLORS,
  EYE_STYLES,
  FACE_SHAPES,
  FACIAL_HAIR_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  KIT_COLOR_PRESETS,
  KIT_STYLES,
  MOUTH_STYLES,
  NOSE_STYLES,
  SKIN_TONES,
  SPORTS_LIST,
} from '../engine/catalog';
import { renderFaceSvg } from '../engine/faceRenderer';
import { downloadRecipePng, downloadRecipeSvg } from '../engine/exportUtils';
import type { FaceRecipe } from '../engine/types';
import { FaceCanvas } from './FaceCanvas';

export type StudioCategory =
  | 'face'
  | 'eyes'
  | 'nose'
  | 'mouth'
  | 'hair'
  | 'facial-hair'
  | 'accessories'
  | 'kit';

const CATEGORIES: { id: StudioCategory; label: string }[] = [
  { id: 'face', label: 'Face' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'nose', label: 'Nose' },
  { id: 'mouth', label: 'Mouth' },
  { id: 'hair', label: 'Hair' },
  { id: 'facial-hair', label: 'Facial Hair' },
  { id: 'accessories', label: 'Accessories' },
  { id: 'kit', label: 'Upper Body' },
];

const SPORTS = SPORTS_LIST;

interface StudioWorkspaceProps {
  recipe: FaceRecipe;
  onChangeRecipe: (next: FaceRecipe) => void;
  athleteName: string;
  athletePosition: string;
  athleteNumber: number;
  athleteSport: string;
  onChangeMeta: (meta: {
    name?: string;
    position?: string;
    number?: number;
    sport?: string;
  }) => void;
  onRandomize: () => void;
  onReset: () => void;
  onSaveToRoster: () => { ok: boolean; error?: string };
  exportSize: number;
  onChangeExportSize: (size: number) => void;
}

export function StudioWorkspace({
  recipe,
  onChangeRecipe,
  athleteName,
  athletePosition,
  athleteNumber,
  athleteSport,
  onChangeMeta,
  onRandomize,
  onReset,
  onSaveToRoster,
  exportSize,
  onChangeExportSize,
}: StudioWorkspaceProps) {
  const [activeCategory, setActiveCategory] = useState<StudioCategory>('face');
  const [showGuides, setShowGuides] = useState(false);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [saveNotice, setSaveNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  );

  const patch = <K extends keyof FaceRecipe>(key: K, value: FaceRecipe[K]) => {
    onChangeRecipe({ ...recipe, [key]: value });
  };

  const handleCopySvg = async () => {
    const svg = renderFaceSvg(recipe, { size: exportSize, includeXmlns: true, idPrefix: 'pf' });
    try {
      await navigator.clipboard.writeText(svg);
      setCopiedSvg(true);
      setTimeout(() => setCopiedSvg(false), 1800);
    } catch {
      downloadRecipeSvg(recipe, `${slugify(athleteName || 'athlete')}.svg`);
    }
  };

  const handleSave = () => {
    const result = onSaveToRoster();
    if (!result.ok) {
      setSaveNotice({ type: 'error', text: result.error ?? 'Unable to save athlete.' });
    } else {
      setSaveNotice({ type: 'ok', text: `Saved "${athleteName.trim()}" to Roster.` });
      setTimeout(() => setSaveNotice(null), 2400);
    }
  };

  const activeSkin = SKIN_TONES.find((s) => s.id === recipe.skinTone);
  const activeHairColor = HAIR_COLORS.find((h) => h.id === recipe.hairColor);
  const activeEyeColor = EYE_COLORS.find((e) => e.id === recipe.eyeColor);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[424px_minmax(0,1fr)] gap-6 items-start">
      {/* Left Column: Portrait Stage + In-Game Scales + Player Details */}
      <section className="flex flex-col gap-5 lg:sticky lg:top-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Portrait Stage</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Front view · 256×256 vector · {recipe.backdrop === 'transparent' ? 'Alpha' : 'Backdrop'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                aria-pressed={showGuides}
                aria-label="Toggle proportion guides"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  showGuides
                    ? 'bg-teal-50 border-teal-600/30 text-teal-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Grid className="w-3.5 h-3.5" aria-hidden="true" />
                Guides
              </button>
              <button
                type="button"
                onClick={onReset}
                aria-label="Reset face to defaults"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                title="Reset face"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Main Square Stage */}
          <div
            data-testid="portrait-stage"
            data-face-shape={recipe.faceShape}
            data-hair-style={recipe.hairStyle}
            data-facial-hair={recipe.facialHair}
            data-accessory={recipe.accessory}
            className={`relative aspect-square w-full rounded-lg overflow-hidden border border-slate-200 ${
              recipe.backdrop === 'transparent' ? 'checkerboard-bg' : 'bg-slate-50'
            }`}
          >
            <FaceCanvas
              recipe={recipe}
              showGuides={showGuides}
              idPrefix="stage"
              alt={`${athleteName || 'Athlete'} front portrait`}
              testId="main-portrait-img"
              className="w-full h-full object-contain"
            />
          </div>

          {/* Primary Stage Actions */}
          <div className="grid grid-cols-2 gap-2.5 mt-4">
            <button
              type="button"
              onClick={onRandomize}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Shuffle className="w-4 h-4" aria-hidden="true" />
              Randomize
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              Save to Roster
            </button>
          </div>

          {saveNotice && (
            <p
              role={saveNotice.type === 'error' ? 'alert' : 'status'}
              className={`mt-3 text-xs font-medium px-3 py-2 rounded-lg border ${
                saveNotice.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-teal-50 border-teal-200 text-teal-800'
              }`}
            >
              {saveNotice.text}
            </p>
          )}

          {/* Export Quick Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-0.5 bg-slate-100 p-1 rounded-lg">
              {[128, 256, 512].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onChangeExportSize(sz)}
                  className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded-md transition-colors whitespace-nowrap ${
                    exportSize === sz
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sz}px
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopySvg}
                aria-label="Copy SVG markup"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                {copiedSvg ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadRecipeSvg(recipe, `${slugify(athleteName || 'athlete')}.svg`)
                }
                aria-label="Download SVG"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                SVG
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadRecipePng(
                    recipe,
                    `${slugify(athleteName || 'athlete')}-${exportSize}px.png`,
                    exportSize
                  )
                }
                aria-label="Download PNG"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                PNG
              </button>
            </div>
          </div>
        </div>

        {/* In-Game Scale Previews */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-slate-900">In-Game Scale Check</h3>
            <span className="text-xs text-slate-500">Readability preview</span>
          </div>
          <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-20 h-20 rounded-lg overflow-hidden border border-slate-200 checkerboard-bg">
                <FaceCanvas recipe={recipe} idPrefix="scale-80" alt="Player card preview" />
              </div>
              <span className="text-[11px] text-slate-500 font-mono tabular-nums">80px · Card</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-12 h-12 rounded-md overflow-hidden border border-slate-200 checkerboard-bg">
                <FaceCanvas recipe={recipe} idPrefix="scale-48" alt="Roster row preview" />
              </div>
              <span className="text-[11px] text-slate-500 font-mono tabular-nums">48px · Row</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-300 checkerboard-bg">
                <FaceCanvas recipe={recipe} idPrefix="scale-32" alt="Mini HUD preview" />
              </div>
              <span className="text-[11px] text-slate-500 font-mono tabular-nums">32px · HUD</span>
            </div>
          </div>
        </div>

        {/* Athlete Profile Metadata */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-xs font-semibold text-slate-900 mb-3">Athlete Profile</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="athlete-name" className="block text-xs font-medium text-slate-600 mb-1">
                Player Name
              </label>
              <input
                id="athlete-name"
                type="text"
                value={athleteName}
                onChange={(e) => {
                  onChangeMeta({ name: e.target.value });
                  if (saveNotice?.type === 'error') setSaveNotice(null);
                }}
                placeholder="e.g. Mateo Alvarez"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
            <div>
              <label htmlFor="athlete-sport" className="block text-xs font-medium text-slate-600 mb-1">
                Sport
              </label>
              <select
                id="athlete-sport"
                value={athleteSport}
                onChange={(e) => onChangeMeta({ sport: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              >
                {SPORTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="athlete-pos" className="block text-xs font-medium text-slate-600 mb-1">
                  Pos
                </label>
                <input
                  id="athlete-pos"
                  type="text"
                  maxLength={4}
                  value={athletePosition}
                  onChange={(e) => onChangeMeta({ position: e.target.value.toUpperCase() })}
                  className="w-full px-2.5 py-2 text-sm font-mono uppercase rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
              </div>
              <div>
                <label htmlFor="athlete-num" className="block text-xs font-medium text-slate-600 mb-1">
                  No.
                </label>
                <input
                  id="athlete-num"
                  type="number"
                  min={0}
                  max={99}
                  value={athleteNumber}
                  onChange={(e) =>
                    onChangeMeta({ number: Math.max(0, Math.min(99, Number(e.target.value) || 0)) })
                  }
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Right Column: Modular Part Builder */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 min-w-0">
        {/* Category Tab Strip */}
        <div
          role="tablist"
          aria-label="Face feature categories"
          className="flex items-center gap-1 overflow-x-auto pb-1 mb-6 border-b border-slate-200"
        >
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 -mb-[5px] transition-colors ${
                  active
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Category Panel Content */}
        {activeCategory === 'face' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Skin Tone</h3>
                <span className="text-xs text-slate-500">{activeSkin?.label}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {SKIN_TONES.map((tone) => {
                  const selected = recipe.skinTone === tone.id;
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      aria-label={`Skin tone ${tone.label}`}
                      aria-pressed={selected}
                      onClick={() => patch('skinTone', tone.id)}
                      className={`w-10 h-10 rounded-lg border transition-transform ${
                        selected
                          ? 'ring-2 ring-teal-700 ring-offset-2 border-slate-900 scale-105'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: tone.base }}
                      title={tone.label}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Face Base Shape</h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {FACE_SHAPES.length} silhouettes
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {FACE_SHAPES.map((opt) => {
                  const selected = recipe.faceShape === opt.id;
                  return (
                    <PartCard
                      key={opt.id}
                      label={opt.label}
                      selected={selected}
                      onClick={() => patch('faceShape', opt.id)}
                    >
                      <FaceCanvas
                        recipe={{ ...recipe, faceShape: opt.id }}
                        focus="full"
                        idPrefix={`face-${opt.id}`}
                        alt=""
                      />
                    </PartCard>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-2">
                  Outline Weight
                </span>
                <div className="inline-flex p-1 bg-slate-100 rounded-lg gap-1">
                  {(['thin', 'standard', 'bold'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => patch('outlineWeight', w)}
                      className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md transition-colors whitespace-nowrap ${
                        recipe.outlineWeight === w
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-2">
                  Shading Style
                </span>
                <div className="inline-flex p-1 bg-slate-100 rounded-lg gap-1">
                  <button
                    type="button"
                    onClick={() => patch('celShading', true)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      recipe.celShading
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Cel Shaded
                  </button>
                  <button
                    type="button"
                    onClick={() => patch('celShading', false)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      !recipe.celShading
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Flat Vector
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeCategory === 'eyes' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Eye Color</h3>
                <span className="text-xs text-slate-500">{activeEyeColor?.label}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {EYE_COLORS.map((c) => {
                  const selected = recipe.eyeColor === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-label={`Eye color ${c.label}`}
                      aria-pressed={selected}
                      onClick={() => patch('eyeColor', c.id)}
                      className={`w-9 h-9 rounded-full border-2 transition-transform ${
                        selected
                          ? 'ring-2 ring-teal-700 ring-offset-2 border-slate-900 scale-105'
                          : 'border-white shadow-xs hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.iris }}
                      title={c.label}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Eye Shape</h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {EYE_STYLES.length} styles
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                {EYE_STYLES.map((opt) => (
                  <PartCard
                    key={opt.id}
                    label={opt.label}
                    selected={recipe.eyeStyle === opt.id}
                    onClick={() => patch('eyeStyle', opt.id)}
                    aspectClass="aspect-[16/9]"
                  >
                    <FaceCanvas
                      recipe={{ ...recipe, eyeStyle: opt.id }}
                      focus="eyes"
                      idPrefix={`eye-${opt.id}`}
                      alt=""
                    />
                  </PartCard>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Eyebrows</h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {BROW_STYLES.length} styles
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {BROW_STYLES.map((opt) => (
                  <PartCard
                    key={opt.id}
                    label={opt.label}
                    selected={recipe.browStyle === opt.id}
                    onClick={() => patch('browStyle', opt.id)}
                    aspectClass="aspect-[16/9]"
                  >
                    <FaceCanvas
                      recipe={{ ...recipe, browStyle: opt.id }}
                      focus="eyes"
                      idPrefix={`brow-${opt.id}`}
                      alt=""
                    />
                  </PartCard>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <RangeControl
                id="eye-spacing"
                label="Eye Spacing"
                value={recipe.eyeSpacing}
                min={-3}
                max={3}
                onChange={(v) => patch('eyeSpacing', v)}
              />
              <RangeControl
                id="brow-height"
                label="Brow Height"
                value={recipe.browHeight}
                min={-3}
                max={3}
                onChange={(v) => patch('browHeight', v)}
              />
            </div>
          </div>
        )}

        {activeCategory === 'nose' && (
          <div className="space-y-4">
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Nose Shape</h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {NOSE_STYLES.length} styles
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {NOSE_STYLES.map((opt) => (
                <PartCard
                  key={opt.id}
                  label={opt.label}
                  selected={recipe.noseStyle === opt.id}
                  onClick={() => patch('noseStyle', opt.id)}
                  aspectClass="aspect-[4/3]"
                >
                  <FaceCanvas
                    recipe={{ ...recipe, noseStyle: opt.id }}
                    focus="nose"
                    idPrefix={`nose-${opt.id}`}
                    alt=""
                  />
                </PartCard>
              ))}
            </div>
          </div>
        )}

        {activeCategory === 'mouth' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Expression & Mouth</h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {MOUTH_STYLES.length} expressions
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                {MOUTH_STYLES.map((opt) => (
                  <PartCard
                    key={opt.id}
                    label={opt.label}
                    selected={recipe.mouthStyle === opt.id}
                    onClick={() => patch('mouthStyle', opt.id)}
                    aspectClass="aspect-[16/9]"
                  >
                    <FaceCanvas
                      recipe={{ ...recipe, mouthStyle: opt.id }}
                      focus="mouth"
                      idPrefix={`mouth-${opt.id}`}
                      alt=""
                    />
                  </PartCard>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 max-w-sm">
              <RangeControl
                id="mouth-height"
                label="Mouth Vertical Position"
                value={recipe.mouthHeight}
                min={-3}
                max={3}
                onChange={(v) => patch('mouthHeight', v)}
              />
            </div>
          </div>
        )}

        {activeCategory === 'hair' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Hair & Facial Hair Color</h3>
                <span className="text-xs text-slate-500">{activeHairColor?.label}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {HAIR_COLORS.map((c) => {
                  const selected = recipe.hairColor === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-label={`Hair color ${c.label}`}
                      aria-pressed={selected}
                      onClick={() => patch('hairColor', c.id)}
                      className={`w-10 h-10 rounded-lg border transition-transform overflow-hidden ${
                        selected
                          ? 'ring-2 ring-teal-700 ring-offset-2 border-slate-900 scale-105'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{
                        background:
                          c.id === 'bleached-tips'
                            ? `linear-gradient(135deg, ${c.highlight} 45%, ${c.base} 55%)`
                            : c.base,
                      }}
                      title={c.label}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Hairstyle</h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {HAIR_STYLES.length} cuts
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {HAIR_STYLES.map((opt) => (
                  <PartCard
                    key={opt.id}
                    label={opt.label}
                    selected={recipe.hairStyle === opt.id}
                    onClick={() => patch('hairStyle', opt.id)}
                    aspectClass="aspect-[5/4]"
                  >
                    <FaceCanvas
                      recipe={{ ...recipe, hairStyle: opt.id }}
                      focus="hair"
                      idPrefix={`hair-${opt.id}`}
                      alt=""
                    />
                  </PartCard>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeCategory === 'facial-hair' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Facial Hair</h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {FACIAL_HAIR_STYLES.length} styles · matches hair color
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                {FACIAL_HAIR_STYLES.map((opt) => (
                  <PartCard
                    key={opt.id}
                    label={opt.label}
                    selected={recipe.facialHair === opt.id}
                    onClick={() => patch('facialHair', opt.id)}
                    aspectClass="aspect-[4/3]"
                  >
                    <FaceCanvas
                      recipe={{ ...recipe, facialHair: opt.id }}
                      focus="facial-hair"
                      idPrefix={`fh-${opt.id}`}
                      alt=""
                    />
                  </PartCard>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeCategory === 'accessories' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Accessory Accent Color</h3>
                <span className="text-xs font-mono text-slate-500">{recipe.accessoryColor}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {ACCESSORY_COLORS.map((c) => {
                  const selected = recipe.accessoryColor.toUpperCase() === c.hex.toUpperCase();
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-label={`Accessory color ${c.label}`}
                      aria-pressed={selected}
                      onClick={() => patch('accessoryColor', c.hex)}
                      className={`w-9 h-9 rounded-lg border transition-transform ${
                        selected
                          ? 'ring-2 ring-teal-700 ring-offset-2 border-slate-900 scale-105'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.label}
                    />
                  );
                })}
                <label className="inline-flex items-center gap-2 ml-2 text-xs text-slate-600">
                  <span>Custom</span>
                  <input
                    type="color"
                    aria-label="Custom accessory color"
                    value={recipe.accessoryColor}
                    onChange={(e) => patch('accessoryColor', e.target.value.toUpperCase())}
                    className="w-8 h-8 rounded cursor-pointer border border-slate-300"
                  />
                </label>
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Sports Gear & Details</h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {ACCESSORY_STYLES.length} options
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {ACCESSORY_STYLES.map((opt) => (
                  <PartCard
                    key={opt.id}
                    label={opt.label}
                    selected={recipe.accessory === opt.id}
                    onClick={() => patch('accessory', opt.id)}
                  >
                    <FaceCanvas
                      recipe={{ ...recipe, accessory: opt.id }}
                      focus="full"
                      idPrefix={`acc-${opt.id}`}
                      alt=""
                    />
                  </PartCard>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeCategory === 'kit' && (
          <div className="space-y-6">
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Team Kit Palette</h3>
                <span className="text-xs font-mono text-slate-500">
                  {recipe.kitPrimary} / {recipe.kitSecondary}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {KIT_COLOR_PRESETS.map((preset) => {
                  const selected =
                    recipe.kitPrimary.toUpperCase() === preset.primary.toUpperCase() &&
                    recipe.kitSecondary.toUpperCase() === preset.secondary.toUpperCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-label={`Team palette ${preset.label}`}
                      aria-pressed={selected}
                      onClick={() =>
                        onChangeRecipe({
                          ...recipe,
                          kitPrimary: preset.primary,
                          kitSecondary: preset.secondary,
                        })
                      }
                      className={`w-10 h-10 rounded-lg border transition-transform overflow-hidden ${
                        selected
                          ? 'ring-2 ring-teal-700 ring-offset-2 border-slate-900 scale-105'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${preset.primary} 55%, ${preset.secondary} 55%)`,
                      }}
                      title={preset.label}
                    />
                  );
                })}
                <div className="flex items-center gap-3 ml-1 pl-3 border-l border-slate-200">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <span>Primary</span>
                    <input
                      type="color"
                      aria-label="Kit primary color"
                      value={recipe.kitPrimary}
                      onChange={(e) => patch('kitPrimary', e.target.value.toUpperCase())}
                      className="w-8 h-8 rounded cursor-pointer border border-slate-300"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <span>Trim</span>
                    <input
                      type="color"
                      aria-label="Kit secondary trim color"
                      value={recipe.kitSecondary}
                      onChange={(e) => patch('kitSecondary', e.target.value.toUpperCase())}
                      className="w-8 h-8 rounded cursor-pointer border border-slate-300"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Upper Body & Fightwear</h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {KIT_STYLES.length} styles · Fighting & Team Sports
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                {KIT_STYLES.map((opt) => (
                  <PartCard
                    key={opt.id}
                    label={opt.label}
                    selected={recipe.kitStyle === opt.id}
                    onClick={() => patch('kitStyle', opt.id)}
                    aspectClass="aspect-[16/9]"
                  >
                    <FaceCanvas
                      recipe={{ ...recipe, kitStyle: opt.id }}
                      focus="kit"
                      idPrefix={`kit-${opt.id}`}
                      alt=""
                    />
                  </PartCard>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Portrait Backdrop</h3>
                <span className="text-xs text-slate-500">
                  Use Transparent Alpha for HUD overlays
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {BACKDROP_STYLES.map((opt) => {
                  const selected = recipe.backdrop === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => patch('backdrop', opt.id)}
                      className={`px-3 py-2.5 text-xs font-medium rounded-lg border text-center transition-colors ${
                        selected
                          ? 'bg-teal-50 border-teal-700 text-teal-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

interface PartCardProps {
  label: string;
  selected: boolean;
  onClick: () => void;
  aspectClass?: string;
  children: React.ReactNode;
}

function PartCard({
  label,
  selected,
  onClick,
  aspectClass = 'aspect-square',
  children,
}: PartCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`group flex flex-col text-left rounded-lg border p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
        selected
          ? 'border-teal-700 bg-teal-50/50'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
      }`}
    >
      <div
        className={`w-full ${aspectClass} rounded-md overflow-hidden bg-slate-50 border border-slate-100`}
      >
        {children}
      </div>
      <span
        className={`mt-2 text-xs font-medium truncate w-full ${
          selected ? 'text-teal-900' : 'text-slate-700 group-hover:text-slate-900'
        }`}
      >
        {label}
      </span>
    </button>
  );
}

interface RangeControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function RangeControl({ id, label, value, min, max, onChange }: RangeControlProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label htmlFor={id} className="text-xs font-semibold text-slate-700">
          {label}
        </label>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {value > 0 ? `+${value}` : value}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-teal-700 cursor-pointer"
      />
    </div>
  );
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'athlete';
}
