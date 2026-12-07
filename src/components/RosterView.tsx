import { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  FileJson,
  Grid2x2,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  downloadRecipePng,
  downloadTextFile,
  generateSpriteSheet,
  triggerDownload,
} from '../engine/exportUtils';
import type { AthleteProfile } from '../engine/types';
import { FaceCanvas } from './FaceCanvas';

interface RosterViewProps {
  roster: AthleteProfile[];
  onLoadInStudio: (athlete: AthleteProfile) => void;
  onDuplicate: (athlete: AthleteProfile) => void;
  onDelete: (id: string) => void;
  onRestoreDefaults: () => void;
}

const SPORT_FILTERS = ['All', 'Fighting', 'Football', 'Basketball', 'Baseball', 'American Football', 'Hockey'];

export function RosterView({
  roster,
  onLoadInStudio,
  onDuplicate,
  onDelete,
  onRestoreDefaults,
}: RosterViewProps) {
  const [query, setQuery] = useState('');
  const [sportFilter, setSportFilter] = useState('All');
  const [exportingSheet, setExportingSheet] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roster.filter((a) => {
      const matchesSport = sportFilter === 'All' || a.sport === sportFilter;
      const matchesQuery =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.position.toLowerCase().includes(q) ||
        String(a.number).includes(q) ||
        a.recipe.hairStyle.includes(q);
      return matchesSport && matchesQuery;
    });
  }, [roster, query, sportFilter]);

  const handleExportSpriteSheet = async () => {
    if (filtered.length === 0) return;
    setExportingSheet(true);
    try {
      const cols = Math.min(4, filtered.length);
      const sheet = await generateSpriteSheet(filtered, 256, cols);
      triggerDownload('pitchface-roster-spritesheet.png', sheet.pngDataUrl);
      downloadTextFile(
        'pitchface-roster-atlas.json',
        JSON.stringify(sheet.atlasJson, null, 2)
      );
    } finally {
      setExportingSheet(false);
    }
  };

  const handleExportJson = () => {
    downloadTextFile('pitchface-roster.json', JSON.stringify(filtered, null, 2));
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Saved Squad Roster</h1>
            <p className="text-xs text-slate-500 tabular-nums">
              {roster.length} athletes saved locally · Click any portrait to edit or export as a game sprite sheet
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={filtered.length === 0 || exportingSheet}
              onClick={handleExportSpriteSheet}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
              {exportingSheet ? 'Packing Atlas…' : 'Export Sprite Sheet'}
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
              Export JSON
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search roster by name or position"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, position, jersey..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto p-1 bg-slate-100 rounded-lg">
            {SPORT_FILTERS.map((sport) => (
              <button
                key={sport}
                type="button"
                onClick={() => setSportFilter(sport)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sportFilter === sport
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sport}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty States */}
      {roster.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">Your roster is empty</h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Create athletes in Studio, generate a full squad in Batch Generator, or restore the sample squad.
          </p>
          <button
            type="button"
            onClick={onRestoreDefaults}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Restore Default Squad
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">No matching athletes</h2>
          <p className="text-sm text-slate-500 mt-1">
            No roster entries match “{query}” in {sportFilter}.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSportFilter('All');
            }}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div
          data-testid="roster-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {filtered.map((athlete) => (
            <article
              key={athlete.id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="aspect-square w-full rounded-lg overflow-hidden border border-slate-100 checkerboard-bg mb-3">
                  <FaceCanvas
                    recipe={athlete.recipe}
                    idPrefix={`roster-${athlete.id}`}
                    alt={athlete.name}
                  />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 truncate">
                  {athlete.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  #{athlete.number} · {athlete.position} · {athlete.sport}
                </p>
              </div>

              <div className="flex items-center justify-between gap-1.5 mt-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onLoadInStudio(athlete)}
                  aria-label={`Edit ${athlete.name} in Studio`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  Edit
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      downloadRecipePng(
                        athlete.recipe,
                        `${athlete.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
                        256
                      )
                    }
                    aria-label={`Download ${athlete.name} PNG`}
                    title="Download PNG"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicate(athlete)}
                    aria-label={`Duplicate ${athlete.name}`}
                    title="Duplicate"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(athlete.id)}
                    aria-label={`Delete ${athlete.name}`}
                    title="Delete"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
