import { Container, Texture } from "pixi.js-legacy";
import { loader } from "../modules/loader";
import UiContainer from "./adaptive/UiContainer";
import UiSprite, { NONE_FIT_TYPE } from "./adaptive/UiSprite";
import UiText from "./adaptive/UiText";

export class PileOfCoins extends UiContainer {
    private pile: Container = new Container();

    private image: UiSprite = new UiSprite();
    private light: UiSprite = new UiSprite();
    private sparks: UiSprite = new UiSprite();

    private text: UiText = new UiText();

    constructor() {
        super();
        this.init();
    }

    private async init(): Promise<void> {
        await this.load();

        this.image.setFitType(NONE_FIT_TYPE);
        this.image.setTexture("shop", "coins_free");
        this.image.anchor.set(.5);

        this.light.setFitType(NONE_FIT_TYPE);
        this.light.setTexture("ui", "light");
        this.light.anchor.set(.5);

        this.sparks.setFitType(NONE_FIT_TYPE);
        this.sparks.setTexture("ui", "sparks");
        this.sparks.anchor.set(.5);

        this.text.setAnchor(.5);
        this.text.setMaxFontSize(80);
        this.text.setStyle({
            fill: [0xFEEEA1, 0xFCCB16],
            stroke: 0x6E4D17,
            strokeThickness: 5
        });

        this.pile.addChild(this.light, this.image, this.sparks);

        this.addChild(this.pile, this.text);
    }

    public load(): Promise<any> {
        return loader.loadResourcesPackage(["ui", "shop"]);
    }

    public set(value: number): void {
        this.text.setText(String(value));
    }
    

    public resize(): void {
        if(!this.image)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            diameter: number = Math.min(fullWidth, fullHeight);
        this.text.setSize(diameter, diameter * .3);
        this.text.position.set(0, diameter * .2);

        this.setPileSize(diameter * .6);
        this.pile.position.set(0, diameter * -.1);
    }

    private setPileSize(size: number): void {
        const texture: Texture = this.image.texture,
            width: number = texture.width,
            height: number = texture.height;
        this.pile.scale.set(Math.min(size / width, size / height));
    }
};