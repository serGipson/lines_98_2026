import { loader } from "../../modules/loader";
import UiSprite from "../adaptive/UiSprite";
import { Button } from "./Button";

export class X2Button extends Button {
    private rewardIcon: UiSprite = new UiSprite();

    constructor() {
        super();
        this.create();
    }

    private async create(): Promise<void> {
        await this.load();

        this.rewardIcon.setAnchor(.5);
        this.rewardIcon.setTexture("ui", "rewarded");
        this.wrap.addChild(this.rewardIcon);

        this.setTexture("ui", "button_special");
        this.setIcon({
            texture: "ui",
            frame: "coin"
        });

        this.text.setStyle({
            fill: [0xFFF4D3, 0xFFB130],
            stroke: 0x9A3200,
            strokeThickness: 6
        });
        this.text.setText("X2");
    }

    private load(): Promise<void> {
        return loader.loadResourcesPackage("first");
    }

    protected resizeBack(): void {
        const factor: number = 1.15;
        this.back?.setSize(this.getWidth() * factor, this.getHeight() * factor);
    }

    protected resizeContext(): void {
        if(!this.rewardIcon)return;
        const contextWidth: number = this.back.width * .9,
            contextHeight: number = this.back.height * .8,
            y: number = contextHeight * -.05;

        this.icon.setSize(contextHeight * .8);
        this.icon.position.set(-.25 * contextWidth, y);

        this.rewardIcon.setSize(contextHeight * .52);
        this.rewardIcon.position.set(contextWidth * .4, contextHeight * -.33);

        this.text.setSize(contextWidth * .4, contextHeight * .8);
        this.text.position.set(contextWidth * .09, y);
    }
};