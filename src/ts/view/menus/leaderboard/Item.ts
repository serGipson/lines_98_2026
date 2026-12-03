import { Sprite, Text, Texture } from "pixi.js";
import { Avatar } from "./Avatar";
import UiContainer from "../../ui/adaptive/UiContainer";
import { fitPixiText } from "../../../helpingFunctiouns";
import CurrencyCounter from "../../ui/CurrencyCounter";
import { Entry } from "../../../../adapterInterfaces";
import adapter from "../../../../adapter";
import { loader } from "../../../logic/loader";
import { colors, TEXT_COLOR } from "../../colors";
import { pixiBuilder } from "../../pixiBuilder";

export class LeaderboardItem extends UiContainer {
    private avatar: Avatar = new Avatar();
    private img: Sprite = new Sprite();
    private back: Sprite = new Sprite();
    private textNum: Text = new Text({ text: "", style: {fill: colors.get(TEXT_COLOR), fontFamily: "main", fontSize: 24} });
    private textName: Text = new Text({ text: "", style: {fill: colors.get(TEXT_COLOR), fontFamily: "main", fontSize: 24} });
    private value: CurrencyCounter = new CurrencyCounter();
    private isPlayer: boolean = false;
    private rate: number = -1;
    private achives: CurrencyCounter = new CurrencyCounter();

    constructor() {
        super();

        this.img.anchor.set(.82, .37);
        this.textName.anchor.set(0, .5);
        this.textNum.anchor.set(0, .5);
        this.value.setAnchor(1, .5);
        this.back.anchor.set(.5);
        this.achives.setAnchor(0, .5);

        this.achives.setImage({
            texture: "ui",
            frame: "star"
        });

        this.achives.left();

        this.value.setStyle({fill: colors.get(TEXT_COLOR)});

        this.addChild(this.back, this.avatar, this.textName, this.achives, this.img, this.textNum, this.value);
    }

    private cutString(str: string, max: number = 10): string {
        if(str.length <= max)return str;
        return str.substring(0, max - 3).trim() + "...";
    }

    public getRate(): number {
        return this.rate;
    }

    public setData(data: Entry): void {
        this.rate = data.rank || -1;
        this.isPlayer = data.id === adapter.player.getId();
        this.textName.text = this.cutString(data.title, 40);
        this.textNum.text = String(this.rate);
        this.value.setValue(data.score);

        this.avatar.set(data.avatar);

        if(this.rate < 4) {
            this.img.texture = loader.getTexture("leaderboard", "medal_" + this.rate);
            this.img.visible = true;
            this.textNum.visible = false;
        } else {
            this.img.visible = false;
            this.textNum.visible = true;
        }

        this.achives.setValue(Number(data.extra_data?.achives) || 0);

        this.resize();
    }

    public resize(): void {
        this.redraw();
        this.arrange();
    }

    public redraw(): void {
        if(!this.back)return;

        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            r: number = h * 0.5 - 0.001,
            back: Sprite = this.back,
            texture: Texture = loader.getTexture("leaderboard", "plate" + (this.isPlayer ? "_active" : "")),
            colors: Array<number> = this.getColors();

        back.texture = texture;
        back.scale.set(w / texture.width, h / texture.height);

        this.value.setImage({
            texture: "ui",
            frame: "cards_icon",
            scale: {
                x: 1.1,
                y: 1.1
            },
            anchor: {
                x: .5,
                y: .5
            }
        });

        this.textNum.style.fill = colors[1];
        if(colors.length > 2) {
            this.textNum.style.stroke = { color: colors[2], width: 5 };
        } else {
            this.textNum.style.stroke = { color: 0, width: 0 };
        }

        this.textName.style.fill = colors[0];
        this.value.setStyle({fill: colors[0]});
    }

    private getRank(): number {
        return Number(this.textNum.text);
    }

    public getColors(): Array<number> {
        const rank: number = this.getRank();

        const def: number = 0xffffff;//this.isPlayer ? 0xffffff : colors.get(TEXT_COLOR);

        switch(rank) {
            case 1:
                return [def, 0xffd84c, 0xe6952b];
            case 2:
                return [def, 0xf5f5f5, 0xa1a09f];
            case 3:
                return [def, 0xffdb8b, 0xb57440];
            default:
                return [def, def];
        }
    }

    public arrange(): void {
        if(!this.textName)return;

        const h: number = this.getHeight(),
            w: number = this.getWidth() - h * .45,
            b: number = Math.min(w * 0.025, 10),
            sa: number = h * .8,
            x0: number = -w * .5 + b,
            x11: number = x0 + w * .085;

        let x1: number = 0;

        this.textNum.style.fontSize = h * .45;

        if(this.img.visible) {
            const texture: Texture = this.img.texture;
            this.img.scale.set(Math.min(w * 0.2 / texture.width, h * 1.25 / texture.height));
            this.img.position.set(x0 + this.img.width * .5, 0);
            this.textNum.position.set(this.img.position.x, this.img.position.y);
            this.textNum.anchor.set(.84, .45);
            fitPixiText(this.textNum, this.img.width * .65, this.img.height * .55);
            x1 = x0 + this.img.width * .6 + b;
        } else {
            this.textNum.anchor.set(0, .5);
            this.textNum.position.set(x0, 0);
            fitPixiText(this.textNum, w * 0.25, h * 0.6);
            x1 = x0 + this.textNum.width + b;
        }

        x1 = Math.max(x1, x11);

        this.avatar.setSize(sa);
        this.avatar.position.set(x1 + sa * .5, 0);

        const xText: number = this.avatar.position.x + sa * .5 + b;

        this.textName.style.fontSize = h * .5;
        this.textName.position.set(xText, h * -.15);

        const maxTextWidth: number = Math.max(0, w * 0.23 - x1 - sa - b * 2);

        this.achives.setSize(maxTextWidth, h * .35);
        this.achives.position.set(xText, h * .25);

        fitPixiText(this.textName, maxTextWidth, h * .5);

        this.value.setSize(w * 0.25, h * 0.55);
        this.value.position.set(w * 0.5, 0);
    }

    public clear(): void {
        this.isPlayer = false;
    }
};

export const LEADERBOARD_ITEM_CLASS_NAME: string = "LeaderboardItem";
pixiBuilder.initClass(LEADERBOARD_ITEM_CLASS_NAME, {cl: LeaderboardItem});