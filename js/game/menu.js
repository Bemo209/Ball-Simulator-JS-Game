import Game from '../engine/game.js';
import Level from './level.js';

class Menu extends Game {
    constructor(canvasId) {
        super(canvasId);
        this.canvasId = canvasId;
        this.active = true;

        this.onKeyDown = (e) => {
            if (this.active && (e.code === 'Enter' || e.code === 'Space')) {
                e.preventDefault();
                this.startGame();
            }
        };

        this.onClick = () => {
            if (this.active) {
                this.startGame();
            }
        };

        window.addEventListener('keydown', this.onKeyDown);
        this.canvas.addEventListener('click', this.onClick);
    }

    startGame() {
        this.active = false;
        window.removeEventListener('keydown', this.onKeyDown);
        this.canvas.removeEventListener('click', this.onClick);

        const level = new Level(this.canvasId);
        level.started = true; // Skip level overlay since Menu already handled start
        level.start();
    }

    draw() {
        const ctx = this.ctx;
        ctx.save();
        ctx.fillStyle = '#1e272e';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const cx = this.canvas.width / 2;
        const cy = this.canvas.height / 2;

        ctx.textAlign = 'center';
        ctx.font = 'bold 52px sans-serif';
        ctx.fillStyle = '#f1c40f';
        ctx.fillText('BALLISTIC SIMULATOR', cx, cy - 110);

        ctx.font = 'bold 20px sans-serif';
        ctx.fillStyle = '#2ecc71';
        ctx.fillText('Catch 8 out of 10 rebounds inside the Catch Zone to Win!', cx, cy - 65);

        const boxW = 460;
        const boxH = 145;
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

        const btnW = 260;
        const btnH = 48;
        const btnX = cx - btnW / 2;
        const btnY = cy + 135;

        ctx.fillStyle = '#2ecc71';
        ctx.fillRect(btnX, btnY, btnW, btnH);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(btnX, btnY, btnW, btnH);

        ctx.font = 'bold 20px sans-serif';
        ctx.fillStyle = '#0f171e';
        ctx.fillText('CLICK OR PRESS ENTER', cx, btnY + 31);

        ctx.restore();
    }
}

export default Menu;