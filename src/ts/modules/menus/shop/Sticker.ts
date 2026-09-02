import UiContainer from "../../../ui/adaptive/UiContainer";
import UiSprite from "../../../ui/adaptive/UiSprite";
import UiText from "../../../ui/adaptive/UiText";
import { loader } from "../../loader";

export class Sticker extends UiContainer {
    private back: UiSprite = new UiSprite();
    private text: UiText = new UiText();

    constructor() {
        super();
        this.addChild(this.back, this.text);
        this.back.anchor.set(.5);
        this.text.setAnchor(.5);
        this.setSize(90);

        this.back.texture = loader.getTexture("shop", "red_sticker");
        this.back.resize();
    }

    public setText(text: string = ""): void {
        this.text.setText(text);
    }
    
    public resize(): void {
        if(!this.back)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight();

        this.back.setSize(fullWidth, fullHeight);
        this.text.setSize(fullWidth * .75, fullHeight * .75);
    }
}