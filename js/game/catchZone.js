import GameObject from '../engine/gameobject.js';

// Area on the left where the player moves and catches returning balls
class CatchZone extends GameObject {
    constructor(x, y, w, h) 
    {
        super(x, y);
        this.width = w;
        this.height = h;
        this.tag = 'catchZone';
        this.hasActiveBall = false;
        this.isWidened = false;
    }

    // Checks if the ball is overlapping the catch zone box
    containsRect(rx, ry, rw, rh) 
    {
        return (
            rx + rw > this.x &&
            rx < this.x + this.width &&
            ry + rh > this.y &&
            ry < this.y + this.height
        );
    }

    draw(ctx) {
        ctx.save();

        // Change border/fill color when a ball is inside or the wide buff is active
        if (this.hasActiveBall) 
        {
            ctx.fillStyle = 'rgba(46, 204, 113, 0.25)';
            ctx.strokeStyle = '#2ecc71';
        } 
        else if (this.isWidened) 
        {
            ctx.fillStyle = 'rgba(155, 89, 182, 0.22)';
            ctx.strokeStyle = '#9b59b6';
        } 
        else 
        {
            ctx.fillStyle = 'rgba(52, 152, 219, 0.15)';
            ctx.strokeStyle = '#3498db';
        }

        ctx.fillRect(this.x, this.y, this.width, this.height);

        // Dashed outline around the zone
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(this.x, this.y, this.width, this.height);

        // Zone label at the top left
        ctx.setLineDash([]);
        ctx.fillStyle = this.hasActiveBall ? '#2ecc71' : (this.isWidened ? '#d2b4de' : '#ffffff');
        ctx.font = 'bold 13px monospace';
        ctx.fillText(this.isWidened ? 'CATCH ZONE (WIDE!)' : 'CATCH ZONE', this.x + 12, this.y + 20);

        ctx.restore();
    }
}

export default CatchZone;