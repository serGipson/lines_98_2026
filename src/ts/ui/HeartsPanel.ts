import { SECOND } from "../constants";
import { setPromisesTimer } from "../helpingFunctiouns";
import { lifesLogic } from "../modules/lifesLogic";
import { Timer } from "../modules/Timer";
import { CounterPanel } from "./CounterPanel";
import { UiTimer } from "./UiTimer";

export class HeartsPanel extends CounterPanel {
    private timerText: UiTimer = new UiTimer();
    private timer: Timer = new Timer();

    constructor() {
        super();
        this.timerText.setSize(120, 45);
        this.timerText.position.set(209, 0);
        this.timerText.setAnchor(1, .5);
        this.wrap.addChild(this.timerText);
    }

    public update(): void {
        const lifesCount: number = lifesLogic.getLifesCount();

        if(lifesCount > 0) {
            this.set(lifesCount);
            this.text.visible = true;
            this.timerText.visible = false;
            this.stopTimer();
        } else {
            this.text.visible = false;
            this.timerText.visible = true;
        }

        const timeToRestoreLife: number = lifesLogic.getTimeToRestoreLife();
        if(timeToRestoreLife <= 0)return;

        this.startTimer(lifesCount < 1);
    }

    private startTimer(updateVisual: boolean = false): void {
        this.timer.start(lifesLogic.getTimeToRestoreLife(), updateVisual ? (time: number) => {
            this.timerText.set(time);
        } : null)
        .then(() => setPromisesTimer(SECOND * .01))
        .then(() => {
            this.update();
        })
        .catch(() => {
            
        });
    }

    private stopTimer(): void {
        this.timer.stop();
    }
};