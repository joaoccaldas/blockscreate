/**
 * Block registry.
 *
 * Blocks are the building material of the world grid. Each block has a numeric
 * id (0 = air) so the world can be stored compactly and serialized cheaply.
 *
 * Adding a new block = adding one entry here. Everything else (rendering,
 * mining, placing, inventory) is data-driven off this registry, which is what
 * keeps the engine modular and scalable across eras.
 *
 * Fields:
 *   id       numeric grid id
 *   name     stable string key (also the inventory item id when placeable)
 *   label    human readable
 *   solid    blocks movement / collides
 *   hardness mining time in seconds with bare hands (0 = instant)
 *   tool     preferred tool kind ('pickaxe'|'axe'|'shovel'|'hand')
 *   colors   { base, top, side } for the pseudo-3D shaded look
 *   drops    item id, weighted list, or null (defaults to the block's own name)
 *   era      earliest era this block naturally generates / is craftable in
 *   light    light emitted (0..1), used for torches/fire later
 *   minTier  minimum matching-tool tier required to harvest a drop (0 = hands).
 *            Mining with a weaker/wrong tool is refused; see Game._canMine.
 *   falls    true if the block obeys gravity (sand/gravel) when unsupported.
 */

export const AIR = 0;

const defs = [
  { id: 0,  name: 'air',        label: 'Air',          solid: false, hardness: 0,  tool: 'hand',    colors: null, era: 'stone' },

  // Natural terrain
  { id: 1,  name: 'grass',      label: 'Grass',        solid: true,  hardness: 0.6, tool: 'shovel',  colors: { base: '#5a9e3f', top: '#6fc04e', side: '#4a8233' }, era: 'stone' },
  { id: 2,  name: 'dirt',       label: 'Dirt',         solid: true,  hardness: 0.5, tool: 'shovel',  colors: { base: '#7a5230', top: '#8a5f38', side: '#653f23' }, era: 'stone' },
  { id: 3,  name: 'stone',      label: 'Stone',        solid: true,  hardness: 1.6, tool: 'pickaxe', minTier: 1, colors: { base: '#7d7d7d', top: '#8c8c8c', side: '#6a6a6a' }, era: 'stone', drops: 'cobblestone' },
  { id: 4,  name: 'sand',       label: 'Sand',         solid: true,  hardness: 0.5, tool: 'shovel',  falls: true, colors: { base: '#dccb8a', top: '#e8d99c', side: '#c6b673' }, era: 'stone' },
  { id: 5,  name: 'water',      label: 'Water',        solid: false, hardness: 0,  tool: 'hand',    colors: { base: '#3b6fd4', top: '#4f86ee', side: '#2f5bb0' }, era: 'stone', liquid: true },
  { id: 6,  name: 'bedrock',    label: 'Bedrock',      solid: true,  hardness: Infinity, tool: 'pickaxe', colors: { base: '#3a3a3a', top: '#454545', side: '#2c2c2c' }, era: 'stone' },

  // Wood / plants
  { id: 7,  name: 'log',        label: 'Wood Log',     solid: true,  hardness: 1.1, tool: 'axe',     colors: { base: '#7b5a31', top: '#caa56a', side: '#684c29' }, era: 'stone', drops: 'log' },
  { id: 8,  name: 'leaves',     label: 'Leaves',       solid: true,  hardness: 0.2, tool: 'hand',    colors: { base: '#3f8a37', top: '#4ea043', side: '#347430' }, era: 'stone', drops: [{ id: 'stick', chance: 0.45 }, { id: 'fiber', chance: 0.35 }] },
  { id: 9,  name: 'planks',     label: 'Wood Planks',  solid: true,  hardness: 1.0, tool: 'axe',     colors: { base: '#b78a4e', top: '#c89a5c', side: '#9e7740' }, era: 'stone' },

  // Ores
  { id: 10, name: 'coal_ore',   label: 'Coal Ore',     solid: true,  hardness: 2.2, tool: 'pickaxe', minTier: 1, colors: { base: '#5a5a5a', top: '#6a6a6a', side: '#484848' }, era: 'stone', drops: 'coal', fleck: '#1a1a1a', fleckShape: 'square' },
  { id: 11, name: 'copper_ore', label: 'Copper Ore',   solid: true,  hardness: 2.6, tool: 'pickaxe', minTier: 1, colors: { base: '#857c6e', top: '#968b7b', side: '#6f675b' }, era: 'bronze', drops: 'copper_ore', fleck: '#c87f4a', fleckShape: 'diamond' },
  { id: 12, name: 'tin_ore',    label: 'Tin Ore',      solid: true,  hardness: 2.6, tool: 'pickaxe', minTier: 1, colors: { base: '#8a8a86', top: '#9b9b96', side: '#727270' }, era: 'bronze', drops: 'tin_ore', fleck: '#d8d8d0', fleckShape: 'circle' },
  { id: 13, name: 'iron_ore',   label: 'Iron Ore',     solid: true,  hardness: 3.2, tool: 'pickaxe', minTier: 2, colors: { base: '#8a7f76', top: '#9a8e84', side: '#736a62' }, era: 'iron', drops: 'iron_ore', fleck: '#d6b8a0', fleckShape: 'plus' },
  { id: 14, name: 'gold_ore',   label: 'Gold Ore',     solid: true,  hardness: 3.0, tool: 'pickaxe', minTier: 2, colors: { base: '#8a8260', top: '#9c9470', side: '#726b4f' }, era: 'iron', drops: 'gold_ore', fleck: '#f4d24a', fleckShape: 'star' },

  // Crafted / civilization building blocks
  { id: 15, name: 'cobblestone',label: 'Cobblestone',  solid: true,  hardness: 1.8, tool: 'pickaxe', minTier: 1, colors: { base: '#6f6f6f', top: '#808080', side: '#5c5c5c' }, era: 'stone' },
  { id: 16, name: 'brick',      label: 'Bricks',       solid: true,  hardness: 2.0, tool: 'pickaxe', colors: { base: '#9e4b3a', top: '#b25946', side: '#853d30' }, era: 'bronze' },
  { id: 17, name: 'thatch',     label: 'Thatch Roof',  solid: true,  hardness: 0.4, tool: 'hand',    colors: { base: '#c2a martyr', top: '#d4b15a', side: '#a88f3f' }, era: 'stone' },
  { id: 18, name: 'torch',      label: 'Torch',        solid: false, hardness: 0,  tool: 'hand',    colors: { base: '#ffb347', top: '#ffd27a', side: '#e08a2a' }, era: 'stone', light: 0.9 },
  { id: 19, name: 'campfire',   label: 'Campfire',     solid: true,  hardness: 0.3, tool: 'hand',    colors: { base: '#a8521f', top: '#ff7b29', side: '#7d3c16' }, era: 'stone', light: 0.8 },
  { id: 20, name: 'clay',       label: 'Clay Deposit', solid: true,  hardness: 0.7, tool: 'shovel',  colors: { base: '#9a8d7a', top: '#afa18a', side: '#807462' }, era: 'stone', drops: 'clay' },
  { id: 21, name: 'gravel',     label: 'Gravel',       solid: true,  hardness: 0.7, tool: 'shovel',  falls: true, colors: { base: '#77756f', top: '#8a8882', side: '#62605b' }, era: 'stone', drops: [{ id: 'flint', chance: 0.4 }, { id: 'gravel', chance: 1 }] },

  // Historical clues / decorations
  { id: 22, name: 'fossil_bed',         label: 'Fossil Bed',         solid: true,  hardness: 1.4, tool: 'pickaxe', colors: { base: '#8d826f', top: '#d9cfb7', side: '#6f6658' }, era: 'stone', drops: 'fossil_bed', clue: 'fossil_bed' },
  { id: 23, name: 'meteor_shard',       label: 'Meteor Shard',       solid: true,  hardness: 2.0, tool: 'pickaxe', colors: { base: '#51485c', top: '#8e6bd6', side: '#2e2938' }, era: 'stone', drops: 'meteor_shard', clue: 'meteor_shard', light: 0.35 },
  { id: 24, name: 'charcoal_handprint', label: 'Charcoal Handprint', solid: false, hardness: 0.2, tool: 'hand',    colors: { base: '#2c2520', top: '#3a3028', side: '#181411' }, era: 'stone', drops: 'charcoal_handprint', clue: 'charcoal_handprint' },
  { id: 25, name: 'standing_stone',     label: 'Standing Stone',     solid: true,  hardness: 2.2, tool: 'pickaxe', colors: { base: '#6c6f68', top: '#85887f', side: '#4f524c' }, era: 'stone', drops: 'standing_stone', clue: 'migration_marker' },
  { id: 26, name: 'hide_wall',          label: 'Hide Wall',          solid: true,  hardness: 0.5, tool: 'hand',    colors: { base: '#9a6a42', top: '#b78254', side: '#704a2c' }, era: 'stone' },
  { id: 27, name: 'bone_pile',          label: 'Bone Pile',          solid: true,  hardness: 0.6, tool: 'hand',    colors: { base: '#cfc5a8', top: '#eee3c5', side: '#9b9077' }, era: 'stone', drops: 'bone_pile' },

  // Origin-of-life era
  { id: 28, name: 'primordial_mud',      label: 'Primordial Mud',     solid: true,  hardness: 0.25, tool: 'hand',   colors: { base: '#276f68', top: '#3fb8a8', side: '#1d514d' }, era: 'cell', drops: 'primordial_mud' },
  { id: 29, name: 'nutrient_blob',       label: 'Nutrient Blob',      solid: false, hardness: 0.15, tool: 'hand',   colors: { base: '#73e06a', top: '#b8ff85', side: '#3aa84d' }, era: 'cell', drops: 'nutrient_blob', light: 0.15 },
  { id: 30, name: 'mineral_vent',        label: 'Mineral Vent',       solid: false, hardness: 0.35, tool: 'hand',   colors: { base: '#506a76', top: '#9bd6e0', side: '#35424a' }, era: 'cell', drops: 'mineral_vent', light: 0.25 },
  { id: 31, name: 'lipid_membrane',      label: 'Lipid Membrane',     solid: true,  hardness: 0.2,  tool: 'hand',   colors: { base: '#e8a8ff', top: '#ffd6ff', side: '#9f66c8' }, era: 'cell', drops: 'lipid_membrane' },

  // Bronze Age farming
  { id: 32, name: 'farm_plot',      label: 'Farm Plot',      solid: true,  hardness: 0.45, tool: 'shovel', colors: { base: '#5f3d24', top: '#7a5230', side: '#3f2818' }, era: 'bronze', drops: 'farm_plot' },
  { id: 33, name: 'wheat_seedling', label: 'Wheat Seedling', solid: false, hardness: 0.15, tool: 'hand',   colors: { base: '#6ea647', top: '#9ed36a', side: '#4f7f35' }, era: 'bronze', drops: 'wheat_seeds' },
  { id: 34, name: 'wheat_green',    label: 'Green Wheat',    solid: false, hardness: 0.15, tool: 'hand',   colors: { base: '#94b84f', top: '#bfd46a', side: '#6e8a3d' }, era: 'bronze', drops: 'wheat_seeds' },
  { id: 35, name: 'wheat_ripe',     label: 'Ripe Wheat',     solid: false, hardness: 0.15, tool: 'hand',   colors: { base: '#d9b84a', top: '#f0d76b', side: '#a88931' }, era: 'bronze', drops: [{ id: 'wheat', chance: 1 }, { id: 'wheat_seeds', chance: 1 }] },

  // City systems
  { id: 36, name: 'granary',    label: 'Granary',     solid: true,  hardness: 1.0, tool: 'axe',     colors: { base: '#b8863f', top: '#d3ad5f', side: '#7d572b' }, era: 'bronze' },
  { id: 37, name: 'market',     label: 'Market Stall',solid: true,  hardness: 0.8, tool: 'axe',     colors: { base: '#9a4f3f', top: '#e5c15a', side: '#66352d' }, era: 'bronze' },
  { id: 38, name: 'gate',       label: 'City Gate',   solid: true,  hardness: 1.5, tool: 'axe',     colors: { base: '#6b4428', top: '#9a6a42', side: '#3f2818' }, era: 'iron' },
  { id: 39, name: 'road',       label: 'Stone Road',  solid: false, hardness: 0.6, tool: 'pickaxe', colors: { base: '#6f6f68', top: '#8a8a82', side: '#55554f' }, era: 'iron' },
  { id: 40, name: 'auto_miner', label: 'Auto Miner',  solid: true,  hardness: 2.4, tool: 'pickaxe', minTier: 2, colors: { base: '#4f5660', top: '#8b95a1', side: '#303740' }, era: 'industrial', light: 0.2 },
  { id: 41, name: 'caravan_post', label: 'Caravan Post', solid: true,  hardness: 0.9, tool: 'axe',     colors: { base: '#7a5230', top: '#e5c15a', side: '#4e341d' }, era: 'bronze' },
  { id: 42, name: 'windmill',     label: 'Windmill',     solid: true,  hardness: 1.6, tool: 'axe',     colors: { base: '#d9cfb7', top: '#f5e8c8', side: '#8f7d5d' }, era: 'industrial', light: 0.1 },
  { id: 43, name: 'build_site',   label: 'Build Site',   solid: false, hardness: 0.2, tool: 'hand',    colors: { base: '#f4d24a', top: '#fff0a0', side: '#a88931' }, era: 'bronze', light: 0.1 },

  // Industrial production chain: smelter turns town ore into steel; the factory
  // turns steel into finished machine parts (see Game._updateAutomation).
  { id: 44, name: 'smelter',  label: 'Smelter', solid: true, hardness: 2.6, tool: 'pickaxe', minTier: 2, colors: { base: '#5a4a44', top: '#7a655c', side: '#3c302c' }, era: 'industrial', light: 0.5 },
  { id: 45, name: 'factory',  label: 'Factory', solid: true, hardness: 2.8, tool: 'pickaxe', minTier: 2, colors: { base: '#586068', top: '#8a96a2', side: '#383e44' }, era: 'industrial', light: 0.3 },
  // Conveyor: a non-solid belt that links machines into supply lines so factories
  // get fed (see systems/IndustryNetwork.js). Walkable, cheap, no pollution.
  { id: 46, name: 'conveyor', label: 'Conveyor Belt', solid: false, hardness: 0.6, tool: 'pickaxe', colors: { base: '#3c4250', top: '#aeb6c2', side: '#272c36' }, era: 'industrial' },
  { id: 62, name: 'storage_vault', label: 'Storage Vault', solid: true, hardness: 2.2, tool: 'pickaxe', colors: { base: '#4b5563', top: '#6b7280', side: '#374151' }, era: 'industrial' },
  { id: 63, name: 'filter_sorter', label: 'Filter Sorter', solid: false, hardness: 0.8, tool: 'pickaxe', colors: { base: '#3b82f6', top: '#60a5fa', side: '#2563eb' }, era: 'industrial', light: 0.2 },
  // Power grid: a coal generator (dirty, high capacity) feeds machines through
  // power lines (see systems/PowerGrid.js). Windmills are the clean alternative.
  { id: 47, name: 'generator',  label: 'Coal Generator', solid: true,  hardness: 2.6, tool: 'pickaxe', minTier: 2, colors: { base: '#4a3c30', top: '#7a5a2c', side: '#2e251d' }, era: 'industrial', light: 0.45 },
  { id: 48, name: 'power_line', label: 'Power Line',     solid: false, hardness: 0.4, tool: 'pickaxe', colors: { base: '#3a2f22', top: '#e0b24a', side: '#241c12' }, era: 'industrial', light: 0.08 },
  { id: 61, name: 'turret',     label: 'Auto Turret',    solid: true,  hardness: 3.5, tool: 'pickaxe', colors: { base: '#882222', top: '#aa3333', side: '#551111' }, era: 'industrial', light: 0.2 },

  // Deep mining layer: below ~50 tiles the stone hardens, magma pools glow as a
  // hazard, and crystal — the deep-time treasure — only forms down there.
  { id: 49, name: 'deep_stone',  label: 'Deep Stone',  solid: true,  hardness: 3.4, tool: 'pickaxe', minTier: 2, colors: { base: '#55505c', top: '#646070', side: '#443f4c' }, era: 'stone', drops: 'cobblestone' },
  { id: 50, name: 'magma',       label: 'Magma',       solid: false, hardness: 0,   tool: 'hand',    colors: { base: '#e0531e', top: '#ff7b29', side: '#a83a12' }, era: 'stone', liquid: true, light: 0.85, drops: [] },
  { id: 51, name: 'crystal_ore', label: 'Crystal Ore', solid: true,  hardness: 3.8, tool: 'pickaxe', minTier: 2, colors: { base: '#5e5470', top: '#6f6485', side: '#4a425a' }, era: 'stone', drops: 'crystal', fleck: '#b388ff', light: 0.25 },

  // Buried ruins & treasure: carved chambers underground reward exploration.
  { id: 52, name: 'ruin_brick', label: 'Ruined Brick', solid: true, hardness: 2.4, tool: 'pickaxe', colors: { base: '#6b6354', top: '#867c69', side: '#544d42' }, era: 'stone', drops: 'cobblestone' },
  { id: 53, name: 'treasure',   label: 'Buried Cache',  solid: true, hardness: 1.2, tool: 'hand',    colors: { base: '#b8923a', top: '#f4d24a', side: '#8a6c28' }, era: 'stone', treasure: true, light: 0.3, fleck: '#fff0a8' },

  // Age of Flora: Cultivation branch distinct blocks
  { id: 54, name: 'giant_vine', label: 'Giant Vine',   solid: false, hardness: 0.4, tool: 'axe',     colors: { base: '#2b5e28', top: '#428f3e', side: '#20471e' }, era: 'flora', drops: 'fiber', climbable: true },
  { id: 55, name: 'spore_pod',  label: 'Spore Pod',    solid: true,  hardness: 0.3, tool: 'hand',    colors: { base: '#224036', top: '#70e28b', side: '#1a3028' }, era: 'flora', drops: 'spores', light: 0.65 },

  // Trade Republic: Commerce branch distinct blocks
  { id: 56, name: 'vault_block', label: 'Vault Block', solid: true,  hardness: 3.0, tool: 'pickaxe', colors: { base: '#e2bd68', top: '#f2cd78', side: '#c29d48' }, era: 'republic', drops: 'vault_block' },
  { id: 57, name: 'mint_block',  label: 'Mint Block',  solid: true,  hardness: 2.8, tool: 'pickaxe', colors: { base: '#423d38', top: '#544d47', side: '#302b28' }, era: 'republic', drops: 'mint_block' },
  // Interactive Lore & Puzzles
  {
    id: 58, name: 'cave_painting', label: 'Cave Painting', solid: false, hardness: 0.1, tool: 'hand',
    colors: { base: '#705040', top: '#8a6652', side: '#573d31' }, era: 'stone', drops: [],
    interact: (game, x, y) => {
      game.hud?.bigToast('<span style="color:#d4b15a;font-size:1.2em;">"We are not the first. The sky fell once before."</span><br><br><small><i>An ancient clue added to Codex</i></small>', 4000);
      game.discoveries?.unlock?.('first_shelter'); // Just to give it some weight
    }
  },
  {
    id: 59, name: 'strange_obelisk', label: 'Strange Obelisk', solid: true, hardness: 99, tool: 'pickaxe',
    colors: { base: '#1a1829', top: '#2e2b42', side: '#12101c' }, era: 'stone', fleck: '#ff0055', light: 0.5,
    interact: (game, x, y) => {
      game.hud?.toast('🌀 Space bends...', 2000);
      // Teleport randomly within 15 blocks
      const nx = Math.floor(game.player.x + (Math.random() * 30 - 15));
      let ny = game.world.getSurface(nx) - 1;
      if (ny > 0) {
        game.player.x = nx + 0.5;
        game.player.y = ny;
        game.player.vy = 0;
        game.camera?.snap(game.player);
      }
    }
  },
  {
    id: 60, name: 'lockbox', label: 'Lockbox', solid: true, hardness: 1.5, tool: 'hand',
    colors: { base: '#423d38', top: '#544d47', side: '#302b28' }, era: 'industrial', drops: [],
    interact: (game, x, y) => {
      // Turn into air and drop loot
      game.world.set(x, y, AIR);
      game.hud?.toast('🔓 Lockbox opened!', 1500);
      game.audio?.play?.('ui');
      // Drop generic treasure
      game.inventory?.add?.('trade_bead', Math.floor(Math.random() * 3) + 1);
      game.inventory?.add?.('steel', Math.floor(Math.random() * 2) + 1);
    }
  },
  {
    id: 61, name: 'matrix_node', label: 'Matrix Node', solid: true, hardness: 99, tool: 'pickaxe',
    colors: { base: '#000000', top: '#002200', side: '#001100' }, era: 'republic', fleck: '#00ff00', light: 0.8,
    interact: (game, x, y) => {
      game.matrixTerminal?.open(x, y);
    }
  },
  {
    id: 62, name: 'anomaly', label: 'Reality Anomaly', solid: true, hardness: 99, tool: 'pickaxe',
    colors: { base: '#2b005e', top: '#450099', side: '#1d003d' }, era: 'stone', fleck: '#00ffcc', light: 1.0,
    interact: (game, x, y) => {
      game.matrixTerminal?.open(x, y);
    }
  },
  {
    id: 63, name: 'ghost_block', label: 'Holographic Projection', solid: false, hardness: 0, tool: 'hand',
    colors: { base: 'rgba(0, 255, 255, 0.4)', top: 'rgba(0, 255, 255, 0.6)', side: 'rgba(0, 200, 255, 0.3)' }, era: 'stone', light: 0.3,
    interact: (game, x, y) => {
      game.fillGhostBlock?.(x, y);
    }
  },
  {
    id: 64, name: 'glitch_wireframe', label: 'Corrupted Data', solid: true, hardness: 2.0, tool: 'hand',
    colors: { base: 'rgba(255, 0, 255, 0.4)', top: 'rgba(255, 0, 255, 0.8)', side: 'rgba(100, 0, 100, 0.5)' }, era: 'stone', light: 0.5,
    interact: (game, x, y) => {
      if (game.inventory.count('matrix_shard') > 0) {
        game.inventory.remove('matrix_shard', 1);
        game.world.set(x, y, 1); // Turns into grass
        game.audio?.play('level_up');
        game.particles.burst(x+0.5, y+0.5, '#00ff00', 10);
        game.hud?.toast('Glitch patched.', 1500);
      } else {
        game.hud?.toast('Requires a Matrix Shard to patch.', 2000);
      }
    }
  },
  {
    id: 65, name: 'paradox_core', label: 'Paradox Core', solid: true, hardness: 5.0, tool: 'pickaxe',
    colors: { base: '#ff00ff', top: '#00ffff', side: '#ffff00' }, era: 'stack', light: 1.5,
    interact: (game, x, y) => {
      // Activating the paradox core transmutes all surrounding blocks randomly
      game.audio?.play('level_up');
      game.particles.burst(x+0.5, y+0.5, '#ffffff', 30);
      game.hud?.toast('Reality warped!', 2000);
      for(let dy=-2; dy<=2; dy++){
        for(let dx=-2; dx<=2; dx++){
          if(Math.random()<0.5 && game.world.get(x+dx, y+dy) !== AIR) {
            game.world.set(x+dx, y+dy, Math.floor(Math.random() * 20) + 1);
          }
        }
      }
      game.world.set(x, y, AIR); // Consumes itself
    }
  },
  {
    id: 66, name: 'reality_engine_core', label: 'Reality Engine Core', solid: true, hardness: 99, tool: 'pickaxe',
    colors: { base: '#2b005e', top: '#5e00b3', side: '#1d0040' }, era: 'stack', light: 0.9, fleck: '#00ffff',
    interact: (game, x, y) => {
      // Megastructure win condition trigger
      if (game.startMegastructureSequence) {
        game.startMegastructureSequence(x, y);
      }
    }
  },
  { id: 67, name: 'reality_engine_casing', label: 'Engine Casing', solid: true, hardness: 5.0, tool: 'pickaxe', colors: { base: '#1a1a24', top: '#2c2c3d', side: '#0e0e14' }, era: 'stack' }
];

// fix accidental typo above without breaking the table layout
defs[17].colors = { base: '#c2a14a', top: '#d4b15a', side: '#a88f3f' };

/** id -> def */
export const BLOCKS = {};
/** name -> def */
export const BLOCK_BY_NAME = {};

for (const d of defs) {
  BLOCKS[d.id] = d;
  BLOCK_BY_NAME[d.name] = d;
}

export function getBlock(id) {
  return BLOCKS[id] || BLOCKS[AIR];
}

export function blockId(name) {
  const b = BLOCK_BY_NAME[name];
  return b ? b.id : AIR;
}

export function isSolid(id) {
  const b = BLOCKS[id];
  return !!(b && b.solid);
}

/** Backward-compatible primary item dropped when a block is mined. */
export function dropOf(id) {
  const drops = dropsOf(id, () => 0);
  return drops[0] || null;
}

/** All item ids dropped when a block is mined. */
export function dropsOf(id, rng = Math.random) {
  const b = BLOCKS[id];
  if (!b) return [];
  if (b.drops == null) return [b.name];
  if (typeof b.drops === 'string') return [b.drops];
  const out = [];
  for (const d of b.drops) {
    if ((d.chance ?? 1) >= 1 || rng() <= d.chance) out.push(d.id);
  }
  return out;
}

/** Minimum matching-tool tier needed to harvest this block (0 = bare hands). */
export function minTierOf(id) {
  const b = BLOCKS[id];
  return b && b.minTier ? b.minTier : 0;
}

/** Does this block fall when the tile beneath it is empty? */
export function fallsOf(id) {
  const b = BLOCKS[id];
  return !!(b && b.falls);
}

/** Is this block climbable (like a vine/ladder)? */
export function isClimbable(id) {
  const b = BLOCKS[id];
  return !!(b && b.climbable);
}
