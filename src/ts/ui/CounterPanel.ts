import { Container, Texture } from "pixi.js-legacy";
import UiContainer from "./adaptive/UiContainer";
import UiSprite, { NONE_FIT_TYPE } from "./adaptive/UiSprite";
import UiText from "./adaptive/UiText";
import { pixiBuilder, WorldTransform } from "../modules/pixiBuilder";

export class CounterPanel extends UiContainer {
    protected icon: UiSprite = new UiSprite();
    protected text: UiText = new UiText();
    private back: UiSprite = new UiSprite();

    protected wrap: Container = new Container();

    private value: number = 0;
    
    constructor() {
        super();
        this.back.setAnchor(0, .5);
        this.icon.anchor.set(.5);
        this.text.setAnchor(1, .5);
        this.wrap.addChild(this.back, this.icon, this.text);
        this.addChild(this.wrap);
    }

    public init(): void {
        this.back.setFitType(NONE_FIT_TYPE);
        this.back.setTexture("ui", "count_back");
        this.icon.setTexture("ui", "heart");

        this.icon.setSize(80);
        this.icon.position.set(40, 0);

        this.text.setSize(120, 45);
        this.text.position.set(209, 0);

        this.back.position.set(20, 0);
    }

    public set(value: number): void {
        this.value = value;
        this.updateValue();
    }

    public get(): number {
        return this.value;
    }

    public add(value: number): void {
        this.set(this.get() + value);
    }

    private updateValue(): void {
        this.text.setText(String(this.value));
    }

    public resize(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            texture: Texture = this.back.texture,
            width: number = texture.width + this.back.x,
            height: number = texture.height;

        this.wrap.scale.set(Math.min(fullWidth / width, fullHeight / height));
    }

    public getIconTransform(): WorldTransform {
        return pixiBuilder.getWorldTransform(this.icon['sprite']);
    }
};