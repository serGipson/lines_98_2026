import adapter from "../../adapter";
import { PAUSE_EVENT, RESUME_EVENT } from "../../adapterConstants";
import { crjs } from "../animation";
import UiContainer from "./ui/adaptive/UiContainer";
import UiGraphics from "./ui/adaptive/UiGraphics";
import UiText from "./ui/adaptive/UiText";
import { localization } from "../logic/localization";
import { muteAllSounds, unmuteAllSounds } from "./audio/sound";
import { stage } from "./stage";

export class PauseCore {
    public async init(): Promise<any> {
        await adapter.init();
        adapter.on(PAUSE_EVENT, this.pause.bind(this));
        adapter.on(RESUME_EVENT, this.resume.bind(this));
    }

    public pause(): void {
        pauseScreen.show();
        setTimeout(() => {
            stage.pause();
            crjs.Ticker.paused = true;
        }, 40);
        muteAllSounds();
    }

    public resume(): void {
        pauseScreen.hide();
        setTimeout(() => {
            stage.resume();
            crjs.Ticker.paused = false;
        }, 40);
        unmuteAllSounds();
    }
};

export class PauseScreen extends UiContainer {
    private background: UiGraphics = new UiGraphics(0, .85);
    private text: UiText = new UiText();

    constructor() {
        super();
        this.init();
    }

    private init(): void {
        this.eventMode = "dynamic";
        this.text.setAnchor(.5);
        this.text.setStyle({ fill: 0xdddddd });
        this.addChild(this.background, this.text);
        this.hide();
    }

    public show(): void {
        this.text.setText(localization.get("pause"));
        this.visible = true;
    }

    public hide(): void {
        this.visible = false;
    }

    public resize(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.background.setSize(fullWidth, fullHeight);
        this.text.setSize(fullWidth * .7, fullHeight * .15);
        this.text.position.set(fullWidth * .5, fullHeight * .5);
    }
};

export const pauseCore = new PauseCore();
export const pauseScreen = new PauseScreen();