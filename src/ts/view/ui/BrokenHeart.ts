import { loader } from "../../logic/loader";
import UiContainer from "../adaptive/UiContainer";
import UiSprite from "../adaptive/UiSprite";
import UiText from "../adaptive/UiText";

export class BrokenHeart extends UiContainer {
    private image: UiSprite = new UiSprite();
    private text: UiText = new UiText();

    constructor() {
        super();

        this.init();
    }

    private async init(): Promise<any> {
        await this.load();

        this.image.anchor.set(.5);
        this.image.setTexture("ui", "broken_heart");

        this.text.setAnchor(.5);
        this.text.setText("-1");
        this.text.setStyle({
            fill: [0xFFE9D1, 0xF9432E, 0xF9432E],
            stroke: 0x9D1507,
            strokeThickness: 8
        });
        this.text.setMaxFontSize(100);

        this.addChild(this.image, this.text);
    }

    private load(): Promise<any> {
        return loader.loadResourcesPackage("first");
    }

    public resize(): void {
        if(!this.image) return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.image.setSize(fullWidth, fullHeight);
        this.text.setSize(fullHeight * .25);
        this.text.position.set(0, fullHeight * .32);
    }
};