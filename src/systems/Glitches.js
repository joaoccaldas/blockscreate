import { blockId, AIR } from '../core/blocks.js';

/**
 * Handles physical glitches in the simulation.
 */
export class Glitches {
  constructor(game) {
    this.game = game;
    this.timer = 0;
    this.interval = 15; // attempt a glitch every 15 seconds
  }

  update(dt) {
    if (this.game.mode === 'creative') return;
    
    // Only glitch if the player has at least unlocked some truth (meta progression)
    if (this.game.inventory.count('matrix_shard') === 0 && !this.game.progress?.hasRealitySplit) return;

    this.timer += dt;
    if (this.timer > this.interval) {
      this.timer = 0;
      this.attemptGlitch();
    }
  }

  attemptGlitch() {
    // 20% chance to actually manifest a glitch
    if (Math.random() > 0.2) return;
    
    // Pick a random block near the player
    const px = Math.floor(this.game.player.x);
    const py = Math.floor(this.game.player.y);
    
    const r = 15;
    const tx = px + Math.floor(Math.random() * r * 2) - r;
    const ty = py + Math.floor(Math.random() * r * 2) - r;
    
    const currentId = this.game.world.get(tx, ty);
    
    // Don't glitch air, bedrock, or already glitched blocks
    if (currentId !== AIR && currentId !== blockId('bedrock') && currentId !== blockId('glitch_wireframe')) {
      // Manifest the glitch!
      this.game.world.set(tx, ty, blockId('glitch_wireframe'));
      
      // Play a creepy sound
      this.game.audio?.play('hurt');
      
      // Emit particles
      this.game.particles.burst(tx + 0.5, ty + 0.5, '#ff00ff', 15);
      
      // If it's on-screen, maybe alert the player briefly
      const bounds = this.game.camera?.bounds;
      if (bounds && tx >= bounds.left && tx <= bounds.right && ty >= bounds.top && ty <= bounds.bottom) {
        // Just a subtle visual cue
      }
    }
  }
}
