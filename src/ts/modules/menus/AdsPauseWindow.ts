import { Container } from "pixi.js-legacy";
import { Menu } from "./Menu";
import UiGraphics from "../../ui/adaptive/UiGraphics";
import UiText from "../../ui/adaptive/UiText";
import { animObj, packAnimToPromise, Tween } from "../../animation";
import { ads } from "../ads";
import { localization } from "../localization";
import { HandTip } from "../../ui/HandTip";
import { SECOND } from "../../constants";

export default class AdsPauseWindow extends Menu {
    private back: UiGraphics = new UiGraphics(0x333333, .9);
    public adsVisible: boolean = false;
    public isWindow: boolean = true;
    public isCover: boolean = true;
    private wrap: Container = new Container();
    private text: UiText= new UiText();
    private timer: UiText = new UiText();
    private hand: HandTip = new HandTip();

    private __cb: any = null;

    public async create(): Promise<any> {
        const wrap: Container = this.wrap;

        this.back.eventMode = "dynamic";

        this.text.setAnchor(0.5);
        this.text.position.set(0, -40);
        this.text.setSize(400, 60);
        this.text.setStyle({
            align: "center"
        });

        this.timer.setAnchor(0.5);
        this.timer.position.set(0, 20);
        this.timer.setSize(400, 70);

        this.hand.setSize(100);
        this.hand.init();

        wrap.addChild(this.text, this.timer, this.hand);
        this.addChild(this.back, wrap);
        super.create();

        this.on("pointerdown", this.closeui.bind(this));
    }

    private start(): void {
        const t: number = 3,
            obj: any = {t};

        this.timer.visible = true;
        this.text.setText(localization.get("reward_timer_text"));

        Tween.get(obj, animObj)
            .to({t: 0}, t * SECOND, (x: number) => {
                this.timer.setText(String(Math.max(1, Math.ceil(obj.t))));
                return x;
            })
            .call(this.play.bind(this));
    }

    private play(): void {
        ads.showFullscreen()
            .finally(() => {
                this.end();
            });
    }

    private end(): void {
        this.text.setText(localization.get("click_for_continue"));

        this.timer.visible = false;

        this.hand.show();
        this.hand.point({x: 0, y: 0});

        this.setInteractive(true);
    }

    private closeui(): void {
        this.setInteractive(false);
        this.closeItself();

        if(this.__cb)this.__cb();
        this.__cb = null;
    }

    private setInteractive(v: boolean = true): void {
        if(v) {
            this.cursor = "pointer";
            this.eventMode = "dynamic";
        } else {
            this.cursor = "none";
            this.eventMode = "passive";
        }
    }

    public open(cb?: any): Promise<any> {
        super.open();
        this.__cb = cb || null;
        this.setInteractive(false);
        this.hand.hide();
        this.alpha = 0;

        const tween = Tween.get(this, animObj);
        tween.call(() => {
                this.start();
            })
            .to({alpha: 1}, SECOND * .5);

        return packAnimToPromise(tween);
    }

    public close(): Promise<any> {
        const tween = Tween.get(this, animObj);

        tween.to({alpha: 0}, 200)
            .call(() => {
                super.close();
            });

        return packAnimToPromise(tween);
    }

    public resize(): void {
        if(!this.wrap)return;

        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight(),
            width: number = 800,
            height: number = 800;

        this.back.setSize(fullWidth, fullHeight);

        this.wrap.position.set(fullWidth * .5, fullHeight * .5);
        this.wrap.scale.set(Math.min(fullWidth / width, fullHeight / height));
    }
};