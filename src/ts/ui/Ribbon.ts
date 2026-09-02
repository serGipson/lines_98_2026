import { loader } from "../modules/loader";
import { localization } from "../modules/localization";
import UiContainer from "./adaptive/UiContainer";
import UiSprite from "./adaptive/UiSprite";
import UiText from "./adaptive/UiText";

export class Ribbon extends UiContainer {
    private back: UiSprite = new UiSprite();
    private text: UiText = new UiText();

    constructor() {
        super();
        this.init();
    }
    
    private async init(): Promise<void> {
        await this.load();

        this.back.anchor.set(.5);
        this.back.setTexture("ui", "ribbon");

        this.text.setAnchor(.5);
        this.text.setText(localization.get("congratulations"));

        this.addChild(this.back, this.text);

        this.resize();
    }

    public load(): Promise<any> {
        return loader.loadResourcesPackage("first");
    }

    public resize(): void {
        if(!this.back)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.back.setSize(fullWidth, fullHeight);

        this.text.setSize(this.back.width * .6, this.back.height * .55);
        this.text.position.set(0, this.back.height * -.11);
    }
};