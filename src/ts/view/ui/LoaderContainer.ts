import { animObj, stopAnimations, Tween } from "../../animation";
import { SECOND } from "../../constants";
import { CoverContainer } from "./CoverContainer";
import SpecialLoaderAnim from "./SpecialLoaderAnim";

export class LoaderContainer extends CoverContainer {
    private loader: SpecialLoaderAnim;

    constructor() {
        super();
        this.gr.alpha = .7;
    }

    public resize(): void {
        super.resize();
        this.resizeLoader();
    }

    public show(): void {
        this.initLoader();
        super.show();
        this.loader.start();
        this.anim();
    }

    private anim(): void {
        this.stopAnim();
        this.alpha = 0;
        Tween.get(this, animObj)
            .wait(SECOND * .1)
            .call(() => {
                this.alpha = 1;
            });
    }

    private stopAnim(): void {
        stopAnimations(this);
    }

    public hide(): void {
        this.stopAnim();
        this.loader?.stop();
        super.hide();
    }

    private initLoader(): void {
        if(this.loader)return;
        this.loader = new SpecialLoaderAnim();
        this.addChild(this.loader);
        this.resizeLoader();
    }

    private resizeLoader(): void {
        if(!this.loader)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            size: number = Math.min(fullWidth * .2, fullHeight * .1);
        this.loader.setSize(size);
        this.loader.position.set(fullWidth - size, fullHeight - size);
    }
};