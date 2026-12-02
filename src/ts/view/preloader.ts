import { Container } from "pixi.js";
import UiContainer from "./ui/adaptive/UiContainer";
import UiGraphics from "./ui/adaptive/UiGraphics";
import UiSprite from "./ui/adaptive/UiSprite";
import ProgressBar from "./ui/ProgressBar";
import adapter from "../../adapter";
import { loader } from "../logic/loader";
import type { ImageName } from "../../res/resources";
import { SECOND } from "../constants";
import { Ease, Tween } from "../animation";
import { Size } from "../interfaces";
import { localization } from "../logic/localization";

export class Preloader extends UiContainer {
    private uiGraphics: UiGraphics = new UiGraphics(0x1649AA, 1);
    private logo: UiSprite = new UiSprite();
    private progressBar: ProgressBar = new ProgressBar();
    private wrap: Container = new Container();
    private logoAnimWrap: Container = new Container();

    private panelSize: Size = {width: 400, height: 200};

    constructor() {
        super();
        this.init();
    }

    public setProgress(progress: number): void {
        this.progressBar?.setValue(progress);
    }

    public show(): void {
        this.visible = true;
        this.anim();
    }

    public hide(): void {
        this.visible = false;
        this.stopAnim();
    }

    private async init(): Promise<void> {
        this.hide();
        this.initWrap();
        this.addChild(this.uiGraphics, this.wrap);
        await this.load();
        this.progressBar?.init();
        this.resize();
    }

    private initWrap(): void {
        const width: number = this.panelSize.width,
            height: number = this.panelSize.height;

        this.logo.anchor.set(.5);
        this.logo.setSize(width, height * .85);
        this.logoAnimWrap.position.set(0, height * -.1);
        this.logoAnimWrap.addChild(this.logo);

        this.progressBar?.setSize(width, width * .05);
        this.progressBar?.position.set(0, height * .4);

        this.wrap.addChild(this.logoAnimWrap, this.progressBar);
    }

    private async load(): Promise<void> {
        await adapter.init();
        await this.loadLogo();
    }

    private async loadLogo(): Promise<void> {
        // The language comes from the game config, so wait for the loader first.
        await loader.init();
        const logo = loader.localized("logo") as ImageName;
        await loader.loadResources([logo]);
        this.logo.setTexture(logo);
    }

    private anim(): void {
        const timeStep: number = SECOND * .5,
            scaleStep: number = .05;
        this.logoAnimWrap.scale.set(1);
        Tween.get(this.logoAnimWrap.scale, {loop: true, overwrite: true})
            .to({x: 1 + scaleStep, y: 1 - scaleStep}, timeStep, Ease.quadInOut)
            .to({x: 1 - scaleStep, y: 1 + scaleStep}, timeStep, Ease.quadInOut)
            .to({x: 1, y: 1}, timeStep * 3, Ease.elasticOut);
    }

    private stopAnim(): void {
        Tween.removeTweens(this.logoAnimWrap.scale);
    }

    public resize(): void {
        this.resizeUiGraphics();
        this.resizeWrap();
    }

    private resizeUiGraphics(): void {
        this.uiGraphics?.setSize(this.getWidth(), this.getHeight());
    }

    private resizeWrap(): void {
        this.wrap?.position.set(this.getWidth() * .5, this.getHeight() * .5);
        this.wrap?.scale.set(Math.min(this.getWidth() * .6 / this.panelSize.width, this.getHeight() * .5 / this.panelSize.height, 1));
    }
};

export const preloader = new Preloader();