import { Container, Graphics } from "pixi.js-legacy";
import UiContainer from "./adaptive/UiContainer";

export class SidePanel extends UiContainer {
    private back: Graphics = new Graphics();
    private wrap: Container = new Container();
    private elements: Array<UiContainer> = [];

    constructor() {
        super();
        this.addChild(this.back, this.wrap);
        this.hide();
    }

    public addElement(...elements: Array<UiContainer>): void {
        this.elements.push(...elements);
        elements.forEach(element => {
            this.wrap.addChild(element);
        });
        this.layoutElements();
    }

    public init(): Promise<void> {
        return Promise.resolve();
    }

    public resize(): void {
        super.resize();
        this.redrawBack();
        this.layout();
    }

    private layout(): void {
        this.layoutWrap();
        this.layoutElements();
    }

    private layoutElements(): void {
        const width: number = this.getWidth(),
            height: number = width,
            padding: number = height * .1,
            xc: number = 0,
            y0: number = height * .5;

        let i: number = 0;

        this.elements.forEach((element: UiContainer) => {
            element.setSize(width, height);
            element.position.set(xc, y0 + i * (height + padding));
            if(!element.visible)return;
            i++;
        });
    }

    private layoutWrap(): void {
        const width: number = this.getWidth(),
            height: number = this.getHeight();
        this.wrap.position.set(width * (.5 - this.anchor.x), height * (0 - this.anchor.y));
        this.back.position.set(width * (0 - this.anchor.x), height * (0 - this.anchor.y));
    }

    public redrawBack(): void {
        if(!this.back)return;

        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            gr: Graphics = this.back;

        gr.clear();
        gr.beginFill(0x000000, 0);
        gr.drawRect(0, 0, w, h);
    }
};