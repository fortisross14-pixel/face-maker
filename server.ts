import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { DEFAULT_RECIPE, getAgentCatalogSchema } from './src/engine/catalog';
import {
  generateBatchSquad,
  generateRandomRecipe,
  queryStringToRecipe,
  validateRecipe,
} from './src/engine/generator';
import { renderFaceSvg } from './src/engine/faceRenderer';
import type { BatchGenerationSpec, FaceRecipe } from './src/engine/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Agent API: Discover all modular parts, palettes, and JSON schema
  app.get('/api/catalog', (_req, res) => {
    res.json(getAgentCatalogSchema());
  });

  // Agent API: Render portrait via GET query parameters or ?seed=...
  app.get('/api/render', (req, res) => {
    const queryEntries = new URLSearchParams();
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === 'string') {
        queryEntries.set(k, v);
      }
    }

    const seed = typeof req.query.seed === 'string' ? req.query.seed.trim() : '';
    const format = typeof req.query.format === 'string' ? req.query.format : 'svg';
    const sizeParam = Number(req.query.size);
    const size =
      Number.isFinite(sizeParam) && sizeParam >= 32 && sizeParam <= 1024
        ? Math.round(sizeParam)
        : 256;

    const parsed = queryStringToRecipe(queryEntries.toString());
    if (!parsed.valid) {
      res.status(400).json({ error: 'Invalid recipe query parameters', errors: parsed.errors });
      return;
    }

    let recipe: FaceRecipe;
    if (seed) {
      // Allow explicit query fields to override seeded defaults
      const explicitOverrides: Partial<FaceRecipe> = {};
      for (const key of Object.keys(DEFAULT_RECIPE) as (keyof FaceRecipe)[]) {
        if (req.query[key] !== undefined && parsed.recipe) {
          (explicitOverrides as Record<string, unknown>)[key] = parsed.recipe[key];
        }
      }
      recipe = generateRandomRecipe(seed, explicitOverrides);
    } else {
      recipe = parsed.recipe ?? DEFAULT_RECIPE;
    }

    const svg = renderFaceSvg(recipe, { size, includeXmlns: true, idPrefix: 'api' });

    if (format === 'json') {
      res.json({ recipe, size, svg });
      return;
    }

    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.send(svg);
  });

  // Agent API: Validate & render portrait from a JSON recipe POST payload
  app.post('/api/render', (req, res) => {
    const format = typeof req.query.format === 'string' ? req.query.format : 'svg';
    const sizeParam = Number(req.query.size ?? req.body?.size);
    const size =
      Number.isFinite(sizeParam) && sizeParam >= 32 && sizeParam <= 1024
        ? Math.round(sizeParam)
        : 256;

    const payload =
      req.body && typeof req.body === 'object' && 'recipe' in req.body
        ? req.body.recipe
        : req.body;

    const validation = validateRecipe(payload);
    if (!validation.valid || !validation.recipe) {
      res.status(400).json({ error: 'Invalid FaceRecipe payload', errors: validation.errors });
      return;
    }

    const svg = renderFaceSvg(validation.recipe, { size, includeXmlns: true, idPrefix: 'api' });

    if (format === 'json' || req.headers.accept?.includes('application/json')) {
      res.json({ recipe: validation.recipe, size, svg });
      return;
    }

    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.send(svg);
  });

  // Agent API: Generate a deterministic squad batch of athlete portraits
  app.post('/api/batch', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;

    const count = Number(body.count ?? 8);
    if (!Number.isFinite(count) || count < 1 || count > 32) {
      res.status(400).json({ error: 'Field "count" must be a number between 1 and 32.' });
      return;
    }

    const spec: BatchGenerationSpec = {
      count: Math.round(count),
      seed: typeof body.seed === 'string' && body.seed.trim() ? body.seed.trim() : 'fight-card-01',
      sport: typeof body.sport === 'string' && body.sport.trim() ? body.sport.trim() : 'Fighting',
      kitStyle:
        typeof body.kitStyle === 'string'
          ? (body.kitStyle as BatchGenerationSpec['kitStyle'])
          : 'fighter-bare',
      kitPrimary: typeof body.kitPrimary === 'string' ? body.kitPrimary : '#B91C1C',
      kitSecondary: typeof body.kitSecondary === 'string' ? body.kitSecondary : '#FEF3C7',
      backdrop:
        typeof body.backdrop === 'string'
          ? (body.backdrop as BatchGenerationSpec['backdrop'])
          : 'studio-light',
      facialHairChance:
        typeof body.facialHairChance === 'number'
          ? Math.max(0, Math.min(1, body.facialHairChance))
          : 0.5,
      accessoryChance:
        typeof body.accessoryChance === 'number'
          ? Math.max(0, Math.min(1, body.accessoryChance))
          : 0.3,
      uniformKit: body.uniformKit !== false,
    };

    // Validate the kit/backdrop choices strictly via validateRecipe
    const kitCheck = validateRecipe({
      kitStyle: spec.kitStyle,
      kitPrimary: spec.kitPrimary,
      kitSecondary: spec.kitSecondary,
      backdrop: spec.backdrop,
    });
    if (!kitCheck.valid) {
      res.status(400).json({ error: 'Invalid batch kit/backdrop options', errors: kitCheck.errors });
      return;
    }

    const includeSvg = body.includeSvg !== false;
    const athletes = generateBatchSquad(spec).map((athlete, idx) => ({
      ...athlete,
      ...(includeSvg
        ? {
            svg: renderFaceSvg(athlete.recipe, {
              size: 256,
              includeXmlns: true,
              idPrefix: `b-${idx}`,
            }),
          }
        : {}),
    }));

    res.json({
      spec,
      count: athletes.length,
      athletes,
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`PitchFace Studio running on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
