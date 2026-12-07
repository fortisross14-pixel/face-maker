import {
  ACCESSORY_COLORS,
  ACCESSORY_STYLES,
  BACKDROP_STYLES,
  BROW_STYLES,
  DEFAULT_RECIPE,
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
} from './catalog';
import type {
  AthleteProfile,
  BatchGenerationSpec,
  FaceRecipe,
  ValidationResult,
} from './types';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/** Deterministic string hash (FNV-1a 32-bit) */
export function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mulberry32 deterministic PRNG returning [0, 1) */
export function createRng(seed: string | number): () => number {
  let state = typeof seed === 'number' ? seed >>> 0 : hashSeed(String(seed));
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)];
}

const FIRST_NAMES = [
  'Kenji', 'Ren', 'Jin', 'Min-Jun', 'Haruto', 'Sora', 'Wei', 'Arjun',
  'Marcus', 'Mateo', 'Julian', 'Devon', 'Lucas', 'Kieran', 'Darius', 'Tomas',
  'Caleb', 'Rafael', 'Noah', 'Soren', 'Malik', 'Nico', 'Hugo', 'Tariq',
  'Liam', 'Enzo', 'Andre', 'Declan', 'Javier', 'Owen', 'Isaiah', 'Dante',
];

const LAST_NAMES = [
  'Takahashi', 'Sato', 'Nakamura', 'Park', 'Kim', 'Chen', 'Lin', 'Nguyen',
  'Cole', 'Alvarez', 'Vance', 'Brooks', 'Silva', 'Okafor', 'Mercer', 'Reyes',
  'Novak', 'Diallo', 'Haddad', 'Kowalski', 'Bennett', 'Moreau', 'Costa', 'Mendes',
  'Sterling', 'Navarro', 'Bauer', 'Campbell', 'Osei', 'Delgado', 'Petrov', 'Conti',
];

const SPORT_POSITIONS: Record<string, string[]> = {
  Fighting: ['FLW', 'BW', 'FW', 'LW', 'WW', 'MW', 'LHW', 'HW'],
  Football: ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'],
  Basketball: ['PG', 'SG', 'SF', 'PF', 'C'],
  Baseball: ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'],
  'American Football': ['QB', 'RB', 'WR', 'TE', 'LB', 'CB', 'S', 'DE'],
  Hockey: ['C', 'LW', 'RW', 'D', 'G'],
};

export function generateAthleteName(seed: string): string {
  const rng = createRng(`name:${seed}`);
  return `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_NAMES)}`;
}

export function generateRandomRecipe(
  seed: string,
  overrides: Partial<FaceRecipe> = {},
  options: { facialHairChance?: number; accessoryChance?: number } = {}
): FaceRecipe {
  const rng = createRng(seed);
  const facialHairChance = options.facialHairChance ?? 0.55;
  const accessoryChance = options.accessoryChance ?? 0.35;

  const skin = pick(rng, SKIN_TONES);

  // Subtle realistic correlation between darker skin tones and darker natural hair/eyes
  // while still preserving full diversity (bleached/platinum/tinted styles remain possible)
  const skinIdx = SKIN_TONES.findIndex((s) => s.id === skin.id);
  const hairPool =
    skinIdx >= 7
      ? HAIR_COLORS.filter((h) =>
          ['jet-black', 'soft-black', 'espresso', 'bleached-tips', 'platinum', 'auburn'].includes(h.id)
        )
      : HAIR_COLORS;

  const eyeColorPool =
    skinIdx >= 7
      ? EYE_COLORS.filter((e) => ['dark-brown', 'espresso', 'hazel', 'amber'].includes(e.id))
      : EYE_COLORS;

  const nonEmptyFacialHair = FACIAL_HAIR_STYLES.filter((f) => f.id !== 'none');
  const facialHair =
    rng() < facialHairChance ? pick(rng, nonEmptyFacialHair).id : 'none';

  const nonEmptyAccessories = ACCESSORY_STYLES.filter((a) => a.id !== 'none');
  const accessory =
    rng() < accessoryChance ? pick(rng, nonEmptyAccessories).id : 'none';

  const kitPreset = pick(rng, KIT_COLOR_PRESETS);

  const generated: FaceRecipe = {
    faceShape: pick(rng, FACE_SHAPES).id,
    skinTone: skin.id,
    eyeStyle: pick(rng, EYE_STYLES).id,
    eyeColor: pick(rng, eyeColorPool).id,
    browStyle: pick(rng, BROW_STYLES).id,
    noseStyle: pick(rng, NOSE_STYLES).id,
    mouthStyle: pick(rng, MOUTH_STYLES).id,
    hairStyle: pick(rng, HAIR_STYLES).id,
    hairColor: pick(rng, hairPool).id,
    facialHair,
    accessory,
    accessoryColor: pick(rng, ACCESSORY_COLORS).hex,
    kitStyle: pick(rng, KIT_STYLES).id,
    kitPrimary: kitPreset.primary,
    kitSecondary: kitPreset.secondary,
    backdrop: 'studio-light',
    eyeSpacing: Math.floor(rng() * 5) - 2, // -2..2
    browHeight: Math.floor(rng() * 5) - 2, // -2..2
    mouthHeight: Math.floor(rng() * 3) - 1, // -1..1
    celShading: true,
    outlineWeight: 'standard',
  };

  return { ...generated, ...overrides };
}

export function generateBatchSquad(spec: BatchGenerationSpec): AthleteProfile[] {
  const count = Math.max(1, Math.min(32, Math.round(spec.count)));
  const positions = SPORT_POSITIONS[spec.sport] ?? SPORT_POSITIONS.Fighting;
  const rng = createRng(`squad:${spec.seed}`);
  const usedNames = new Set<string>();
  const usedNumbers = new Set<number>();
  const profiles: AthleteProfile[] = [];
  const fightingKits: FaceRecipe['kitStyle'][] = [
    'fighter-bare',
    'fighter-rashguard',
    'fighter-gi',
    'fighter-walkout',
  ];

  for (let i = 0; i < count; i++) {
    const itemSeed = `${spec.seed}-player-${i + 1}`;
    let name = generateAthleteName(itemSeed);
    let attempt = 1;
    while (usedNames.has(name) && attempt < 15) {
      name = generateAthleteName(`${itemSeed}-alt-${attempt++}`);
    }
    usedNames.add(name);

    let jerseyNumber = Math.floor(rng() * 98) + 1;
    let numAttempt = 0;
    while (usedNumbers.has(jerseyNumber) && numAttempt < 30) {
      jerseyNumber = ((jerseyNumber + 7) % 99) + 1;
      numAttempt++;
    }
    usedNumbers.add(jerseyNumber);

    const overrides: Partial<FaceRecipe> = {
      backdrop: spec.backdrop,
    };

    if (spec.uniformKit) {
      overrides.kitStyle = spec.kitStyle;
      overrides.kitPrimary = spec.kitPrimary;
      overrides.kitSecondary = spec.kitSecondary;
    } else if (spec.sport === 'Fighting') {
      overrides.kitStyle = pick(rng, fightingKits);
    }

    const recipe = generateRandomRecipe(itemSeed, overrides, {
      facialHairChance: spec.facialHairChance,
      accessoryChance: spec.accessoryChance,
    });

    profiles.push({
      id: `batch-${hashSeed(itemSeed).toString(36)}-${i + 1}`,
      name,
      position: positions[i % positions.length],
      number: jerseyNumber,
      sport: spec.sport,
      seed: itemSeed,
      createdAt: new Date(Date.UTC(2026, 2, 1, 12, i)).toISOString(),
      recipe,
    });
  }

  return profiles;
}

const VALID_SETS = {
  faceShape: new Set<string>(FACE_SHAPES.map((x) => x.id)),
  skinTone: new Set<string>(SKIN_TONES.map((x) => x.id)),
  eyeStyle: new Set<string>(EYE_STYLES.map((x) => x.id)),
  eyeColor: new Set<string>(EYE_COLORS.map((x) => x.id)),
  browStyle: new Set<string>(BROW_STYLES.map((x) => x.id)),
  noseStyle: new Set<string>(NOSE_STYLES.map((x) => x.id)),
  mouthStyle: new Set<string>(MOUTH_STYLES.map((x) => x.id)),
  hairStyle: new Set<string>(HAIR_STYLES.map((x) => x.id)),
  hairColor: new Set<string>(HAIR_COLORS.map((x) => x.id)),
  facialHair: new Set<string>(FACIAL_HAIR_STYLES.map((x) => x.id)),
  accessory: new Set<string>(ACCESSORY_STYLES.map((x) => x.id)),
  kitStyle: new Set<string>(KIT_STYLES.map((x) => x.id)),
  backdrop: new Set<string>(BACKDROP_STYLES.map((x) => x.id)),
  outlineWeight: new Set<string>(['thin', 'standard', 'bold']),
};

/**
 * Strictly validates an unknown object (such as an agent JSON payload)
 * against the FaceRecipe catalog. Does NOT silently ignore invalid values.
 */
export function validateRecipe(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, errors: ['Recipe must be a JSON object.'] };
  }

  const raw = input as Record<string, unknown>;
  const errors: string[] = [];

  const enumFields = [
    'faceShape',
    'skinTone',
    'eyeStyle',
    'eyeColor',
    'browStyle',
    'noseStyle',
    'mouthStyle',
    'hairStyle',
    'hairColor',
    'facialHair',
    'accessory',
    'kitStyle',
    'backdrop',
    'outlineWeight',
  ] as const;

  for (const field of enumFields) {
    if (raw[field] !== undefined) {
      if (typeof raw[field] !== 'string' || !VALID_SETS[field].has(raw[field])) {
        errors.push(
          `Invalid "${field}": "${String(raw[field])}". Allowed: ${Array.from(VALID_SETS[field]).join(', ')}`
        );
      }
    }
  }

  const colorFields = ['accessoryColor', 'kitPrimary', 'kitSecondary'] as const;
  for (const field of colorFields) {
    if (raw[field] !== undefined) {
      if (typeof raw[field] !== 'string' || !HEX_COLOR_RE.test(raw[field])) {
        errors.push(`Invalid "${field}": expected 6-digit hex color like #0F766E.`);
      }
    }
  }

  const numericFields = ['eyeSpacing', 'browHeight', 'mouthHeight'] as const;
  for (const field of numericFields) {
    if (raw[field] !== undefined) {
      const val = raw[field];
      if (typeof val !== 'number' || Number.isNaN(val) || val < -3 || val > 3) {
        errors.push(`Invalid "${field}": expected a number between -3 and 3.`);
      }
    }
  }

  if (raw.celShading !== undefined && typeof raw.celShading !== 'boolean') {
    errors.push('Invalid "celShading": expected a boolean.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const merged: FaceRecipe = {
    ...DEFAULT_RECIPE,
    ...(raw as Partial<FaceRecipe>),
  };

  return { valid: true, errors: [], recipe: merged };
}

export function recipeToQueryString(recipe: FaceRecipe): string {
  const params = new URLSearchParams();
  (Object.keys(DEFAULT_RECIPE) as (keyof FaceRecipe)[]).forEach((key) => {
    params.set(key, String(recipe[key]));
  });
  return params.toString();
}

export function queryStringToRecipe(search: string): ValidationResult {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const obj: Record<string, unknown> = {};
  let hasAny = false;

  for (const [k, v] of params.entries()) {
    if (!(k in DEFAULT_RECIPE)) continue;
    hasAny = true;
    if (k === 'eyeSpacing' || k === 'browHeight' || k === 'mouthHeight') {
      obj[k] = Number(v);
    } else if (k === 'celShading') {
      obj[k] = v === 'true' ? true : v === 'false' ? false : v;
    } else {
      obj[k] = v;
    }
  }

  if (!hasAny) {
    return { valid: true, errors: [], recipe: { ...DEFAULT_RECIPE } };
  }
  return validateRecipe(obj);
}

export const SEEDED_ROSTER: AthleteProfile[] = [
  {
    id: 'seed-fight-1',
    name: 'Kenji Takahashi',
    position: 'LW',
    number: 1,
    sport: 'Fighting',
    seed: 'kenji-lw',
    createdAt: '2026-03-01T10:00:00.000Z',
    recipe: {
      ...DEFAULT_RECIPE,
      faceShape: 'square',
      skinTone: 'light-golden',
      eyeStyle: 'monolid-sharp',
      eyeColor: 'espresso',
      browStyle: 'angled',
      noseStyle: 'defined',
      mouthStyle: 'focused',
      hairStyle: 'textured-crop',
      hairColor: 'jet-black',
      facialHair: 'none',
      accessory: 'none',
      kitStyle: 'fighter-bare',
      kitPrimary: '#B91C1C',
      kitSecondary: '#FEF3C7',
      backdrop: 'studio-light',
    },
  },
  {
    id: 'seed-fight-2',
    name: 'Min-Jun Park',
    position: 'FW',
    number: 3,
    sport: 'Fighting',
    seed: 'minjun-fw',
    createdAt: '2026-03-01T10:03:00.000Z',
    recipe: {
      ...DEFAULT_RECIPE,
      faceShape: 'diamond',
      skinTone: 'ivory-warm',
      eyeStyle: 'phoenix-focused',
      eyeColor: 'espresso',
      browStyle: 'straight',
      noseStyle: 'narrow',
      mouthStyle: 'smirk',
      hairStyle: 'middle-part',
      hairColor: 'soft-black',
      facialHair: 'none',
      accessory: 'cheek-bandage',
      accessoryColor: '#F8FAFC',
      kitStyle: 'fighter-gi',
      kitPrimary: '#F8FAFC',
      kitSecondary: '#1E293B',
      backdrop: 'card-stripes',
    },
  },
  {
    id: 'seed-fight-3',
    name: 'Arjun Patel',
    position: 'WW',
    number: 7,
    sport: 'Fighting',
    seed: 'arjun-ww',
    createdAt: '2026-03-01T10:06:00.000Z',
    recipe: {
      ...DEFAULT_RECIPE,
      faceShape: 'oval',
      skinTone: 'southeast-tan',
      eyeStyle: 'tapered-almond',
      eyeColor: 'dark-brown',
      browStyle: 'thick',
      noseStyle: 'classic',
      mouthStyle: 'grit',
      hairStyle: 'high-fade',
      hairColor: 'jet-black',
      facialHair: 'short-boxed',
      accessory: 'brow-scar',
      accessoryColor: '#18181B',
      kitStyle: 'fighter-rashguard',
      kitPrimary: '#1E293B',
      kitSecondary: '#14B8A6',
      backdrop: 'pitch-dark',
    },
  },
  {
    id: 'seed-fight-4',
    name: 'Darius Brooks',
    position: 'MW',
    number: 4,
    sport: 'Fighting',
    seed: 'darius-mw',
    createdAt: '2026-03-01T10:10:00.000Z',
    recipe: {
      ...DEFAULT_RECIPE,
      faceShape: 'angular',
      skinTone: 'mahogany',
      eyeStyle: 'intense',
      eyeColor: 'espresso',
      browStyle: 'straight',
      noseStyle: 'broad',
      mouthStyle: 'serious',
      hairStyle: 'cornrows',
      hairColor: 'jet-black',
      facialHair: 'short-boxed',
      accessory: 'nose-strip',
      accessoryColor: '#F8FAFC',
      kitStyle: 'fighter-bare',
      kitPrimary: '#B91C1C',
      kitSecondary: '#FEF3C7',
      backdrop: 'team-radial',
    },
  },
  {
    id: 'seed-fight-5',
    name: 'Ren Nakamura',
    position: 'BW',
    number: 2,
    sport: 'Fighting',
    seed: 'ren-bw',
    createdAt: '2026-03-01T10:15:00.000Z',
    recipe: {
      ...DEFAULT_RECIPE,
      faceShape: 'oval',
      skinTone: 'warm-peach',
      eyeStyle: 'monolid-classic',
      eyeColor: 'espresso',
      browStyle: 'flat',
      noseStyle: 'short',
      mouthStyle: 'confident-tilt',
      hairStyle: 'spiky-quiff',
      hairColor: 'bleached-tips',
      facialHair: 'none',
      accessory: 'headband',
      accessoryColor: '#DC2626',
      kitStyle: 'fighter-walkout',
      kitPrimary: '#27272A',
      kitSecondary: '#DC2626',
      backdrop: 'studio-light',
    },
  },
  {
    id: 'seed-1',
    name: 'Mateo Alvarez',
    position: 'ST',
    number: 9,
    sport: 'Football',
    seed: 'mateo-9',
    createdAt: '2026-03-01T10:20:00.000Z',
    recipe: {
      ...DEFAULT_RECIPE,
      faceShape: 'square',
      skinTone: 'olive',
      eyeStyle: 'focused',
      eyeColor: 'dark-brown',
      browStyle: 'angled',
      noseStyle: 'classic',
      mouthStyle: 'smirk',
      hairStyle: 'high-fade',
      hairColor: 'jet-black',
      facialHair: 'light-stubble',
      accessory: 'none',
      kitStyle: 'vneck-jersey',
      kitPrimary: '#0F766E',
      kitSecondary: '#F8FAFC',
      backdrop: 'studio-light',
    },
  },
  {
    id: 'seed-3',
    name: 'Soren Lindqvist',
    position: 'LHW',
    number: 8,
    sport: 'Fighting',
    seed: 'soren-lhw',
    createdAt: '2026-03-01T10:25:00.000Z',
    recipe: {
      ...DEFAULT_RECIPE,
      faceShape: 'oblong',
      skinTone: 'porcelain',
      eyeStyle: 'sharp',
      eyeColor: 'ice-blue',
      browStyle: 'scarred',
      noseStyle: 'aquiline',
      mouthStyle: 'stoic',
      hairStyle: 'slick-back',
      hairColor: 'golden-blonde',
      facialHair: 'heavy-stubble',
      accessory: 'none',
      kitStyle: 'fighter-bare',
      kitPrimary: '#1D4ED8',
      kitSecondary: '#F8FAFC',
      backdrop: 'studio-light',
    },
  },
  {
    id: 'seed-8',
    name: 'Rafael Costa',
    position: 'SF',
    number: 11,
    sport: 'Basketball',
    seed: 'rafael-11',
    createdAt: '2026-03-01T10:35:00.000Z',
    recipe: {
      ...DEFAULT_RECIPE,
      faceShape: 'heart',
      skinTone: 'warm-wheat',
      eyeStyle: 'monolid-relaxed',
      eyeColor: 'dark-brown',
      browStyle: 'arched',
      noseStyle: 'classic',
      mouthStyle: 'grin',
      hairStyle: 'messy-waves',
      hairColor: 'espresso',
      facialHair: 'goatee',
      accessory: 'sweatband',
      accessoryColor: '#EA580C',
      kitStyle: 'basketball-tank',
      kitPrimary: '#C2410C',
      kitSecondary: '#1E293B',
      backdrop: 'card-stripes',
    },
  },
];
