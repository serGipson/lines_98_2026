import { Sprite, Text, Texture } from "pixi.js-legacy";
import SwitchButton from "./SwitchButton";
import UiContainer from "../adaptive/UiContainer";
import { loader } from "../../modules/loader";

export default class SwitchPanel extends UiContainer {
    private sprite: Sprite = new Sprite();
    private text: Text = new Text("", {fill: 0xffffff, fontFamily: "main"});
    private button: SwitchButton = new SwitchButton();

    constructor() {
        super();
        this.text.anchor.set(0, 0.5);
        this.sprite.anchor.set(0.5);
        this.addChild(this.sprite, this.text, this.button);
        this.resize();
    }

    public click(): void {
        this.button.click();
    }

    public setCallback(cb: any): void {
        this.button.setCallback(cb);
    }

    public setSwitch(v: boolean): void {
        this.button.setSwitch(v);
    }

    public getSwitch(): boolean {
        return this.button.getSwitch();
    }

    public setTexture(textureName: string, frame: string): void {
        this.sprite.texture = loader.getTexture(textureName, frame);
        this.resize();
    }

    public setTitle(str: string): void {
        this.text.text = str;
        this.resize();
    }

    public resize(): void {
        if(!this.sprite)return;

        const texture: Texture = this.sprite.texture,
            w: number = this.getWidth(),
            h: number = this.getHeight(),
            b: number = Math.min(w * .05, h);

        if(texture.width > 1) {
            this.sprite.visible = true;

            this.sprite.scale.set(Math.min(w * 0.2 / texture.width, h / texture.height));
            this.sprite.position.set(-(w - this.sprite.width) * 0.5, 0);

            this.text.style.fontSize = h * 0.55;
            this.text.scale.set(1);
            this.text.scale.set(Math.min(1, h / this.text.height, w * 0.35 / this.text.width));
            this.text.position.set(w * -0.25, 0);

            this.button.setSize(Math.min(h * 1.5, w * 0.3), h);
            this.button.position.set((w - this.button.getWidth()) * 0.5, 0);
        } else {
            this.sprite.visible = false;

            this.text.style.fontSize = h * 0.6;
            this.text.scale.set(1);
            this.text.scale.set(Math.min(1, h / this.text.height, (w * .7 - b) / this.text.width));
            this.text.position.set(-(w * 0.3 + b + this.text.width) * .5, 0);

            this.button.setSize(Math.min(h * 1.5, w * 0.3), h);
            this.button.position.set((this.text.width + b) * .5, 0);
        }
    }
};