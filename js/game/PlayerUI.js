import UI from "../engine/ui.js";
import GraphicalUI from "../engine/graphicalUI.js";
import GameObject from "../engine/gameobject.js";
import Player from "./player.js";

// Displays catches, remaining balls, and lives at the top of the screen
class PlayerUI extends GameObject {
    constructor(x, y, targetScore = 8, maxThrows = 10) 
    {
        super(x, y);
        this.targetScore = targetScore;
        this.maxThrows = maxThrows;
        this.ui = new UI(`Catches: 0 / ${this.targetScore}  |  Balls Left: ${this.maxThrows}  |  Lives: 3`, 10, 10);
        this.addComponent(this.ui);
    }

    // Attaches graphical UI elements like the health bar
    addGameObject(gameObject, x, y) 
    {
        let playerHealth = new GraphicalUI(x, y);
        this.addComponent(playerHealth);
        playerHealth.addGameObject(gameObject);
    }

    update(deltaTime) 
    {
        let player = this.game.gameObjects.find(obj => obj instanceof Player);
        if (player) 
        {
            let ballsLeft = Math.max(0, this.maxThrows - player.throwsUsed);
            this.ui.setText(`Catches: ${player.score} / ${this.targetScore}  |  Balls Left: ${ballsLeft}  |  Lives: ${player.lives}`);
        }
    }
}

export default PlayerUI;