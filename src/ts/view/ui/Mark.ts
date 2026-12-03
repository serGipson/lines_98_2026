import { animObj, Ease, Tween } from "../../animation";
import { loader } from "../../logic/loader";
import UiContainer from "../adaptive/UiContainer";
import UiSprite from "../adaptive/UiSprite";
import UiText from "../adaptive/UiText";

export default class Mark extends UiContainer {
    private background: UiSprite = new UiSprite();
    private text: UiText = new UiText();

    constructor() {
        super();
        this.init();
        this.hide();
    }

    public async init(): Promise<void> {
        await loader.loadResources(["ui"]);
        this.background.setTexture("ui", "warning_back");
        this.background.anchor.set(.5);
        this.text.setAnchor(.5);
        this.text.setText("!");
        this.addChild(this.background, this.text);
        this.resize();
    }

    public resize(): void {
        this.resizeBackground();
        this.resizeText();
    }

    private resizeBackground(): void {
        this.background?.setSize(this.getWidth(), this.getHeight());
    }

    private resizeText(): void {
        this.text?.setSize(this.getWidth() * .77, this.getHeight() * .77);
    }

    public show(): void {
        this.hide();
        this.visible = true;
        this.animBreathe();
    }

    public animBreathe(): void {
        const t: number = 600,
            s: number = 0.15;

        Tween.get(this.scale, animObj)
            .to({x: 1 + s, y: 1 + s}, t, Ease.quadInOut)
            .to({x: 1, y: 1}, t, Ease.quadInOut)
            .loop = -1;
    }

    public hide(): void {
        this.visible = false;
        Tween.removeTweens(this.scale);
        this.scale.set(1);
    }

    public bounceAnim(): void {
        const ds: number = 0.05;
        Tween.get(this.scale, animObj)
            .to({x: 1 + ds, y: 1 - ds}, 70, Ease.quadOut)
            .to({x: 1, y: 1}, 700, Ease.elasticOut)
            .call(() => {
                this.scale.set(1);
            });
    }
};