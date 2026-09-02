import { Texture } from "pixi.js-legacy";
import { TypedCurrencyCounter } from "./TypedCurrencyCounter";
import { loader } from "../modules/loader";

export class SpecialTypedCurrencyCounter extends TypedCurrencyCounter {
    public setImage(data: any): void {
        this.sprite.texture = loader.getTexture("shop", "coins_present");
        this.text.setAnchor(1, .5);
        this.resize();
    }

    public resize(): void {
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight(),
            texture: Texture = this.sprite.texture;

        this.spriteWrap.scale.set(Math.min(fullWidth / texture.width, fullHeight / texture.height));
        this.sprite.anchor.set(.6, .5);
        this.spriteWrap.position.set(0);

        this.text.setSize(fullWidth * .6, fullHeight * .3);
        this.text.position.set(fullWidth * -.35, 0);
    }
};