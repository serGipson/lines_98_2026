import UiContainer from "./ui/adaptive/UiContainer";
import UiSprite, { COVER_FIT_TYPE } from "./ui/adaptive/UiSprite";
import { loader } from "../logic/loader";

export class Background extends UiContainer {
    private sprite: UiSprite = new UiSprite();

    constructor() {
        super();
        this.initSprite();
        this.addChild(this.sprite);
    }

    private initSprite(): void {
        this.loadSprite();
        this.sprite.setFitType(COVER_FIT_TYPE);
        this.sprite.setAnchor(.5, .89);
    }

    private loadSprite(): void {
        loader.loadResourcesPackage("first")
            .then(() => {
                this.sprite.setTexture("ui", "back");
            });
    }

    public resize(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            xc: number = fullWidth * .5;
        this.sprite.setSize(fullWidth, fullHeight / this.sprite.anchor.y);
        this.sprite.position.set(xc, 0);
    }
};

export const background: Background = new Background();