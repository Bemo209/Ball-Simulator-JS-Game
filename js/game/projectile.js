import GameObject from "../engine/gameobject.js";
import Renderer from '../engine/renderer.js';
import Platform from './platform.js';
import Player from './player.js';
import BounceWall from './bounceWall.js';
import CatchZone from './catchZone.js';
import Collectible from './collectible.js';

// Ball thrown by the player that rebounds off the wall and can be caught
class Projectile extends GameObject {
    constructor(x, y, w, h, img, tag, vx, vy, gravity = 480) 
    {
        super(x, y);
        this.width = w;
        this.height = h;
        this.addComponent(new Renderer('#ff6b35', w, h, img));
        this.tag = tag;
        this.vx = vx;
        this.vy = vy;
        this.gravity = gravity;
        this.age = 0;
        this.lifeTime = 10.0;
        this.hasBounced = false;
        this.inCatchZone = false;
        this.groundRestitution = 0.78;
        this.groundBounces = 0;
        this.maxGroundBounces = 5;
    }

    update(deltaTime) {
        // Apply gravity and update position
        this.age += deltaTime;
        this.vy += this.gravity * deltaTime;
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;

        let catchZone = this.game.gameObjects.find(obj => obj instanceof CatchZone);
        let player = this.game.gameObjects.find(obj => obj instanceof Player);

        // Remove ball and lose a life if it goes off-screen or expires
        if (this.age >= this.lifeTime || this.x < -40 || this.x > this.game.canvas.width + 80 || this.y > 2000) 
        {
            if (player) this.penalizeMiss(player);
            this.syncCatchZoneHighlight(catchZone);
            this.game.removeGameObject(this);
            return;
        }

        // Check if the ball hits any floating power-up stars
        let collectibles = this.game.gameObjects.filter(obj => obj instanceof Collectible);
        for (let coll of collectibles)
        {
            if (this.overlaps(this.x, this.y, this.width, this.height, coll.x, coll.y, 30, 30)) 
            {
                if (player) player.applyPowerUp(coll.buffType);
                this.game.removeGameObject(coll);
            }
        }

        // Check collision with the moving bounce wall
        let walls = this.game.gameObjects.filter(obj => obj instanceof BounceWall);
        for (let wall of walls) {
            if (this.overlaps(this.x, this.y, this.width, this.height, wall.x, wall.y, wall.width, wall.height)) 
            {
                let overlapLeft = (this.x + this.width) - wall.x;
                let overlapRight = (wall.x + wall.width) - this.x;
                let overlapTop = (this.y + this.height) - wall.y;
                let overlapBottom = (wall.y + wall.height) - this.y;
                let minOverlapX = Math.min(overlapLeft, overlapRight);
                let minOverlapY = Math.min(overlapTop, overlapBottom);

                if (minOverlapX < minOverlapY) 
                {
                    this.x = overlapLeft < overlapRight ? wall.x - this.width - 1 : wall.x + wall.width + 1;

                    if (catchZone) 
                    {
                        // Aim rebound back into the catch zone (cleaner arc on a yellow sweet-spot hit)
                        let cleanHit = wall.isSweetSpotHit(this.y, this.height);
                        let pad = 25;
                        let targetX = catchZone.x + pad + Math.random() * Math.max(20, catchZone.width - pad * 2);
                        let targetY = cleanHit
                            ? (catchZone.y + catchZone.height * 0.65)
                            : (catchZone.y + catchZone.height * (0.25 + Math.random() * 0.55));

                        let flightTime = cleanHit ? 1.05 : (0.9 + Math.random() * 0.35);
                        this.vx = (targetX - this.x) / flightTime;
                        this.vy = (targetY - this.y - 0.5 * this.gravity * flightTime * flightTime) / flightTime;

                        // Spawn a second ball if the Split Ball power-up is active
                        if (!this.hasBounced && player && player.buffs.splitBall)
                        {
                            player.buffs.splitBall = false;

                            let targetX2 = catchZone.x + pad + Math.random() * Math.max(20, catchZone.width - pad * 2);
                            let targetY2 = catchZone.y + catchZone.height * (0.3 + Math.random() * 0.45);
                            let flightTime2 = flightTime + 0.45;
                            let vx2 = (targetX2 - this.x) / flightTime2;
                            let vy2 = (targetY2 - this.y - 0.5 * this.gravity * flightTime2 * flightTime2) / flightTime2;

                            let twinBall = new Projectile(
                                this.x,
                                this.y - 10,
                                this.width,
                                this.height,
                                null,
                                "PlayerProjectile",
                                vx2,
                                vy2,
                                this.gravity
                            );
                            twinBall.hasBounced = true;
                            this.game.addGameObject(twinBall);
                        }
                    } 
                    else 
                    {
                        this.vx = -this.vx * wall.restitution;
                    }
                } 
                else 
                {
                    this.y = overlapTop < overlapBottom ? wall.y - this.height - 1 : wall.y + wall.height + 1;
                    this.vy = -this.vy * wall.restitution;
                }

                this.hasBounced = true;
                return;
            }
        }

        // Check if the returning ball enters the catch zone and touches the player
        if (catchZone && this.hasBounced) 
        {
            this.inCatchZone = catchZone.containsRect(this.x, this.y, this.width, this.height);
            this.syncCatchZoneHighlight(catchZone);

            if (this.inCatchZone && player) 
            {
                let pw = player.animator.width;
                let ph = player.animator.height;
                if (this.overlaps(this.x, this.y, this.width, this.height, player.x, player.y, pw, ph)) 
                {
                    let pointsEarned = player.buffs.double > 0 ? 2 : 1;
                    player.score += pointsEarned;
                    this.inCatchZone = false;
                    this.syncCatchZoneHighlight(catchZone);

                    this.game.onCatchScored(player.score);
                    this.game.removeGameObject(this);
                    return;
                }
            }
        }

        // Bounce off the ground and remove ball after max bounces
        if (this.age > 0.1 || this.vy > 0) 
        {
            let platforms = this.game.gameObjects.filter(obj => obj instanceof Platform);
            for (let platform of platforms)
            {
                let pr = platform.components.find(c => c.width !== undefined && c.height !== undefined);
                let pw = pr ? pr.width : 100;
                let ph = pr ? pr.height : 20;
                if (this.overlaps(this.x, this.y, this.width, this.height, platform.x, platform.y, pw, ph)) 
                {
                    if (this.vy > 0)
                    {
                        this.y = platform.y - this.height - 1;
                        this.vy = -Math.abs(this.vy) * this.groundRestitution;
                        this.vx *= 0.96;
                        this.groundBounces++;

                        if (Math.abs(this.vy) < 45 || this.groundBounces > this.maxGroundBounces)
                        {
                            if (player) this.penalizeMiss(player);
                            this.inCatchZone = false;
                            this.syncCatchZoneHighlight(catchZone);
                            this.game.removeGameObject(this);
                        }
                    } 
                    else 
                    {
                        this.y = platform.y + ph + 1;
                        this.vy = Math.abs(this.vy) * this.groundRestitution;
                    }
                    return;
                }
            }
        }
    }

    // Updates the catch zone highlight when any ball is inside it
    syncCatchZoneHighlight(catchZone) 
    {
        if (!catchZone) return;
        let otherInZone = this.game.gameObjects.some
        (
            obj => obj instanceof Projectile && obj !== this && obj.inCatchZone
        );
        catchZone.hasActiveBall = this.inCatchZone || otherInZone;
    }

    // Subtracts one life when a ball is missed
    penalizeMiss(player) 
    {
        if (player.lives > 0) 
        {
            player.lives -= 1;
            player.healthBar.currentValue = player.lives;
        }
    }

    // Simple rectangle overlap check
    overlaps(ax, ay, aw, ah, bx, by, bw, bh) 
    {
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    draw(ctx) {
        ctx.save();

        // Outer circle changes color after bouncing and when entering the catch zone
        ctx.fillStyle = this.inCatchZone ? '#2ecc71' : (this.hasBounced ? '#00d2d3' : '#ff4757');
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
        ctx.fill();

        // White inner highlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

export default Projectile;