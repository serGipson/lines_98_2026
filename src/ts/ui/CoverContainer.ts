import UiContainer from "../ui/adaptive/UiContainer";
import { events } from "../modules/events";
import UiGraphics from "./adaptive/UiGraphics";

export class CoverContainer extends UiContainer {
    protected gr: UiGraphics = new UiGraphics(0, 1);
    private keys: Array<string> = [];

    constructor() {
        super();
        this.init();
    }

    private init(): void {
        this.addChild(this.gr);
        this.initEvents();
        this.resize();
        this.gr.alpha = 0;
        this.hide();
    }

    private initEvents(): void {
        events.on("resize", this.setSize.bind(this));
        this.eventMode = "dynamic";
    }

    public show(): void {
        this.visible = true;
    }

    public showWithKey(key?: string): string {
        if(!key)key = this.generateNewUniqueKey();
        //console.log("SHOW COVER WITH KEY", key);
        this.addKey(key);
        this.show();
        return key;
    }

    public hide(): void {
        //if(this.keys.length)console.log("CANNOT HIDE COVER", this.keys);
        if(this.keys.length > 0)return;
        this.visible = false;
    }

    public hideWithKey(key: string): string {
        //console.log("HIDE COVER WITH KEY", key);
        this.removeKey(key);
        this.hide();
        return key;
    }

    public permanentHide(): void {
        this.keys.length = 0;
        this.hide();
    }

    public resize(): void {
        this.gr?.setSize(this.getWidth(), this.getHeight());
    }

    private addKey(key: string): void {
        if(this.keys.includes(key))return;
        this.keys.push(key);
    }

    private removeKey(key: string): void {
        this.keys = this.keys.filter(k => k !== key);
    }

    private generateNewUniqueKey(): string {
        let key: string = "";
        do {
            key = this.generateRandomKey();
        } while (this.keys.includes(key));
        return key;
    }

    private generateRandomKey(): string {
        return Math.random().toString(36).substring(2, 15);
    }
};