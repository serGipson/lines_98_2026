import { lazyLoadLoader } from "../lazyLoaders";
import UiContainer from "../ui/adaptive/UiContainer";
import UiSprite from "../ui/adaptive/UiSprite";
import UiText from "../ui/adaptive/UiText";

export class Title extends UiContainer {
    private back: UiSprite = new UiSprite();
    private text: UiText = new UiText();

    constructor() {
        super();
        this.back.anchor.set(.5);
        this.text.setAnchor(.5);
        this.text.setStyle({
            align: "center",
            stroke: 0x86461B,
            strokeThickness: 5
        });
        this.addChild(this.back, this.text);
        this.load();
    }

    private load(): void {
        lazyLoadLoader.get()
            .then(() => {
                this.back.setTexture("ui", "title_back");

                this.resize();
            });
    }

    public setText(text: string): void {
        this.set(text);
    }

    public set(title: string): void {
        this.text.setText(title.toUpperCase());
    }

    public resize(): void {
        if(!this.back)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();

        this.back.setSize(fullWidth, fullHeight);

        this.text.setSize(this.back.width * .87, this.back.height * .8);

    }
};

export const title: Title = new Title();