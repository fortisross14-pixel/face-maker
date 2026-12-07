import test from 'node:test';
import assert from 'node:assert/strict';
import {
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
  KIT_STYLES,
  MOUTH_STYLES,
  NOSE_STYLES,
  SKIN_TONES,
  getAgentCatalogSchema,
} from './catalog';
import {
  generateBatchSquad,
  generateRandomRecipe,
  queryStringToRecipe,
  recipeToQueryString,
  validateRecipe,
} from './generator';
import { renderCategoryPreviewSvg, renderFaceSvg } from './faceRenderer';

test('deterministic random recipe produces identical output for same seed', () => {
  const a = generateRandomRecipe('striker-2026');
  const b = generateRandomRecipe('striker-2026');
  const c = generateRandomRecipe('keeper-2026');

  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test('batch squad generator creates unique names, numbers, and respects uniformKit', () => {
  const squad = generateBatchSquad({
    count: 12,
    seed: 'emerald-fc',
    sport: 'Football',
    kitStyle: 'striped-kit',
    kitPrimary: '#0F766E',
    kitSecondary: '#F8FAFC',
    backdrop: 'studio-light',
    facialHairChance: 0.5,
    accessoryChance: 0.3,
    uniformKit: true,
  });

  assert.equal(squad.length, 12);
  const names = new Set(squad.map((p) => p.name));
  const numbers = new Set(squad.map((p) => p.number));
  assert.equal(names.size, 12);
  assert.equal(numbers.size, 12);

  for (const player of squad) {
    assert.equal(player.recipe.kitStyle, 'striped-kit');
    assert.equal(player.recipe.kitPrimary, '#0F766E');
    assert.equal(player.recipe.kitSecondary, '#F8FAFC');
    assert.equal(validateRecipe(player.recipe).valid, true);
  }
});

test('strict recipe validation accepts partial valid recipes and rejects invalid fields', () => {
  const ok = validateRecipe({
    faceShape: 'diamond',
    hairStyle: 'cornrows',
    accessory: 'eye-black',
    kitPrimary: '#1D4ED8',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.recipe?.faceShape, 'diamond');
  assert.equal(ok.recipe?.hairStyle, 'cornrows');

  const badEnum = validateRecipe({ hairStyle: 'nonexistent-mullet' });
  assert.equal(badEnum.valid, false);
  assert.ok(badEnum.errors.some((e) => e.includes('hairStyle')));

  const badColor = validateRecipe({ kitPrimary: 'green' });
  assert.equal(badColor.valid, false);
  assert.ok(badColor.errors.some((e) => e.includes('kitPrimary')));

  const badRange = validateRecipe({ eyeSpacing: 9 });
  assert.equal(badRange.valid, false);
  assert.ok(badRange.errors.some((e) => e.includes('eyeSpacing')));
});

test('URL query string serialization round-trips cleanly', () => {
  const custom = {
    ...DEFAULT_RECIPE,
    faceShape: 'angular' as const,
    skinTone: 'mahogany' as const,
    hairStyle: 'afro' as const,
    facialHair: 'full-beard' as const,
    accessory: 'headband-eyeblack' as const,
    eyeSpacing: -2,
    celShading: false,
  };

  const qs = recipeToQueryString(custom);
  const parsed = queryStringToRecipe(qs);
  assert.equal(parsed.valid, true);
  assert.deepEqual(parsed.recipe, custom);
});

test('renderFaceSvg renders valid SVG across every single catalog option', () => {
  const assertValidSvg = (svg: string, label: string) => {
    assert.ok(svg.startsWith('<svg'), `${label}: starts with <svg`);
    assert.ok(svg.endsWith('</svg>'), `${label}: ends with </svg>`);
    assert.ok(!svg.includes('undefined'), `${label}: contains no undefined`);
    assert.ok(!svg.includes('NaN'), `${label}: contains no NaN`);
  };

  for (const x of FACE_SHAPES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, faceShape: x.id }), `faceShape:${x.id}`);
  }
  for (const x of SKIN_TONES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, skinTone: x.id }), `skinTone:${x.id}`);
  }
  for (const x of EYE_STYLES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, eyeStyle: x.id }), `eyeStyle:${x.id}`);
  }
  for (const x of EYE_COLORS) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, eyeColor: x.id }), `eyeColor:${x.id}`);
  }
  for (const x of BROW_STYLES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, browStyle: x.id }), `browStyle:${x.id}`);
  }
  for (const x of NOSE_STYLES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, noseStyle: x.id }), `noseStyle:${x.id}`);
  }
  for (const x of MOUTH_STYLES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, mouthStyle: x.id }), `mouthStyle:${x.id}`);
  }
  for (const x of HAIR_STYLES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, hairStyle: x.id }), `hairStyle:${x.id}`);
  }
  for (const x of HAIR_COLORS) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, hairColor: x.id }), `hairColor:${x.id}`);
  }
  for (const x of FACIAL_HAIR_STYLES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, facialHair: x.id }), `facialHair:${x.id}`);
  }
  for (const x of ACCESSORY_STYLES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, accessory: x.id }), `accessory:${x.id}`);
  }
  for (const x of KIT_STYLES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, kitStyle: x.id }), `kitStyle:${x.id}`);
  }
  for (const x of BACKDROP_STYLES) {
    assertValidSvg(renderFaceSvg({ ...DEFAULT_RECIPE, backdrop: x.id }), `backdrop:${x.id}`);
  }

  const thumb = renderCategoryPreviewSvg(DEFAULT_RECIPE, 'eyes', 'thumb-1');
  assert.ok(thumb.includes('viewBox="64 88 128 56"'));
});

test('agent catalog schema exposes all modular categories', () => {
  const schema = getAgentCatalogSchema();
  assert.equal(schema.properties.faceShape.length, FACE_SHAPES.length);
  assert.equal(schema.properties.hairStyle.length, HAIR_STYLES.length);
  assert.equal(schema.properties.accessory.length, ACCESSORY_STYLES.length);
  assert.ok(schema.properties.kitStyle.includes('fighter-bare'));
  assert.ok(schema.properties.kitStyle.includes('fighter-gi'));
  assert.ok(schema.properties.eyeStyle.includes('monolid-sharp'));
  assert.ok(schema.properties.skinTone.includes('ivory-warm'));
});

test('fighting batch generation assigns fighter weight classes and fighting upper-body kits', () => {
  const fightCard = generateBatchSquad({
    count: 8,
    seed: 'tokyo-fight-night',
    sport: 'Fighting',
    kitStyle: 'fighter-bare',
    kitPrimary: '#B91C1C',
    kitSecondary: '#FEF3C7',
    backdrop: 'studio-light',
    facialHairChance: 0.4,
    accessoryChance: 0.3,
    uniformKit: false,
  });

  const validClasses = new Set(['FLW', 'BW', 'FW', 'LW', 'WW', 'MW', 'LHW', 'HW']);
  const validFighterKits = new Set([
    'fighter-bare',
    'fighter-rashguard',
    'fighter-gi',
    'fighter-walkout',
  ]);

  assert.equal(fightCard.length, 8);
  for (const fighter of fightCard) {
    assert.ok(validClasses.has(fighter.position), `unexpected weight class ${fighter.position}`);
    assert.ok(
      validFighterKits.has(fighter.recipe.kitStyle),
      `unexpected fighting upper body ${fighter.recipe.kitStyle}`
    );
  }
});
