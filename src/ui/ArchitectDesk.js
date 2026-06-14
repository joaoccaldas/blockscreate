export class ArchitectDesk {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('architectDesk');
    this.gridEl = document.getElementById('architectGrid');
    this.paletteEl = document.getElementById('architectPalette');
    
    document.getElementById('architectClose').onclick = () => this.close();
    document.getElementById('architectSave').onclick = () => this.saveBlueprint();
    document.getElementById('architectClear').onclick = () => this.generateGrid();
    
    this.width = 16;
    this.height = 16;
    this.selectedBlock = 1; // Dirt by default
    this.grid = []; // 2D array of block IDs
  }

  open() {
    this.el.classList.remove('hidden');
    this.game.audio?.play('ui');
    this.populatePalette();
    this.generateGrid();
  }

  close() {
    this.el.classList.add('hidden');
    this.game.audio?.play('ui');
  }

  populatePalette() {
    this.paletteEl.innerHTML = '';
    // Provide a small subset of common building blocks
    const blocks = [0, 1, 2, 3, 10, 11, 25, 26, 27, 43]; 
    // 0: Air, 1: Dirt, 2: Grass, 3: Stone, 10: Wood, 11: Leaves, 25: Sand, 26: Sandstone, 27: Glass, 43: Brick
    
    blocks.forEach(id => {
      const btn = document.createElement('button');
      btn.className = 'architect-palette-btn';
      if (id === 0) {
        btn.textContent = '✖';
        btn.title = 'Eraser (Air)';
        btn.style.background = '#222';
      } else {
        const block = this.game.world.getBlockDef ? this.game.world.getBlockDef(id) : null;
        if (block && block.colors) {
          btn.style.background = block.colors.side || block.colors.base;
          btn.title = block.label || block.name;
        } else {
          btn.style.background = '#888';
        }
      }
      
      btn.onclick = () => {
        this.selectedBlock = id;
        document.querySelectorAll('.architect-palette-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.game.audio?.play('ui');
      };
      
      if (id === this.selectedBlock) btn.classList.add('active');
      this.paletteEl.appendChild(btn);
    });
  }

  generateGrid() {
    this.gridEl.innerHTML = '';
    this.gridEl.style.display = 'grid';
    this.gridEl.style.gridTemplateColumns = `repeat(${this.width}, 1fr)`;
    this.gridEl.style.gap = '1px';
    
    this.grid = [];
    for (let y = 0; y < this.height; y++) {
      const row = [];
      for (let x = 0; x < this.width; x++) {
        row.push(0); // init with Air
        const cell = document.createElement('div');
        cell.className = 'architect-cell';
        cell.dataset.x = x;
        cell.dataset.y = y;
        
        // Handle drawing
        const draw = (e) => {
          if (e.buttons === 1 || e.type === 'mousedown') {
            this.setBlock(x, y, this.selectedBlock, cell);
          }
        };
        
        cell.addEventListener('mousedown', draw);
        cell.addEventListener('mouseenter', draw);
        
        this.gridEl.appendChild(cell);
      }
      this.grid.push(row);
    }
  }
  
  setBlock(x, y, id, cellEl) {
    if (this.grid[y][x] !== id) {
      this.grid[y][x] = id;
      if (id === 0) {
        cellEl.style.background = 'transparent';
      } else {
        const block = this.game.world.getBlockDef ? this.game.world.getBlockDef(id) : null;
        if (block && block.colors) {
          cellEl.style.background = block.colors.side || block.colors.base;
        } else {
          cellEl.style.background = '#888';
        }
      }
    }
  }

  saveBlueprint() {
    // Convert 2D grid to 1D array (bottom-up if needed, but our Game.js assumes standard iteration)
    const blocks = [];
    let empty = true;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const id = this.grid[y][x];
        blocks.push(id);
        if (id !== 0) empty = false;
      }
    }
    
    if (empty) {
      this.game.hud?.toast('Blueprint is empty!', 2000);
      return;
    }
    
    const bp = { id: 'bp_' + Date.now(), w: this.width, h: this.height, blocks, name: 'Architect Blueprint' };
    
    this.game.hud?.prompt('Name this blueprint:', 'Architect Blueprint', (name) => {
      if (name) {
        bp.name = name;
        this.game.blueprints = this.game.blueprints || [];
        this.game.blueprints.push(bp);
        if (this.game.saveBlueprints) {
          this.game.saveBlueprints(this.game.blueprints);
        } else if (window.SaveManager) { // Fallback
           window.SaveManager.saveBlueprints(this.game.blueprints);
        }
        
        this.game.hud?.toast(`Saved architect blueprint: ${name}`);
        this.game.audio?.play('ui');
        this.close();
      }
    });
  }
}
