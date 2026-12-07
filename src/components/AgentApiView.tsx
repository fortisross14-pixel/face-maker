import { useEffect, useState } from 'react';
import { Check, Copy, Play, RefreshCw } from 'lucide-react';
import { getAgentCatalogSchema } from '../engine/catalog';
import { recipeToQueryString, validateRecipe } from '../engine/generator';
import type { FaceRecipe } from '../engine/types';
import { FaceCanvas } from './FaceCanvas';

interface AgentApiViewProps {
  currentRecipe: FaceRecipe;
  onApplyRecipeToStudio: (recipe: FaceRecipe) => void;
}

export function AgentApiView({
  currentRecipe,
  onApplyRecipeToStudio,
}: AgentApiViewProps) {
  const [jsonText, setJsonText] = useState(() =>
    JSON.stringify(currentRecipe, null, 2)
  );
  const [previewRecipe, setPreviewRecipe] = useState<FaceRecipe>(currentRecipe);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [appliedNotice, setAppliedNotice] = useState(false);
  const [copiedBlock, setCopiedBlock] = useState<string | null>(null);

  const [apiLoading, setApiLoading] = useState(false);
  const [apiResponse, setApiResponse] = useState<{
    endpoint: string;
    status: number;
    body: string;
  } | null>(null);

  useEffect(() => {
    setPreviewRecipe(currentRecipe);
    setJsonText(JSON.stringify(currentRecipe, null, 2));
    setValidationErrors([]);
  }, [currentRecipe]);

  const parseAndValidate = (text: string): FaceRecipe | null => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      setValidationErrors([
        `JSON syntax error: ${err instanceof Error ? err.message : 'Unable to parse JSON.'}`,
      ]);
      return null;
    }

    const result = validateRecipe(parsed);
    if (!result.valid || !result.recipe) {
      setValidationErrors(result.errors);
      return null;
    }

    setValidationErrors([]);
    return result.recipe;
  };

  const handleValidateAndApply = () => {
    const valid = parseAndValidate(jsonText);
    if (!valid) return;
    setPreviewRecipe(valid);
    onApplyRecipeToStudio(valid);
    setAppliedNotice(true);
    setTimeout(() => setAppliedNotice(false), 2000);
  };

  const handleLoadStudio = () => {
    setJsonText(JSON.stringify(currentRecipe, null, 2));
    setPreviewRecipe(currentRecipe);
    setValidationErrors([]);
  };

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedBlock(id);
      setTimeout(() => setCopiedBlock(null), 1600);
    } catch {
      // Clipboard blocked in some headless contexts; ignore silently
    }
  };

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const queryUrl = `${origin}/api/render?${recipeToQueryString(previewRecipe)}`;
  const curlPost = `curl -X POST ${origin}/api/render \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify({
    faceShape: previewRecipe.faceShape,
    skinTone: previewRecipe.skinTone,
    eyeStyle: previewRecipe.eyeStyle,
    hairStyle: previewRecipe.hairStyle,
    hairColor: previewRecipe.hairColor,
    facialHair: previewRecipe.facialHair,
    accessory: previewRecipe.accessory,
    kitStyle: previewRecipe.kitStyle,
    kitPrimary: previewRecipe.kitPrimary,
  })}' > athlete.svg`;

  const runLiveEndpointTest = async (
    endpoint: 'catalog' | 'render' | 'batch'
  ) => {
    setApiLoading(true);
    try {
      if (endpoint === 'catalog') {
        const res = await fetch('/api/catalog');
        const data = await res.json();
        setApiResponse({
          endpoint: 'GET /api/catalog',
          status: res.status,
          body: JSON.stringify(data, null, 2),
        });
      } else if (endpoint === 'render') {
        const res = await fetch('/api/render?format=json', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(previewRecipe),
        });
        const data = await res.json();
        const trimmed = {
          ...data,
          svg:
            typeof data.svg === 'string'
              ? `${data.svg.slice(0, 260)}... (${data.svg.length} chars)`
              : data.svg,
        };
        setApiResponse({
          endpoint: 'POST /api/render?format=json',
          status: res.status,
          body: JSON.stringify(trimmed, null, 2),
        });
      } else {
        const res = await fetch('/api/batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            count: 4,
            seed: 'agent-fight-card',
            sport: 'Fighting',
            uniformKit: false,
            includeSvg: false,
          }),
        });
        const data = await res.json();
        setApiResponse({
          endpoint: 'POST /api/batch',
          status: res.status,
          body: JSON.stringify(data, null, 2),
        });
      }
    } catch (err) {
      setApiResponse({
        endpoint,
        status: 0,
        body: err instanceof Error ? err.message : 'Request failed.',
      });
    } finally {
      setApiLoading(false);
    }
  };

  const schema = getAgentCatalogSchema();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Left: Two-Way JSON Recipe Editor */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-slate-900">
              Agent Recipe JSON Editor
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Paste or edit a deterministic FaceRecipe JSON payload to validate and render.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLoadStudio}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Sync Studio
            </button>
            <button
              type="button"
              onClick={() => copyText('recipe', jsonText)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              {copiedBlock === 'recipe' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy JSON
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[156px_minmax(0,1fr)] gap-4 items-start">
          <div className="space-y-2">
            <div className="aspect-square w-full rounded-lg overflow-hidden border border-slate-200 checkerboard-bg">
              <FaceCanvas
                recipe={previewRecipe}
                idPrefix="agent-preview"
                alt="Agent recipe preview"
                testId="agent-preview-img"
              />
            </div>
            <p className="text-[11px] text-slate-500 font-mono text-center">
              {previewRecipe.faceShape} · {previewRecipe.hairStyle}
            </p>
          </div>

          <div className="min-w-0">
            <label htmlFor="recipe-json-input" className="sr-only">
              FaceRecipe JSON
            </label>
            <textarea
              id="recipe-json-input"
              rows={15}
              spellCheck={false}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className="w-full font-mono text-xs leading-relaxed p-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>
        </div>

        {validationErrors.length > 0 && (
          <div
            role="alert"
            data-testid="recipe-validation-errors"
            className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800 space-y-1"
          >
            <p className="font-semibold">Validation failed ({validationErrors.length})</p>
            <ul className="list-disc pl-4 space-y-0.5 font-mono">
              {validationErrors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleValidateAndApply}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors"
          >
            {appliedNotice ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                Applied to Studio
              </>
            ) : (
              'Apply Recipe'
            )}
          </button>
          <span className="text-xs text-slate-500">
            Strict schema validation · 21 modular fields
          </span>
        </div>
      </section>

      {/* Right: REST Endpoints & Browser Agent Hooks */}
      <section className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Live Agent HTTP Endpoints
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated game pipelines and agents can query the part catalog and render crisp SVG portraits over HTTP.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={apiLoading}
              onClick={() => runLiveEndpointTest('catalog')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              <Play className="w-3 h-3" aria-hidden="true" />
              Test GET /api/catalog
            </button>
            <button
              type="button"
              disabled={apiLoading}
              onClick={() => runLiveEndpointTest('render')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              <Play className="w-3 h-3" aria-hidden="true" />
              Test POST /api/render
            </button>
            <button
              type="button"
              disabled={apiLoading}
              onClick={() => runLiveEndpointTest('batch')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              <Play className="w-3 h-3" aria-hidden="true" />
              Test POST /api/batch
            </button>
          </div>

          {apiResponse && (
            <div
              data-testid="api-test-output"
              className="rounded-lg border border-slate-200 bg-slate-900 text-slate-100 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-teal-300">{apiResponse.endpoint}</span>
                <span
                  className={
                    apiResponse.status >= 200 && apiResponse.status < 300
                      ? 'text-emerald-400'
                      : 'text-red-400'
                  }
                >
                  HTTP {apiResponse.status}
                </span>
              </div>
              <pre className="text-[11px] font-mono overflow-x-auto max-h-52 leading-relaxed text-slate-200">
                {apiResponse.body}
              </pre>
            </div>
          )}

          {/* cURL snippet */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                POST Render Example (cURL)
              </span>
              <button
                type="button"
                onClick={() => copyText('curl', curlPost)}
                className="text-xs font-medium text-teal-800 hover:underline"
              >
                {copiedBlock === 'curl' ? 'Copied' : 'Copy cURL'}
              </button>
            </div>
            <pre className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-800 overflow-x-auto">
              {curlPost}
            </pre>
          </div>

          {/* Direct GET Render URL */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Direct SVG URL (GET)
              </span>
              <button
                type="button"
                onClick={() => copyText('url', queryUrl)}
                className="text-xs font-medium text-teal-800 hover:underline"
              >
                {copiedBlock === 'url' ? 'Copied' : 'Copy URL'}
              </button>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700 truncate">
              {queryUrl}
            </div>
          </div>
        </div>

        {/* Browser Automation API + Catalog Summary */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Browser Agent Hook (window.PitchFaceAgent)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Headless browser agents can control the studio directly without clicking individual pickers.
            </p>
          </div>

          <pre className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-800 overflow-x-auto leading-relaxed">
{`window.PitchFaceAgent.getCatalog()
window.PitchFaceAgent.setRecipe({ hairStyle: "afro", accessory: "headband" })
window.PitchFaceAgent.randomize("striker-09")
window.PitchFaceAgent.exportSvg()
await window.PitchFaceAgent.exportPngDataUrl(256)`}
          </pre>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 pt-2 border-t border-slate-100 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Face Shapes</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {schema.properties.faceShape.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Skin Tones</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {schema.properties.skinTone.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Eye Styles</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {schema.properties.eyeStyle.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Hairstyles</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {schema.properties.hairStyle.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Facial Hair</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {schema.properties.facialHair.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Accessories</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {schema.properties.accessory.length}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
