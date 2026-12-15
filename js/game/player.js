import GameObject from '../engine/gameobject.js';
import Animation from '../engine/Animation.js';
import Animator from '../engine/Animator.js';
import Physics from '../engine/physics.js';
import Input from "../engine/input.js";
import { AudioFiles } from '../engine/resources.js';
import Platform from './platform.js';
import Projectile from './projectile.js';
import CatchZone from './catchZone.js';

// Player character that moves inside the catch zone, aims, and throws balls
class Player extends GameObject {
    constructor(x, y, w, h, healthBar) {
        super(x, y);
        this.addComponent(new Physics({ x: 0, y: 0 }, { x: 0, y: 0 }));
        this.addComponent(new Input());

        // Set up idle and running sprite animations
        this.animator = new Animator('red', w, h);
        this.addComponent(this.animator);

        let run = new Animation('red', w, h, this.getImages("./resources/images/player/Run", "Run", 11), 10);
        let idle = new Animation('red', w, h, this.getImages("./resources/images/player/Idle", "Idle", 16), 10);
        this.animator.addAnimation("run", run);
        this.animator.addAnimation("idle", idle);
        this.animator.setAnimation("idle");

        this.tag = "player";
        this.direction = -1;
        this.score = 0;
        this.throwsUsed = 0;

        // Movement and jump values
        this.baseSpeed = 230;
        this.speed = this.baseSpeed;
        this.baseJumpForce = 350;
        this.jumpForce = this.baseJumpForce;

        this.isOnPlatform = false;
        this.isJumping = false;
        this.jumpTime = 0.6;
        this.jumpTimer = 0;

        // Lives and health bar reference
        this.lives = 3;
        this.maxLives = 4;
        this.canTogglePause = true;
        this.healthBar = healthBar;
        this.healthBar.maxValue = this.lives;
        this.healthBar.currentValue = this.lives;

        // Throw angle, speed, and gravity used for projectile physics
        this.launchAngleDeg = 38;
        this.launchPower = 650;
        this.projectileGravity = 480;

        // Active power-up timers
        this.buffs = {
            wideZone: 0,
            speed: 0,
            double: 0,
            splitBall: false
        };
        this.baseCatchZoneWidth = null;
    }

    // Activates a power-up collected from a star
    applyPowerUp(type) {
        let catchZone = this.game.gameObjects.find(obj => obj instanceof CatchZone);

        if (catchZone && this.baseCatchZoneWidth === null) 
        {
            this.baseCatchZoneWidth = catchZone.width;
        }

        if (type.id === 'wideZone') 
        {
            this.buffs.wideZone = 10.0;
            if (catchZone) {
                catchZone.width = this.baseCatchZoneWidth + 150;
                catchZone.isWidened = true;
            }
        } 
        else if (type.id === 'speed') 
        {
            this.buffs.speed = 10.0;
            this.speed = this.baseSpeed * 1.45;
            this.jumpForce = this.baseJumpForce * 1.2;
        } 
        else if (type.id === 'double') 
        {
            this.buffs.double = 10.0;
        } 
        else if (type.id === 'life') 
        {
            this.lives = Math.min(this.maxLives, this.lives + 1);
            this.healthBar.maxValue = Math.max(this.healthBar.maxValue, this.lives);
            this.healthBar.currentValue = this.lives;
        } 
        else if (type.id === 'split') 
        {
            this.buffs.splitBall = true;
        }
    }

    // Counts down active power-up timers and resets stats when they expire
    updateBuffs(deltaTime) {
        let dt = Math.min(deltaTime, 0.05);
        let catchZone = this.game.gameObjects.find(obj => obj instanceof CatchZone);

        if (this.buffs.wideZone > 0)
        {
            this.buffs.wideZone -= dt;
            if (this.buffs.wideZone <= 0) 
            {
                this.buffs.wideZone = 0;
                if (catchZone && this.baseCatchZoneWidth !== null)
                {
                    catchZone.width = this.baseCatchZoneWidth;
                    catchZone.isWidened = false;
                }
            }
        }

        if (this.buffs.speed > 0) 
        {
            this.buffs.speed -= dt;
            if (this.buffs.speed <= 0) 
            {
                this.buffs.speed = 0;
                this.speed = this.baseSpeed;
                this.jumpForce = this.baseJumpForce;
            }
        }

        if (this.buffs.double > 0) 
        {
            this.buffs.double -= dt;
            if (this.buffs.double < 0) this.buffs.double = 0;
        }
    }

    // Returns true if there is currently a ball in play
    hasActiveBall() {
        return this.game.gameObjects.some(obj => obj instanceof Projectile);
    }

    update(deltaTime) {
        this.updateBuffs(deltaTime);

        let physics = this.getComponent(Physics);
        let input = this.getComponent(Input);

        // Left and right movement
        if (input.isKeyDown("ArrowRight") || input.isKeyDown("KeyD"))
        {
            physics.velocity.x = this.speed;
            this.direction = -1;
            this.animator.setAnimation("run");
            AudioFiles.walk.play();
        } 
        else if (input.isKeyDown("ArrowLeft") || input.isKeyDown("KeyA")) 
        {
            physics.velocity.x = -this.speed;
            this.direction = 1;
            this.animator.setAnimation("run");
            AudioFiles.walk.play();
        } 
        else 
        {
            physics.velocity.x = 0;
            this.animator.setAnimation("idle");
            AudioFiles.walk.pause();
        }

        // Adjust throw angle (W/S or Up/Down) and power (Q/E)
        if (input.isKeyDown("ArrowUp") || input.isKeyDown("KeyW"))
        {
            this.launchAngleDeg = Math.min(78, this.launchAngleDeg + 55 * deltaTime);
        }
        if (input.isKeyDown("ArrowDown") || input.isKeyDown("KeyS")) 
        {
            this.launchAngleDeg = Math.max(8, this.launchAngleDeg - 55 * deltaTime);
        }
        if (input.isKeyDown("KeyQ"))
        {
            this.launchPower = Math.max(300, this.launchPower - 250 * deltaTime);
        }
        if (input.isKeyDown("KeyE")) 
        {
            this.launchPower = Math.min(980, this.launchPower + 250 * deltaTime);
        }

        // Throw a new ball when F or Enter is pressed and no ball is active
        if ((input.isKeyDown("KeyF") || input.isKeyDown("Enter")) && !this.hasActiveBall() && this.throwsUsed < this.game.maxThrows) 
        {
            let launch = this.getLaunchVector();
            let projectile = new Projectile(
                launch.muzzleX,
                launch.muzzleY,
                26,
                26,
                null,
                "PlayerProjectile",
                launch.vx,
                launch.vy,
                this.projectileGravity
            );
            this.game.addGameObject(projectile);
            this.throwsUsed += 1;
            input.keys["KeyF"] = false;
            input.keys["Enter"] = false;
        }

        // Pause button(Toggle pause with P)
        if (input.isKeyDown("KeyP") && this.canTogglePause) 
        {
            this.game.setPause();
            this.canTogglePause = false;
            setTimeout(() => { this.canTogglePause = true; }, 300);
        }

        // Jump with Space
        if (input.isKeyDown("Space") && this.isOnPlatform)
        {
            this.startJump();
        }
        if (this.isJumping) 
        {
            this.updateJump(deltaTime);
        }

        // Keep player standing on top of the ground platform
        let platforms = this.game.gameObjects.filter(obj => obj instanceof Platform);
        for (let platform of platforms)
        {
            if (physics.isColliding(platform.getComponent(Physics)))
            {
                if (!this.isJumping && physics.velocity.y >= 0) 
                {
                    physics.acceleration.y = 0;
                    physics.velocity.y = 0;
                    this.y = platform.y - this.animator.height;
                    this.isOnPlatform = true;
                }
            }
        }

        super.update(deltaTime);

        // Keep player inside the catch zone boundaries
        let catchZone = this.game.gameObjects.find(obj => obj instanceof CatchZone);
        if (catchZone) {
            let minX = catchZone.x;
            let maxX = catchZone.x + catchZone.width - this.animator.width;
            let minY = catchZone.y;
            let maxY = catchZone.y + catchZone.height - this.animator.height;

            if (this.x < minX) 
            {
                this.x = minX;
                physics.velocity.x = 0;
            }
            if (this.x > maxX) 
            {
                this.x = maxX;
                physics.velocity.x = 0;
            }
            if (this.y < minY) 
            {
                this.y = minY;
                physics.velocity.y = 0;
                this.isJumping = false;
            }
            if (this.y > maxY) 
            {
                this.y = maxY;
                physics.velocity.y = 0;
                this.isOnPlatform = true;
            }
        }
    }

    // Converts angle and power into starting X and Y velocities
    getLaunchVector() {
        let facingSign = this.direction * -1;
        let rad = (this.launchAngleDeg * Math.PI) / 180;
        let vx = Math.cos(rad) * this.launchPower * facingSign;
        let vy = -Math.sin(rad) * this.launchPower;
        let muzzleX = this.x + this.animator.width / 2;
        let muzzleY = this.y + this.animator.height * 0.28;
        return { vx, vy, muzzleX, muzzleY };
    }

    draw(ctx) {
        super.draw(ctx);

        // Draw dotted trajectory preview dots when ready to throw
        if (!this.hasActiveBall()) 
        {
            let launch = this.getLaunchVector();
            ctx.save();
            for (let i = 1; i <= 6; i++) {
                let t = i * 0.07;
                let px = launch.muzzleX + launch.vx * t;
                let py = launch.muzzleY + launch.vy * t + 0.5 * this.projectileGravity * t * t;
                ctx.fillStyle = `rgba(255, 255, 255, ${1 - i / 7})`;
                ctx.beginPath();
                ctx.arc(px, py, 3, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // Show current angle, power, and active power-up timers
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(
            `${Math.round(this.launchAngleDeg)}° | ${Math.round(this.launchPower)} m/s`,
            this.x - 10,
            this.y - 10
        );

        let badgeY = 48;
        if (this.buffs.splitBall)
        {
            ctx.fillStyle = '#00d2d3';
            ctx.fillText(`SPLIT BALL READY! (2X REBOUND)`, 24, badgeY);
            badgeY += 18;
        }
        if (this.buffs.wideZone > 0) 
        {
            ctx.fillStyle = '#9b59b6';
            ctx.fillText(`WIDE ZONE: ${this.buffs.wideZone.toFixed(1)}s`, 24, badgeY);
            badgeY += 18;
        }
        if (this.buffs.speed > 0) 
        {
            ctx.fillStyle = '#e67e22';
            ctx.fillText(`AGILITY: ${this.buffs.speed.toFixed(1)}s`, 24, badgeY);
            badgeY += 18;
        }
        if (this.buffs.double > 0) 
        {
            ctx.fillStyle = '#f1c40f';
            ctx.fillText(`2X CATCH SCORE: ${this.buffs.double.toFixed(1)}s`, 24, badgeY);
        }
        ctx.restore();
    }

    startJump() {
        if (this.isOnPlatform) 
        {
            this.isJumping = true;
            this.jumpTimer = this.jumpTime;
            this.getComponent(Physics).velocity.y = -this.jumpForce;
            this.isOnPlatform = false;
        }
    }

    updateJump(deltaTime) {
        this.jumpTimer -= deltaTime;
        if (this.jumpTimer <= 0 || this.getComponent(Physics).velocity.y > 0) 
        {
            this.isJumping = false;
        }
    }

    // Loads numbered sprite frames into an array for animations
    getImages(path, baseName, numImages) {
        let images = [];
        for (let i = 1; i <= numImages; i++) 
        {
            let img = new Image();
            img.src = path + "/" + baseName + " (" + i + ").png";
            images.push(img);
        }
        return images;
    }
}

export default Player;