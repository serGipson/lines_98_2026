import { Container, Graphics, Text } from "pixi.js";
import { animObj, Ease, Tween } from "../../animation";
import { Menu } from "./Menu";
import UiGraphics from "../ui/adaptive/UiGraphics";
import UiContainer from "../ui/adaptive/UiContainer";
import { Button } from "../ui/buttons/Button";
import { localization } from "../../logic/localization";
import { SpriteButton } from "../ui/buttons/SpriteButton";
import { loaderContainer } from "../loaderContainer";
import adapter from "../../../adapter";
import { storage } from "../../logic/storages/storage";
import { menus } from "./menus";
import { MAIN_MENU_NAME } from "./menusList";

export default class AuthMenu extends Menu {
    public isCover: boolean = true;
    public isWindow: boolean = true;
    private back: UiGraphics = new UiGraphics(0, .9);
    private panel: AuthPanel;
    private __cb: any = null;

    protected create(): Promise<any> {
        this.panel = new AuthPanel((v: boolean) => {
            this.closeItself();
    
            const end: any = (v: boolean) => {
                if(this.__cb)this.__cb(v);
                this.__cb = null;
            };
    
            if(v) {
                auth()
                    .then(() => {
                        end(true);
                    })
                    .catch(() => {
                        end(false);
                    });
            } else {
                end(false);
            }
        });
        this.addChild(this.back, this.panel);
        return super.create();
    }

    public resize(): void {
        super.resize();
        this.resizeBack();
        this.resizePanel();
    }

    public resizePanel(): void {
        if(!this.panel)return;
        const w: number = this.getWidth(),
            h: number = this.getHeight();

        this.panel.position.set(w * .5, h * .5);
        this.panel.scale.set(Math.min(1, w * 0.8 / this.panel.getWidth(), h * 0.6 / this.panel.getHeight()));
    }
    
    private resizeBack(): void {
        if(!this.back)return;
        const w: number = this.getWidth(),
            h: number = this.getHeight();
        this.back.setSize(w, h);
    }

    public showBack(): Promise<any> {
        return new Promise((resolve: any) => {
            Tween.get(this.back, animObj)
                .to({alpha: 0.8}, 500)
                .call(resolve);
        });
    }

    public hideBack(): Promise<any> {
        return new Promise((resolve: any) => {
            Tween.get(this.back, animObj)
                .to({alpha: 0}, 500)
                .call(resolve);
        });
    }

    public open(cb?: any): Promise<any> {
        super.open();

        this.__cb = cb || null;

        return Promise.all([
            this.showBack(),
            this.panel.show()
        ]);
    }

    public close(): Promise<any> {
        return Promise.all([
                this.hideBack(),
                this.panel.hide()
            ])
            .then(() => super.close());
    }
};

class AuthPanel extends UiContainer {
    private wrap: Container = new Container();
    private back: Graphics = new Graphics();
    private title: Text = new Text({ text: localization.get("auth_title"), style: {fontSize: 30, fontFamily: "main", fill: 0xffffff} });
    private text: Text = new Text({ text: localization.get("auth_text"), style: {fontSize: 21, fontFamily: "main", fill: 0xffffff} });
    private btn: Button = new Button();
    private closeBtn: SpriteButton = new SpriteButton();

    constructor(readonly cb: any) {
        super();
        this.setSize(420, 250);
        this.create();
    }

    private create(): void {
        const w: number = this.getWidth(),
            h: number = this.getHeight();

        this.back.clear();
        this.back.roundRect(-.5*w, -.5*h, w, h, Math.min(50, w * 0.2, h * 0.2)).fill({ color: 0x333333, alpha: 1 });

        this.title.anchor.set(0.5);
        this.title.position.set(0, -.5*h + 40);

        this.text.anchor.set(0.5);
        this.text.position.set(0, -h*.5 + 115);

        const btnW: number = 180;
        this.btn.setSize(btnW, btnW * 0.27);
        this.btn.position.set(0, h * 0.5 - btnW * 0.25);
        this.btn.setText(localization.get("auth_btn"));
        this.btn.setCallback(() => this.click(true));

        this.closeBtn.setSize(50);
        this.closeBtn.position.set(w * .45 - 25, -(h * .5 - 40));
        this.closeBtn.setCallback(() => this.click(false));
        this.closeBtn.setSprite({
            texture: "ui",
            frame: "close"
        });

        this.wrap.addChild(this.back, this.title, this.text, this.btn, this.closeBtn);
        this.addChild(this.wrap);

        this.wrap.scale.set(0);
        this.setInteractive(false);
    }

    public setInteractive(v: boolean = true): void {
        ([this.btn, this.closeBtn]).forEach((btn: any) => {
            btn.setInteractive(v);
        });
    }

    public click(v: boolean): void {
        this.setInteractive(false);
        if(this.cb)this.cb(v);
    }

    public show(): Promise<any> {
        return new Promise((resolve: any) => {
            Tween.get(this.wrap.scale, animObj)
                .to({x: 1, y: 1}, 500, Ease.backOut)
                .call(() => {
                    this.setInteractive(true);
                    resolve();
                });
        });
    }

    public hide(): Promise<any> {
        this.setInteractive(false);
        return new Promise((resolve: any) => {
            Tween.get(this.wrap.scale, animObj)
                .to({x: 0, y: 0}, 300, Ease.backIn)
                .call(resolve);
        });
    }
};

function auth(): Promise<void> {
    loaderContainer.show();
    return adapter.player.auth()
        .then(() => storage.load())
        .then(() => {
            menus.open(MAIN_MENU_NAME);
        })
        .finally(() => {
            loaderContainer.hide();
        });
};