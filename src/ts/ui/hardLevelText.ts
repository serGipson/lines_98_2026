import { Graphics } from "pixi.js-legacy";
import UiContainer from "./adaptive/UiContainer";
import UiText from "./adaptive/UiText";

export class HardLevelText extends UiContainer {
    private text: UiText = new UiText();
    private background: Graphics = new Graphics();

    constructor() {
        super();
        this.addChild(this.text, this.background);
    }

    public show(): Promise<any> {
        //
    }

    public resize(): void {
        //
    }

    private redrawBack(): void {
        //
    }

    private resizeText(): void {
        //
    }
};