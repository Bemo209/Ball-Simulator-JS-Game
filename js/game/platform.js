import GameObject from '../engine/gameobject.js';
import Physics from '../engine/physics.js';
import HorizontalTileRenderer from '../engine/horizontalTileRenderer.js';

// Ground and solid platforms the player and ball bounce off
class Platform extends GameObject {
    constructor(x, y, w, h, img, color = "brown")
    {
        super(x, y);

        // Tile the ground texture horizontally across the platform width
        this.addComponent(new HorizontalTileRenderer(color, w, h, img));
        // Zero velocity and gravity so the platform stays still
        this.addComponent(new Physics({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }));

        this.tag = "platform";
    }
}

export default Platform;