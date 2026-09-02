import EmptyButton from "./EmptyButton";
import { animObj, Ease, Tween } from "../../animation";
import { Container, Texture } from "pixi.js-legacy";
import UiSprite, { NONE_FIT_TYPE } from "../adaptive/UiSprite";
import { ImageData } from "../../interfaces";
import UiText from "../adaptive/UiText";
import Mark from "../Mark";
import { colors, TEXT_COLOR } from "../../modules/colors";
import { loader } from "../../modules/loader";

export class MainIconButton extends EmptyButton {
    protected markPanel: Mark = new Mark();
    protected scaleWrap: Container = new Container();
    protected wrap: Container = new Container();
    protected sprite: UiSprite = new UiSprite();
    protected info: MainIconInfo = new MainIconInfo();
    private background: UiSprite = new UiSprite();

    constructor() {
        super();
        this.init();
    }

    public async init(): Promise<void> {
        await this.load();
        this.create();
    }

    protected create(): void {
        this.markPanel.init();
        this.initBackground();
        this.initSprite();
        this.initInfo();
        this.initMarkPanel();

        this.wrap.addChild(this.background, this.sprite, this.info, this.markPanel);
        this.scaleWrap.addChild(this.wrap);
        this.addChild(this.scaleWrap);
    }

    public bounceAnim(): void {
        const ds: number = 0.05;
        Tween.get(this.sprite.scale, animObj)
            .to({x: 1 + ds, y: 1 - ds}, 70, Ease.quadOut)
            .to({x: 1, y: 1}, 700, Ease.elasticOut)
            .call(() => {
                this.sprite.scale.set(1);
            });
    }

    private initBackground(): void {
        this.background.setTexture("ui", "icon_btn_back_circle");
        this.background.setFitType(NONE_FIT_TYPE);
        this.background.setAnchor(.5);
    }

    private initSprite(): void {
        this.sprite.setAnchor(.5);
        this.sprite.setFitType(NONE_FIT_TYPE);
    }

    private initInfo(): void {
        this.info.init();
        this.info.position.set(0, this.background.texture.height * .45);
    }

    private initMarkPanel(): void {
        this.markPanel.setSize(100);
        this.markPanel.position.set(this.background.texture.width * .35, this.background.texture.height * -.35);
        this.unmark();
    }

    public resize(): void {
        super.resize();
        if(!this.background)return;
        const width: number = this.getWidth(),
            height: number = this.getHeight(),
            backTexture: Texture = this.background.texture;
        this.scaleWrap.position.set(this.getWidth() * (.5 - this.anchor.x), this.getHeight() * (.5 - this.anchor.y));
        this.wrap.scale.set(Math.min(width / backTexture.width, height / backTexture.height));
    }

    public setSprite(data: ImageData): void {
        this.sprite.setTexture(data.texture, data.frame);
    }

    private animationScale(s: number = 1, t: number = 200): Promise<any> {
        return new Promise((resolve: any) => {
            Tween.get(this.scaleWrap.scale, animObj)
                .to({x: s, y: s}, t, Ease.quadOut)
                .call(resolve);
        });
    }

    public over(): void {
        this.animationScale(1.07);
    }

    public out(): void {
        this.animationScale(1);
    }

    public active(): void {
        this.animationScale(.9, 50);
    }

    public mark(): void {
        this.markPanel?.show();
    }

    public unmark(): void {
        this.markPanel?.hide();
    }

    private load(): Promise<void> {
        return loader.loadResourcesPackage("first");
    }
};

class MainIconInfo extends UiSprite {
    private text: UiText = new UiText();

    public init(): void {
        this.setTexture("ui", "icon_btn_info_back");
        this.setFitType(NONE_FIT_TYPE);
        this.setAnchor(.5);
        this.addChild(this.text);
        this.text.setStyle({
            fill: colors.get(TEXT_COLOR)
        });
        this.text.setSize(this.texture.width * .9, this.texture.height * .77);//.62
        this.setText("");
        this.text.position.set(0);
        this.scale.set(2);
    }

    public setText(str: string): void {
        this.text.setText(str);
        this.visible = !!this.text.getText();
    }

    public setStyle(style: any): void {
        this.text.setStyle(style);
    }
};
