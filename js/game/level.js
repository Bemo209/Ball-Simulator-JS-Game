import Game from '../engine/game.js';
import Confiner from '../engine/confiner.js';
import Platform from './platform.js';
import Player from './player.js';
import BounceWall from './bounceWall.js';
import CatchZone from './catchZone.js';
import Collectible from './collectible.js';
import PlayerUI from './PlayerUI.js';
import HealthBar from './healthBar.js';
import { Images } from '../engine/resources.js';

// Main game level that sets up objects, rules, win/lose states, and screens
class Level extends Game {
    constructor(canvasId) {
        super(canvasId);

        this.started = false;
        this.targetScore = 8;
        this.maxThrows = 10;
        this.victory = false;
        this.gameOver = false;

        this.groundY = this.canvas.height - 40;
        let zoneWidth = Math.max(240, Math.round(this.canvas.width * 0.24));
        let zoneHeight = Math.max(220, Math.round(this.canvas.height * 0.36));

        let healthBar = new HealthBar(this.canvas.width - 170, 14, 150, 12);

        // Create catch zone on the left
        this.catchZone = new CatchZone(30, this.groundY - zoneHeight, zoneWidth, zoneHeight);
        this.addGameObject(this.catchZone);

        // Create player and lock camera to screen bounds
        this.player = new Player(80, this.groundY - 105, 90, 90, healthBar);
        this.camera.confiner = new Confiner(0, 0, this.canvas.width, this.canvas.height);
        this.camera.target = this.player;
        this.addGameObject(this.player);

        // Add ground platform across the bottom
        this.addGameObject(new Platform(0, this.groundY, this.canvas.width + 200, 40, Images.Tile));

        // Create moving bounce wall on the right
        let wallX = Math.round(this.canvas.width * 0.80);
        let wallHeight = Math.max(190, Math.round(this.canvas.height * 0.34));
        let patrolTop = Math.max(80, this.groundY - 380);
        this.bounceWall = new BounceWall(
            wallX,
            this.groundY - wallHeight - 30,
            28,
            wallHeight,
            '#2c3e50',
            0.92,
            patrolTop,
            this.groundY
        );
        this.addGameObject(this.bounceWall);

        // Add HUD text and health bar
        let ui = new PlayerUI(14, 14, this.targetScore, this.maxThrows);
        this.addGameObject(ui);
        ui.addGameObject(healthBar, this.canvas.width - 200, 14);

        this.collectibleTimer = 3.0;

        // Listen for Enter/Space to start and Enter/R to restart
        window.addEventListener('keydown', (e) => {
            if (!this.started && (e.code === 'Enter' || e.code === 'Space')) 
            {
                e.preventDefault();
                this.started = true;
                return;
            }
            if ((this.victory || this.gameOver) && (e.code === 'Enter' || e.code === 'KeyR')) 
            {
                window.location.reload();
            }
        });

        this.canvas.addEventListener('click', () => {
            if (!this.started) 
            {
                this.started = true;
            }
        });
    }

    // Spawns a random power-up star between the catch zone and the wall
    spawnRandomCollectible() {
        let activeCollectibles = this.gameObjects.filter(obj => obj instanceof Collectible);
        if (activeCollectibles.length >= 2) return;

        let safeLeft = this.catchZone.x + (this.player.baseCatchZoneWidth || this.catchZone.width) + 40;
        let safeRight = Math.max(safeLeft + 40, this.bounceWall.x - 45);
        let spawnX = Math.floor(safeLeft + Math.random() * (safeRight - safeLeft));

        let minY = Math.max(110, this.groundY - 320);
        let maxY = this.groundY - 90;
        let spawnY = Math.floor(minY + Math.random() * (maxY - minY));

        this.addGameObject(new Collectible(spawnX, spawnY));
    }

    // Increases difficulty each time the player catches a ball
    onCatchScored(score) {
        this.bounceWall.moveSpeed = 240 + score * 22;

        let newHeight = Math.max(120, this.bounceWall.height - 8);
        this.bounceWall.height = newHeight;
        this.bounceWall.targetHeight = Math.max(36, Math.round(newHeight * 0.3));
        this.bounceWall.targetOffsetY = (newHeight - this.bounceWall.targetHeight) / 2;

        // Shift the wall horizontally for the next throw
        let minWallX = Math.round(this.canvas.width * 0.72);
        let maxWallX = Math.round(this.canvas.width * 0.86);
        this.bounceWall.x = Math.floor(minWallX + Math.random() * (maxWallX - minWallX));
    }

    update(deltaTime) {
        // Pause gameplay until the start screen is dismissed or after win/loss
        if (!this.started || this.victory || this.gameOver) return;

        super.update(deltaTime);

        // Spawn power-up stars on a timer
        let dt = Math.min(deltaTime, 0.05);
        this.collectibleTimer -= dt;
        if (this.collectibleTimer <= 0) {
            this.spawnRandomCollectible();
            this.collectibleTimer = 5.0 + Math.random() * 3.0;
        }

        // Check win and lose conditions
        if (this.player.score >= this.targetScore)
        {
            this.victory = true;
            let ui = this.gameObjects.find(obj => obj instanceof PlayerUI);
            if (ui) ui.update(deltaTime);
        } 
        else if (this.player.lives <= 0) 
        {
            this.gameOver = true;
            let ui = this.gameObjects.find(obj => obj instanceof PlayerUI);
            if (ui) ui.update(deltaTime);
        } 
        else if (this.player.throwsUsed >= this.maxThrows && !this.player.hasActiveBall())
        {
            this.gameOver = true;
            let ui = this.gameObjects.find(obj => obj instanceof PlayerUI);
            if (ui) ui.update(deltaTime);
        }
    }

    draw() {
        super.draw();

        let ctx = this.ctx;
        ctx.save();

        // Draw start menu overlay before the game begins
        if (!this.started) 
        {
            ctx.fillStyle = 'rgba(15, 23, 30, 0.78)';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

            let cx = this.canvas.width / 2;
            let cy = this.canvas.height / 2;

            ctx.textAlign = 'center';
            ctx.font = 'bold 52px sans-serif';
            ctx.fillStyle = '#f1c40f';
            ctx.fillText('BALLISTIC SIMULATOR', cx, cy - 110);

            ctx.font = 'bold 20px sans-serif';
            ctx.fillStyle = '#2ecc71';
            ctx.fillText('Catch 8 out of 10 rebounds inside the Catch Zone to Win!', cx, cy - 65);

            // Controls panel
            let boxW = 460;
            let boxH = 145;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.strokeStyle = '#3498db';
            ctx.lineWidth = 2;
            ctx.fillRect(cx - boxW / 2, cy - 35, boxW, boxH);
            ctx.strokeRect(cx - boxW / 2, cy - 35, boxW, boxH);

            ctx.font = '16px monospace';
            ctx.fillStyle = '#ffffff';
            ctx.fillText('A / D or Left / Right : Move inside Catch Zone', cx, cy - 5);
            ctx.fillText('SPACE                 : Jump', cx, cy + 22);
            ctx.fillText('W / S  &  Q / E       : Aim Angle & Throw Power', cx, cy + 49);
            ctx.fillText('F or ENTER            : Throw Ball', cx, cy + 76);

            // Start prompt button
            let btnW = 260;
            let btnH = 48;
            let btnX = cx - btnW / 2;
            let btnY = cy + 135;

            ctx.fillStyle = '#2ecc71';
            ctx.fillRect(btnX, btnY, btnW, btnH);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.strokeRect(btnX, btnY, btnW, btnH);

            ctx.font = 'bold 20px sans-serif';
            ctx.fillStyle = '#0f171e';
            ctx.fillText('CLICK OR PRESS ENTER', cx, btnY + 31);

            ctx.restore();
            return;
        }

        // Draw catch progress bar at top center
        let barW = 240;
        let barH = 14;
        let barX = (this.canvas.width - barW) / 2;
        let barY = 14;
        let progress = Math.min(1, this.player.score / this.targetScore);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = '#2ecc71';
        ctx.fillRect(barX, barY, barW * progress, barH);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(barX, barY, barW, barH);

        // Draw win or game over screen
        if (this.victory || this.gameOver)
        {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

            ctx.textAlign = 'center';
            ctx.font = 'bold 46px sans-serif';
            ctx.fillStyle = this.victory ? '#2ecc71' : '#e74c3c';
            ctx.fillText(
                this.victory ? 'YOU WIN! 8 / 10 CATCHES!' : 'GAME OVER',
                this.canvas.width / 2,
                this.canvas.height / 2 - 20
            );

            ctx.font = '22px sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(
                `Final Catches: ${this.player.score} / ${this.targetScore} — Press Enter or R to Play Again`,
                this.canvas.width / 2,
                this.canvas.height / 2 + 25
            );
        }

        ctx.restore();
    }
}

export default Level;