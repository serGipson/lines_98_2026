import { Sprite } from "pixi.js-legacy";
import { loader } from "../modules/loader";

export class Plus extends Sprite {
    constructor() {
        super(loader.getTexture("ui", "cross"));
        this.rotation = Math.PI * .25;
    }
};