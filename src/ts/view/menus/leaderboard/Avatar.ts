import { Assets, Graphics, Sprite, Texture } from "pixi.js";
import UiContainer from "../../ui/adaptive/UiContainer";

export class Avatar extends UiContainer {
    private back: Graphics = new Graphics();
    private img: Sprite = new Sprite();
    private grMask: Graphics = new Graphics();

    constructor() {
        super();
        this.img.anchor.set(.5);
        this.addChild(this.back, this.img, this.grMask);
        this.img.mask = this.grMask;
    }

    public redraw(): void {
        if(!this.back)return;

        const w: number = this.getWidth(),
            h: number = this.getHeight();

        this.back.clear();
        this.back.circle(0, 0, w * .5)
            .fill({ color: 0xffffff, alpha: 1 })
            .stroke({ width: w * .04, color: 0xdddddd });

        this.grMask.clear();
        this.grMask.circle(0, 0, w * .5).fill({ color: 0, alpha: 1 });
    }

    public resize(): void {
        this.redraw();
        this.resizeImg();
    }

    public resizeImg(): void {
        if(!this.img)return;

        this.img.scale.set(Math.max(this.getWidth() / this.img.texture.width, this.getHeight() / this.img.texture.height));
    }

    public set(url?: string): void {
        this.img.texture = Texture.EMPTY;

        if(!url)return;

        Assets.load({
                alias: url,
                src: url,
                loadParser: "loadTextures",
                noCache: true
            })
            .then((e: any) => {
                this.img.texture = e;
                this.resizeImg();
            });

        /*
        this.game.loader.loadResources([url])
            .then((obj: any) => {
                this.img.texture = obj[url];
                this.resizeImg();
            });
        */
    }
};