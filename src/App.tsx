import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { DEFAULT_RECIPE, getAgentCatalogSchema } from './engine/catalog';
import {
  downloadRecipePng,
  renderRecipeToPngDataUrl,
} from './engine/exportUtils';
import { renderFaceSvg } from './engine/faceRenderer';
import {
  SEEDED_ROSTER,
  generateAthleteName,
  generateBatchSquad,
  generateRandomRecipe,
  queryStringToRecipe,
  validateRecipe,
} from './engine/generator';
import type {
  AthleteProfile,
  BatchGenerationSpec,
  FaceRecipe,
} from './engine/types';
import { AgentApiView } from './components/AgentApiView';
import { BatchGeneratorView } from './components/BatchGeneratorView';
import { RosterView } from './components/RosterView';
import { StudioWorkspace } from './components/StudioWorkspace';

type ActiveTab = 'studio' | 'roster' | 'batch' | 'agent';

const ROSTER_STORAGE_KEY = 'pitchface_roster_v2';

interface PitchFaceAgentApi {
  getCatalog: typeof getAgentCatalogSchema;
  getRecipe: () => FaceRecipe;
  setRecipe: (input: Partial<FaceRecipe>) => { valid: boolean; errors: string[] };
  randomize: (seed?: string) => FaceRecipe;
  exportSvg: (size?: number) => string;
  exportPngDataUrl: (size?: number) => Promise<string>;
  generateBatch: (spec: BatchGenerationSpec) => AthleteProfile[];
}

declare global {
  interface Window {
    PitchFaceAgent?: PitchFaceAgentApi;
  }
}

function loadInitialRoster(): AthleteProfile[] {
  try {
    const raw = localStorage.getItem(ROSTER_STORAGE_KEY);
    if (!raw) return SEEDED_ROSTER;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return SEEDED_ROSTER;
  } catch {
    return SEEDED_ROSTER;
  }
}

function loadInitialRecipe(): FaceRecipe {
  if (typeof window === 'undefined') return DEFAULT_RECIPE;
  const params = new URLSearchParams(window.location.search);
  const seed = params.get('seed');
  if (seed) {
    return generateRandomRecipe(seed);
  }
  const parsed = queryStringToRecipe(window.location.search);
  if (parsed.valid && parsed.recipe) {
    return parsed.recipe;
  }
  return DEFAULT_RECIPE;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [recipe, setRecipe] = useState<FaceRecipe>(loadInitialRecipe);
  const [athleteName, setAthleteName] = useState('Kenji Takahashi');
  const [athletePosition, setAthletePosition] = useState('LW');
  const [athleteNumber, setAthleteNumber] = useState(1);
  const [athleteSport, setAthleteSport] = useState('Fighting');
  const [exportSize, setExportSize] = useState(256);
  const [roster, setRoster] = useState<AthleteProfile[]>(loadInitialRoster);

  useEffect(() => {
    try {
      localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(roster));
    } catch {
      // Ignore storage quota errors
    }
  }, [roster]);

  const handleRandomize = useCallback((customSeed?: string) => {
    const seed =
      customSeed ?? `athlete-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const next = generateRandomRecipe(seed);
    setRecipe(next);
    setAthleteName(generateAthleteName(seed));
    setAthleteNumber((Math.floor(Math.random() * 98) + 1));
    return next;
  }, []);

  // Expose programmatic browser hook for automated agents
  useEffect(() => {
    window.PitchFaceAgent = {
      getCatalog: getAgentCatalogSchema,
      getRecipe: () => recipe,
      setRecipe: (input) => {
        const res = validateRecipe({ ...recipe, ...input });
        if (res.valid && res.recipe) {
          setRecipe(res.recipe);
        }
        return { valid: res.valid, errors: res.errors };
      },
      randomize: (seed) => handleRandomize(seed),
      exportSvg: (size = 256) =>
        renderFaceSvg(recipe, { size, includeXmlns: true, idPrefix: 'agent' }),
      exportPngDataUrl: (size = 256) => renderRecipeToPngDataUrl(recipe, size),
      generateBatch: (spec) => generateBatchSquad(spec),
    };
    return () => {
      delete window.PitchFaceAgent;
    };
  }, [recipe, handleRandomize]);

  const handleSaveToRoster = (): { ok: boolean; error?: string } => {
    const trimmed = athleteName.trim();
    if (!trimmed) {
      return { ok: false, error: 'Enter a player name before saving to Roster.' };
    }
    const profile: AthleteProfile = {
      id: `ath-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: trimmed,
      position: athletePosition.trim() || 'ST',
      number: athleteNumber,
      sport: athleteSport,
      createdAt: new Date().toISOString(),
      recipe: { ...recipe },
    };
    setRoster((prev) => [profile, ...prev]);
    return { ok: true };
  };

  const handleLoadInStudio = (athlete: AthleteProfile) => {
    setRecipe({ ...athlete.recipe });
    setAthleteName(athlete.name);
    setAthletePosition(athlete.position);
    setAthleteNumber(athlete.number);
    setAthleteSport(athlete.sport);
    setActiveTab('studio');
  };

  const handleDuplicate = (athlete: AthleteProfile) => {
    const copy: AthleteProfile = {
      ...athlete,
      id: `ath-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: `${athlete.name} Copy`,
      createdAt: new Date().toISOString(),
      recipe: { ...athlete.recipe },
    };
    setRoster((prev) => [copy, ...prev]);
  };

  const handleDelete = (id: string) => {
    setRoster((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddBatchToRoster = (athletes: AthleteProfile[]) => {
    const timestamp = Date.now().toString(36);
    const cloned = athletes.map((a, i) => ({
      ...a,
      id: `batch-${timestamp}-${i}`,
      createdAt: new Date().toISOString(),
    }));
    setRoster((prev) => [...cloned, ...prev]);
  };

  const handleExportPrimaryPng = () => {
    const safeName =
      athleteName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-') || 'athlete';
    void downloadRecipePng(recipe, `${safeName}-${exportSize}px.png`, exportSize);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900">
      {/* Top Bar Contract: 3 zones, 1 row, gap-8, single-line controls */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#studio"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('studio');
            }}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            PitchFace Studio
          </a>

          <nav
            aria-label="Primary workspace navigation"
            className="flex items-center gap-4 sm:gap-7 overflow-x-auto"
          >
            {(
              [
                { id: 'studio', label: 'Studio' },
                { id: 'roster', label: `Roster (${roster.length})` },
                { id: 'batch', label: 'Batch Generator' },
                { id: 'agent', label: 'Agent API' },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-teal-800 border-teal-700'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleExportPrimaryPng}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Export PNG
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'studio' && (
          <StudioWorkspace
            recipe={recipe}
            onChangeRecipe={setRecipe}
            athleteName={athleteName}
            athletePosition={athletePosition}
            athleteNumber={athleteNumber}
            athleteSport={athleteSport}
            onChangeMeta={(meta) => {
              if (meta.name !== undefined) setAthleteName(meta.name);
              if (meta.position !== undefined) setAthletePosition(meta.position);
              if (meta.number !== undefined) setAthleteNumber(meta.number);
              if (meta.sport !== undefined) setAthleteSport(meta.sport);
            }}
            onRandomize={() => {
              handleRandomize();
            }}
            onReset={() => setRecipe(DEFAULT_RECIPE)}
            onSaveToRoster={handleSaveToRoster}
            exportSize={exportSize}
            onChangeExportSize={setExportSize}
          />
        )}

        {activeTab === 'roster' && (
          <RosterView
            roster={roster}
            onLoadInStudio={handleLoadInStudio}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            onRestoreDefaults={() => setRoster(SEEDED_ROSTER)}
          />
        )}

        {activeTab === 'batch' && (
          <BatchGeneratorView
            onAddBatchToRoster={handleAddBatchToRoster}
            onEditInStudio={handleLoadInStudio}
          />
        )}

        {activeTab === 'agent' && (
          <AgentApiView
            currentRecipe={recipe}
            onApplyRecipeToStudio={(next) => {
              setRecipe(next);
            }}
          />
        )}
      </main>
    </div>
  );
}
