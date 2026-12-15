import GameObject from '../engine/gameobject.js';
import Physics from '../engine/physics.js';
import Renderer from '../engine/renderer.js';

// Moving target wall on the right that rebounds the ball back to the player
class BounceWall extends GameObject {
    constructor(x, y, w, h, color = '#2c3e50', restitution = 0.92, minY = 80, maxY = 500) 
    {
        super(x, y);
        this.width = w;
        this.height = h;
        this.color = color;
        this.restitution = restitution;

        this.maxY = maxY;
        this.minY = Math.min(minY, maxY - h - 220);
        this.moveSpeed = 240;
        this.moveDir = -1;

        // Yellow sweet-spot band in the middle of the wall
        this.sweetSpotCenterY = y + h / 2;
        this.targetHeight = Math.max(55, Math.round(h * 0.34));
        this.targetOffsetY = (h - this.targetHeight) / 2;

        this.addComponent(new Renderer(color, w, h));
        this.addComponent(new Physics({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }));
        this.tag = 'bounceWall';
    }

    update(deltaTime) {
        let dt = Math.min(deltaTime, 0.05);

        // Move the sweet-spot up and down between the top and bottom limits
        this.sweetSpotCenterY += this.moveSpeed * this.moveDir * dt;

        let topLimit = this.minY + this.targetHeight / 2;
        let bottomLimit = this.maxY - this.targetHeight / 2;

        if (this.sweetSpotCenterY <= topLimit) 
        {
            this.sweetSpotCenterY = topLimit;
            this.moveDir = 1;
        } 
        else if (this.sweetSpotCenterY >= bottomLimit) 
        {
            this.sweetSpotCenterY = bottomLimit;
            this.moveDir = -1;
        }

        // Keep the wall stretched down to the floor as the target moves
        this.y = Math.max(this.minY, this.sweetSpotCenterY - this.targetHeight * 1.3);
        this.height = this.maxY - this.y;
        this.targetOffsetY = (this.sweetSpotCenterY - this.targetHeight / 2) - this.y;
    }

    // Returns true if the ball hits inside the yellow sweet-spot section
    isSweetSpotHit(ballY, ballH) {
        let ballCenterY = ballY + ballH / 2;
        let spotTop = this.y + this.targetOffsetY;
        let spotBottom = spotTop + this.targetHeight;
        return ballCenterY >= spotTop && ballCenterY <= spotBottom;
    }

    draw(ctx) {
        ctx.save();

        // Main wall body
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);

        // Yellow sweet-spot zone
        let spotY = this.y + this.targetOffsetY;
        ctx.fillStyle = '#f1c40f';
        ctx.fillRect(this.x, spotY, this.width, this.targetHeight);

        // Dark outline
        ctx.strokeStyle = '#1e272e';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x, this.y, this.width, this.height);

        ctx.restore();
    }
}

export default BounceWall;