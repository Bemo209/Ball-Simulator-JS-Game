import GameObject from "../engine/gameobject.js";
import Renderer from "../engine/renderer.js";
import Physics from "../engine/physics.js";
import { Images } from "../engine/resources.js";

// List of random power-ups a star can give when hit by the ball
const BUFF_TYPES = [
    { id: 'wideZone', label: 'WIDE ZONE',  color: '#9b59b6' },
    { id: 'speed',    label: 'AGILITY',    color: '#e67e22' },
    { id: 'double',   label: '2X SCORE',   color: '#f1c40f' },
    { id: 'life',     label: '+1 LIFE',    color: '#2ecc71' },
    { id: 'split',    label: 'SPLIT BALL', color: '#00d2d3' }
];

// Floating star pickup that grants a random power-up when hit
class Collectible extends GameObject {
    constructor(x, y) {
        super(x, y);
        this.addComponent(new Renderer("yellow", 30, 30, Images.collectible));
        this.addComponent(new Physics({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }));

        this.tag = "star";
        this.width = 30;
        this.height = 30;

        // Bobbing up and down settings
        this.floatTime = 1.0;
        this.timeFloating = this.floatTime;
        this.vDirection = 1;

        // Horizontal spin/pulse effect settings
        this.maxWidth = 30;
        this.hDirection = 1;

        // Pick a random power-up type and set despawn timer
        this.buffType = BUFF_TYPES[Math.floor(Math.random() * BUFF_TYPES.length)];
        this.lifeTime = 12.0;
    }

    update(deltaTime) {
        let physics = this.getComponent(Physics);
        let renderer = this.getComponent(Renderer);

        // Move up and down smoothly
        physics.velocity.y = this.vDirection === 1 ? -50 : 50;

        this.timeFloating -= deltaTime;
        if (this.timeFloating < 0)
        {
            this.timeFloating = this.floatTime;
            this.vDirection *= -1;
            physics.velocity.y = 0;
        }

        // Stretch width back and forth to look like a spinning coin/star
        renderer.width += this.hDirection;
        this.x += (this.hDirection / 2) * -1;
        if (renderer.width > 30 || renderer.width < 1) 
        {
            this.hDirection *= -1;
        }

        // Remove the star if it is not collected in time
        this.lifeTime -= Math.min(deltaTime, 0.05);
        if (this.lifeTime <= 0) 
        {
            this.game.removeGameObject(this);
            return;
        }

        super.update(deltaTime);
    }

    draw(ctx) {
        super.draw(ctx);

        // Draw the power-up name underneath the star
        ctx.save();
        ctx.fillStyle = this.buffType.color;
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(this.buffType.label, this.x + 15, this.y + 42);
        ctx.restore();
    }
}

export default Collectible;