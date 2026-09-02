import { MINUTE, SECOND } from "../../constants";
import OclockTimer from "../timers/OclockTimer";
import { IconButton } from "./IconButton";

export class IconButtonWithTimer extends IconButton {
    private timer: OclockTimer = new OclockTimer(this.game);
    private interval: number = 0;

    constructor(game: Game, interval: number = MINUTE) {
        super(game);
        this.timer.setUnits([MINUTE, SECOND]);
        this.setInterval(interval);
        this.addChild(this.timer);
        this.timer.visible = false;

        this.setInteractive(false);
    }

    public setInterval(value: number): void {
        this.interval = value;
    }

    public resize(): void {
        super.resize();
        this.resizeTimer();
    }

    private resizeTimer(): void {
        if(!this.timer)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();

        this.timer.setSize(fullWidth, fullHeight * .2);
        this.timer.position.set(-fullWidth * .5, fullHeight * .55);
    }

    public click() {
        //
    }
}