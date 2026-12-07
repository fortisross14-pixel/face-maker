import { useState } from 'react';
import {
  Check,
  Dices,
  FileJson,
  Grid2x2,
  Pencil,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  BACKDROP_STYLES,
  KIT_COLOR_PRESETS,
  KIT_STYLES,
} from '../engine/catalog';
import {
  downloadTextFile,
  generateSpriteSheet,
  triggerDownload,
} from '../engine/exportUtils';
import { generateBatchSquad } from '../engine/generator';
import type { AthleteProfile, BatchGenerationSpec } from '../engine/types';
import { FaceCanvas } from './FaceCanvas';

const SPORTS = ['Fighting', 'Football', 'Basketball', 'Baseball', 'American Football', 'Hockey'];
const COUNTS = [4, 8, 12, 16, 24];

interface BatchGeneratorViewProps {
  onAddBatchToRoster: (athletes: AthleteProfile[]) => void;
  onEditInStudio: (athlete: AthleteProfile) => void;
}

const INITIAL_SPEC: BatchGenerationSpec = {
  count: 8,
  seed: 'fight-card-2026',
  sport: 'Fighting',
  kitStyle: 'fighter-bare',
  kitPrimary: '#B91C1C',
  kitSecondary: '#FEF3C7',
  backdrop: 'studio-light',
  facialHairChance: 0.45,
  accessoryChance: 0.3,
  uniformKit: false,
};

export function BatchGeneratorView({
  onAddBatchToRoster,
  onEditInStudio,
}: BatchGeneratorViewProps) {
  const [spec, setSpec] = useState<BatchGenerationSpec>(INITIAL_SPEC);
  const [squad, setSquad] = useState<AthleteProfile[]>(() =>
    generateBatchSquad(INITIAL_SPEC)
  );
  const [addedNotice, setAddedNotice] = useState(false);
  const [exportingSheet, setExportingSheet] = useState(false);

  const handleGenerate = (nextSpec: BatchGenerationSpec = spec) => {
    const cleanSeed = nextSpec.seed.trim() || 'squad-01';
    const normalized = { ...nextSpec, seed: cleanSeed };
    setSpec(normalized);
    setSquad(generateBatchSquad(normalized));
    setAddedNotice(false);
  };

  const handleNewSeed = () => {
    const randomCode = Math.random().toString(36).slice(2, 7);
    const next = { ...spec, seed: `squad-${randomCode}` };
    handleGenerate(next);
  };

  const handleAddAll = () => {
    onAddBatchToRoster(squad);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2400);
  };

  const handleExportSpriteSheet = async () => {
    if (squad.length === 0) return;
    setExportingSheet(true);
    try {
      const cols = squad.length <= 4 ? squad.length : 4;
      const sheet = await generateSpriteSheet(squad, 256, cols);
      triggerDownload(`${spec.seed}-spritesheet.png`, sheet.pngDataUrl);
      downloadTextFile(
        `${spec.seed}-atlas.json`,
        JSON.stringify(sheet.atlasJson, null, 2)
      );
    } finally {
      setExportingSheet(false);
    }
  };

  const handleExportRecipes = () => {
    downloadTextFile(
      `${spec.seed}-recipes.json`,
      JSON.stringify({ spec, athletes: squad }, null, 2)
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-6 items-start">
      {/* Left Config Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div>
          <h1 className="text-base font-bold text-slate-900">Batch Squad Generator</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate deterministic rosters of unique athletes from a single seed.
          </p>
        </div>

        {/* Squad Size */}
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-2">
            Squad Size
          </span>
          <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 rounded-lg">
            {COUNTS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSpec({ ...spec, count: c })}
                className={`py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors ${
                  spec.count === c
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Deterministic Seed */}
        <div>
          <label htmlFor="batch-seed" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Deterministic Seed
          </label>
          <div className="flex gap-2">
            <input
              id="batch-seed"
              type="text"
              value={spec.seed}
              onChange={(e) => setSpec({ ...spec, seed: e.target.value })}
              className="flex-1 min-w-0 px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
            <button
              type="button"
              onClick={handleNewSeed}
              aria-label="Generate random seed"
              title="New random seed"
              className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Dices className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Sport */}
        <div>
          <label htmlFor="batch-sport" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Sport & Positions
          </label>
          <select
            id="batch-sport"
            value={spec.sport}
            onChange={(e) => setSpec({ ...spec, sport: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
          >
            {SPORTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Uniform Team Kit */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs font-semibold text-slate-700">Uniform Team Kit</span>
            <input
              type="checkbox"
              checked={spec.uniformKit}
              onChange={(e) => setSpec({ ...spec, uniformKit: e.target.checked })}
              className="w-4 h-4 accent-teal-700 rounded cursor-pointer"
            />
          </label>

          {spec.uniformKit && (
            <>
              <div>
                <label htmlFor="batch-kit-style" className="block text-xs text-slate-600 mb-1">
                  Jersey Cut
                </label>
                <select
                  id="batch-kit-style"
                  value={spec.kitStyle}
                  onChange={(e) =>
                    setSpec({
                      ...spec,
                      kitStyle: e.target.value as BatchGenerationSpec['kitStyle'],
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
                >
                  {KIT_STYLES.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                {KIT_COLOR_PRESETS.slice(0, 8).map((preset) => {
                  const active =
                    spec.kitPrimary === preset.primary &&
                    spec.kitSecondary === preset.secondary;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-label={`Batch kit ${preset.label}`}
                      onClick={() =>
                        setSpec({
                          ...spec,
                          kitPrimary: preset.primary,
                          kitSecondary: preset.secondary,
                        })
                      }
                      className={`w-7 h-7 rounded-md border ${
                        active ? 'ring-2 ring-teal-700 ring-offset-1 border-slate-900' : 'border-slate-300'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${preset.primary} 55%, ${preset.secondary} 55%)`,
                      }}
                    />
                  );
                })}
              </div>
            </>
          )}

          <div>
            <label htmlFor="batch-backdrop" className="block text-xs text-slate-600 mb-1">
              Backdrop Mode
            </label>
            <select
              id="batch-backdrop"
              value={spec.backdrop}
              onChange={(e) =>
                setSpec({
                  ...spec,
                  backdrop: e.target.value as BatchGenerationSpec['backdrop'],
                })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
            >
              {BACKDROP_STYLES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Feature Probabilities */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="batch-fh" className="text-xs font-semibold text-slate-700">
                Facial Hair Rate
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {Math.round(spec.facialHairChance * 100)}%
              </span>
            </div>
            <input
              id="batch-fh"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={spec.facialHairChance}
              onChange={(e) =>
                setSpec({ ...spec, facialHairChance: Number(e.target.value) })
              }
              className="w-full accent-teal-700 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="batch-acc" className="text-xs font-semibold text-slate-700">
                Accessories Rate
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {Math.round(spec.accessoryChance * 100)}%
              </span>
            </div>
            <input
              id="batch-acc"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={spec.accessoryChance}
              onChange={(e) =>
                setSpec({ ...spec, accessoryChance: Number(e.target.value) })
              }
              className="w-full accent-teal-700 cursor-pointer"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleGenerate()}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors"
        >
          <Users className="w-4 h-4" aria-hidden="true" />
          Generate Squad
        </button>
      </section>

      {/* Right Generated Grid */}
      <section className="space-y-4 min-w-0">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Generated Squad ({squad.length})
            </h2>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              seed: {spec.seed} · {spec.sport}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAddAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {addedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                  Added to Roster
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add All to Roster
                </>
              )}
            </button>
            <button
              type="button"
              disabled={exportingSheet}
              onClick={handleExportSpriteSheet}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
              {exportingSheet ? 'Packing…' : 'Sprite Sheet'}
            </button>
            <button
              type="button"
              onClick={handleExportRecipes}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
              Recipes JSON
            </button>
          </div>
        </div>

        <div
          data-testid="batch-grid"
          className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5"
        >
          {squad.map((player) => (
            <div
              key={player.id}
              className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="aspect-square w-full rounded-lg overflow-hidden border border-slate-100 checkerboard-bg mb-2.5">
                  <FaceCanvas
                    recipe={player.recipe}
                    idPrefix={`batch-${player.id}`}
                    alt={player.name}
                  />
                </div>
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {player.name}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  #{player.number} · {player.position}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onEditInStudio(player)}
                aria-label={`Customize ${player.name} in Studio`}
                className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
                Customize
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
