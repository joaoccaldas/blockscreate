/**
 * Headless logic smoke test for the DOM-free systems.
 * Run with: node test/smoke.mjs
 * Verifies world generation, RLE round-trip, inventory, crafting and civ rules
 * without needing a browser.
 */
import assert from 'node:assert';
import { World, CHUNK_W, rleEncode, rleDecode } from '../src/world/World.js';
import { Inventory } from '../src/systems/Inventory.js';
import { Civilization } from '../src/systems/Civilization.js';
import { craft, availableRecipes, canCraft } from '../src/systems/Crafting.js';
import { RECIPES } from '../src/core/recipes.js';
import { isSolid, AIR, blockId, dropsOf, BLOCK_BY_NAME } from '../src/core/blocks.js';
import { ObjectiveTracker } from '../src/systems/Objectives.js';
import { getEra } from '../src/core/eras.js';
import { getEraManifest } from '../src/core/eraManifests.js';

let passed = 0;
function ok(name) { console.log(`  ✓ ${name}`); passed++; }

// --- World generation ---
const world = new World({ seed: 12345, eraId: 'stone' });
world.generate();
assert.ok(world.grid.length === world.width * world.height, 'grid sized');
let solidCount = 0;
for (let i = 0; i < world.grid.length; i++) if (world.grid[i] !== AIR) solidCount++;
assert.ok(solidCount > world.grid.length * 0.3, 'world has substantial terrain');
assert.ok(world.spawn.y > 0 && world.spawn.y < world.height, 'spawn inside world');
assert.ok(isSolid(world.get(world.spawn.x, world.spawn.y + 1)), 'ground beneath spawn');
assert.ok(world.grid.includes(blockId('clay')), 'world includes clay deposits');
assert.ok(world.grid.includes(blockId('gravel')), 'world includes gravel seams');
assert.ok(world.grid.includes(blockId('fossil_bed')) || world.grid.includes(blockId('meteor_shard')) ||
  world.grid.includes(blockId('standing_stone')) || world.grid.includes(blockId('charcoal_handprint')),
'dinosaur era includes at least one historical clue');
assert.ok(world.getChunkSummary().generated > 0, 'world tracks generated chunks');
assert.strictEqual(world.getChunkSummary().modified, 0, 'fresh generation has no modified chunks');
assert.ok(world.biomeAtLocal(world.spawn.x).id, 'era biome lookup is deterministic');
ok('world generates terrain + valid spawn');

const cellWorld = new World({ seed: 2026, eraId: 'cell' });
cellWorld.generate();
assert.ok(cellWorld.grid.includes(blockId('nutrient_blob')), 'cell era has nutrient blobs');
assert.ok(cellWorld.grid.includes(blockId('mineral_vent')), 'cell era has mineral vents');
assert.ok([blockId('water'), blockId('nutrient_blob')].includes(cellWorld.get(cellWorld.spawn.x, cellWorld.spawn.y)), 'cell era spawn is in open water or nutrient');
assert.ok(cellWorld.biomeAtLocal(cellWorld.spawn.x).id, 'cell era has biome lookup');
ok('first-cell world generates nutrients and vents');

// --- RLE round-trip ---
const rle = rleEncode(world.grid);
const restored = new Uint8Array(world.grid.length);
rleDecode(rle, restored);
assert.deepStrictEqual([...restored], [...world.grid], 'RLE round-trips losslessly');
assert.ok(rle.length < world.grid.length, 'RLE actually compresses');
ok(`RLE round-trip lossless (compressed ${world.grid.length} -> ${rle.length})`);

// --- World serialize/deserialize ---
const ser = world.serialize();
const w2 = World.deserialize(ser);
assert.deepStrictEqual([...w2.grid], [...world.grid], 'world serialize round-trip');
assert.strictEqual(w2.chunkWidth, CHUNK_W, 'chunk width persists');
assert.deepStrictEqual(w2.getChunkSummary(), world.getChunkSummary(), 'chunk summary persists');
ok('world serialize/deserialize');

// --- Expandable world persistence ---
const expandable = new World({ seed: 777, eraId: 'stone', width: 40, height: 40 });
expandable.generate();
const marker = blockId('brick');
expandable.set(5, 10, marker);
const oldWidth = expandable.width;
const expanded = expandable.expand({ left: 8, right: 12 });
assert.deepStrictEqual(expanded, { left: 8, right: 12 }, 'expansion report');
assert.strictEqual(expandable.width, oldWidth + 20, 'world width grows');
assert.strictEqual(expandable.get(13, 10), marker, 'left expansion preserves edited tiles');
assert.ok(expandable.originX < 0, 'origin shifts when prepending');
const expandedRoundTrip = World.deserialize(expandable.serialize());
assert.strictEqual(expandedRoundTrip.get(13, 10), marker, 'expanded world save preserves edits');
assert.strictEqual(expandedRoundTrip.originX, expandable.originX, 'origin persists');
assert.ok(expandedRoundTrip.serialize().chunks.modified.length >= 1, 'modified chunk list persists');
assert.ok(expandedRoundTrip.serialize().chunks.snapshots.some((c) => c.rle.length > 0), 'modified chunk snapshot exists');
ok('world expands horizontally and persists chunk edits');

// --- Inventory ---
const inv = new Inventory();
assert.strictEqual(inv.add('log', 5), 0, 'add returns 0 leftover');
assert.strictEqual(inv.count('log'), 5, 'count works');
assert.ok(inv.remove('log', 3), 'remove succeeds');
assert.strictEqual(inv.count('log'), 2, 'count after remove');
assert.ok(!inv.remove('log', 99), 'over-remove fails');
ok('inventory add/remove/count');

// --- Crafting (era-gated) ---
const stoneSet = new Set(['stone']);
const stoneRecipes = availableRecipes(stoneSet);
assert.ok(stoneRecipes.every((r) => r.era === 'stone'), 'only stone recipes when only stone unlocked');
assert.ok(stoneRecipes.length < RECIPES.length, 'bronze/iron recipes gated out');

const cellSet = new Set(['cell']);
const cellRecipes = availableRecipes(cellSet);
assert.ok(cellRecipes.every((r) => r.era === 'cell'), 'only cell recipes when only cell unlocked');

// Regression: a returning player who has unlocked LATER eras must still only see
// the current era's tier of recipes (no wooden pickaxe while a single cell).
const allUnlocked = new Set(['cell', 'stone', 'bronze', 'iron', 'industrial']);
const cellTier = availableRecipes(allUnlocked, 'cell');
assert.ok(cellTier.length && cellTier.every((r) => r.era === 'cell'),
  'cell era shows only cell recipes even when all eras are unlocked');
const stoneTier = availableRecipes(allUnlocked, 'stone');
assert.ok(stoneTier.some((r) => r.era === 'stone') && stoneTier.every((r) => ['cell', 'stone'].includes(r.era)),
  'stone era shows cell + stone recipes, but nothing from later ages');
assert.ok(availableRecipes(allUnlocked).length >= availableRecipes(allUnlocked, 'industrial').length,
  'the tier gate never adds recipes beyond the unlocked set');
const membraneRecipe = RECIPES.find((r) => r.id === 'lipid_membrane');
const invCell = new Inventory();
invCell.add('nutrient_blob', 2);
assert.ok(craft(membraneRecipe, invCell), 'craft membrane from nutrients');
assert.strictEqual(invCell.count('lipid_membrane'), 4, 'membrane produced');

const inv2 = new Inventory();
inv2.add('log', 1);
const planksRecipe = RECIPES.find((r) => r.id === 'planks');
assert.ok(canCraft(planksRecipe, inv2), 'can craft planks from a log');
assert.ok(craft(planksRecipe, inv2), 'craft planks');
assert.strictEqual(inv2.count('planks'), 4, 'planks produced');
assert.strictEqual(inv2.count('log'), 0, 'log consumed');
const spearRecipe = RECIPES.find((r) => r.id === 'flint_spear');
inv2.add('flint', 2);
inv2.add('stick', 2);
inv2.add('fiber', 1);
assert.ok(canCraft(spearRecipe, inv2), 'can craft a flint spear from survival materials');
assert.ok(craft(spearRecipe, inv2), 'craft flint spear');
assert.strictEqual(inv2.count('flint_spear'), 1, 'flint spear produced');
ok('crafting consumes inputs, produces outputs, respects era gate');

// --- Drops and stations ---
assert.deepStrictEqual(dropsOf(blockId('copper_ore')), ['copper_ore'], 'copper ore drops ore for smelting');
assert.ok(dropsOf(blockId('leaves'), () => 0).includes('fiber'), 'leaves can drop fiber');
const cook = RECIPES.find((r) => r.id === 'cook_food');
const inv3 = new Inventory();
inv3.add('raw_food', 1);
assert.ok(!canCraft(cook, inv3), 'station recipe blocked without station context');
assert.ok(canCraft(cook, inv3, { hasStation: (id) => id === 'campfire' }), 'station recipe allowed with station');
ok('resource drops and station-gated crafting');

// --- Civilization progression ---
const civ = new Civilization('stone');
for (let i = 0; i < 600; i++) civ.onMine(); // 0.5 CP each = 300 CP
assert.ok(civ.cp >= 250, 'CP accrues from mining');
assert.ok(civ.population > 1, 'population grows with CP');
assert.ok(civ.canAdvance(), 'can advance once advanceCost met');
civ.onBuild('campfire');
assert.ok(civ.hasBuilt('campfire'), 'built stations are tracked');
assert.ok(civ.light > 0, 'light infrastructure tracked');
assert.ok(civ.settlementScore() > 0, 'settlement score grows');
ok('civilization CP / population / advance gate');

// --- Per-era objectives ---
const bronzeObjectives = new ObjectiveTracker('bronze');
assert.ok(bronzeObjectives.all.some((o) => o.id === 'smelt_bronze'), 'bronze has era objectives');
assert.strictEqual(bronzeObjectives.stageProgress().stage, 0, 'era stage starts dormant');
bronzeObjectives.completed.add('build_fire');
assert.strictEqual(bronzeObjectives.stageProgress().stage, 1, 'era stage advances after first task');
for (const o of bronzeObjectives.mandatory()) bronzeObjectives.completed.add(o.id);
assert.strictEqual(bronzeObjectives.stageProgress().stage, 3, 'era stage reaches evolved after mandatory goals');
const ironObjectives = new ObjectiveTracker('iron');
assert.ok(ironObjectives.all.some((o) => o.id === 'iron_pick'), 'iron has era objectives');
const cellEra = new ObjectiveTracker('cell');
assert.ok(cellEra.mandatory().some((o) => o.id === 'stabilize_cell'), 'cell era has life-stabilization goal');
assert.ok(cellEra.all.some((o) => o.id === 'advance'), 'cell era opens evolution portal');
const dinosaurEra = new ObjectiveTracker('stone');
assert.ok(dinosaurEra.mandatory().length >= 5, 'dinosaur era has mandatory goals');
assert.ok(dinosaurEra.mastery().some((o) => o.id === 'hunt_predator'), 'dinosaur era tracks predator mastery');
assert.ok(dinosaurEra.mastery().some((o) => o.id === 'make_spear'), 'dinosaur era tracks weapon mastery');
assert.ok(!dinosaurEra.mandatoryDone(), 'mandatory starts incomplete');
const bronzeEra = new ObjectiveTracker('bronze');
assert.ok(bronzeEra.mastery().some((o) => o.id === 'food_store'), 'bronze has storage mastery');
assert.ok(bronzeEra.mastery().some((o) => o.id === 'lit_town'), 'bronze has town-light mastery');
ok('per-era mandatory and mastery objective sets');

// --- Era manifests ---
const originEra = getEra('cell');
assert.strictEqual(originEra.name, 'First Cell');
assert.strictEqual(getEraManifest('cell').playerForm, 'proto-cell');
const era = getEra('stone');
const manifest = getEraManifest('stone');
assert.strictEqual(era.name, 'Age of Dinosaurs');
assert.ok(manifest.historicalClues.includes('fossil_bed'), 'dinosaur era has fossil clue metadata');
assert.ok(manifest.branches.some((b) => b.id === 'saurian_echo'), 'alternate-history branch is data-driven');
assert.ok(BLOCK_BY_NAME.fossil_bed.clue === 'fossil_bed', 'clue blocks map to clue ids');
ok('era manifests provide historical context and branches');

console.log(`\nAll ${passed} smoke checks passed.`);
