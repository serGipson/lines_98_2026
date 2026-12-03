import { Graphics } from "pixi.js";
import UiContainer from "../adaptive/UiContainer";
import UiFloatedText from "../adaptive/UiFloatedText";
import UiText from "../adaptive/UiText";
import UiSprite from "../adaptive/UiSprite";
import { pixiBuilder } from "../pixiBuilder";
import { Button } from "./buttons/Button";
import { Goods } from "./Goods";
import { localization } from "../../logic/localization";
import { PlayButton } from "./buttons/PlayButton";
import { AchiveInfo } from "../../interfaces";
import { TargetableProgressBar } from "./TargetableProgressBar";
import { ACHIVE_STATUS_NOT_COMPLETED, ACHIVE_STATUS_COMPLETED, ACHIVE_STATUS_CLAIMED } from "../../logic/achives";

const ITEM_WIDTH: number = 500;
const ITEM_HEIGHT: number = 150;

const COLORS: Record<string, Record<string, number>> = {
    [ACHIVE_STATUS_NOT_COMPLETED]: {
        background: 0x666666,
        line: 0x555555
    },
    [ACHIVE_STATUS_COMPLETED]: {
        background: 0x52A349,
        line: 0x468C3E
    },
    [ACHIVE_STATUS_CLAIMED]: {
        background: 0x3BA9C1,
        line: 0x3B8EA0
    }
};

class AchivesItem extends UiContainer {
    private index: number = -1;
    private status: string = ACHIVE_STATUS_NOT_COMPLETED;
    private key: string = "";

    private back: Graphics = new Graphics();
    private icon: UiSprite = new UiSprite();
    private title: UiText = new UiText();
    private description: UiFloatedText = new UiFloatedText();
    private progressBar: TargetableProgressBar = new TargetableProgressBar();
    private collectButton: PlayButton = new PlayButton();
    private prize: Goods = new Goods();

    constructor() {
        super();
        this.arrange();
        this.addChild(this.back, this.icon, this.prize, this.description, this.title, this.progressBar, this.collectButton);
        this.redraw();
    }

    public setCallback(callback: (key: string) => void): void {
        this.on("pointerdown", () => {
            callback(this.key);
        });
    }

    private arrange(): void {
        const icon: UiSprite = this.icon,
            title: UiText = this.title,
            description: UiFloatedText = this.description,
            prize: Goods = this.prize,
            button: Button = this.collectButton,
            progressBar: TargetableProgressBar = this.progressBar;

        const fullWidth: number = ITEM_WIDTH,
            fullHeight: number = ITEM_HEIGHT,
            xc: number = fullWidth * .5,
            yc: number = fullHeight * .5,
            borderY: number = fullHeight * .04,
            borderX: number = borderY * 2;

        const iconSize: number = fullHeight * .6,
            iconX: number = fullHeight * .5;
        icon.setAnchor(.5);
        icon.setSize(iconSize);
        icon.position.set(iconX, yc);

        const prizeX: number = fullWidth - fullHeight * .5;
        prize.setSize(iconSize);
        prize.position.set(prizeX, yc);

        const textWidth: number = fullWidth - (iconSize + borderX * 2) * 2.3,
            titleHeight: number = fullHeight * .2,
            titleY: number = borderY * 2;
        title.setMaxFontSize(50);
        title.setAnchor(.5, 0);
        title.setSize(textWidth, titleHeight);
        title.position.set(xc, titleY);
        title.setStyle({
            stroke: 0,
            strokeThickness: 0
        });

        const descriptionHeight: number = fullHeight * .34,
            descriptionX: number = iconX + iconSize * .5 + borderX,
            descriptionY: number = titleY + titleHeight + borderY;

        description.setStyle({
            fontSize: 18,
            stroke: 0,
            strokeThickness: 0,
            align: "center"
        });
        description.setAnchor(.5, 0);
        description.setSize(textWidth, descriptionHeight);
        description.position.set(xc, descriptionY);
        
        const buttonHeight: number = fullHeight * .31,
            buttonWidth: number = buttonHeight * 3.4,
            buttonY: number = fullHeight - buttonHeight * .5 - borderY;

        button.setText(localization.get("get"));
        button.setSize(buttonWidth, buttonHeight);
        button.position.set(xc, buttonY);

        const progressBarHeight: number = fullHeight * .1,
            progressBarWidth: number = progressBarHeight * 12;

        progressBar.setColors([0xffffff, 0x555555, 0x3DE58B, 0x333333]);

        progressBar.setSize(progressBarWidth, progressBarHeight);
        progressBar.position.set(xc, buttonY);

        button.setCallback(() => {
            console.log("button click", this.key);
        });
    }

    private redraw(): void {
        if(!this.back)return;
        const gr: Graphics = this.back,
            colors: Record<string, number> = COLORS[this.status];

        gr.clear();
        // alignment: 1 = stroke inside the shape (v7 used 0 for the same thing).
        gr.roundRect(0, 0, ITEM_WIDTH, ITEM_HEIGHT, ITEM_HEIGHT * .5 - .1)
            .fill({ color: colors.background, alpha: 1 })
            .stroke({ width: ITEM_HEIGHT * .05, color: colors.line, alpha: 1, alignment: 1 });
    }

    public setIndex(index: number): void {
        this.index = index;
    }

    public setData(data: AchiveInfo): void {
        this.key = data.key;
        this.title.setText(data.title);
        this.description.setText(data.description);
        this.progressBar.setTarget(data.target);
        this.progressBar.setValue(data.progress);
        this.prize.set(data.prize);
        this.setStatus(data.status);
        this.icon.setTexture("achives", data.icon + (data.status === ACHIVE_STATUS_NOT_COMPLETED ? "_bw" : ""));
    }

    public setStatus(status: string): void {
        this.status = status;
        this.eventMode = status === ACHIVE_STATUS_COMPLETED ? "dynamic" : "auto";
        this.collectButton.visible = status === ACHIVE_STATUS_COMPLETED;
        this.progressBar.visible = status === ACHIVE_STATUS_NOT_COMPLETED;
        this.prize.visible = status !== ACHIVE_STATUS_CLAIMED;
        this.redraw();
    }

    public getStatus(): string {
        return this.status;
    }

    public getIndex(): number {
        return this.index;
    }

    public clean(): void {
        this.index = -1;
        this.status = ACHIVE_STATUS_NOT_COMPLETED;
    }
};

const ACHIVES_ITEM_BUILDER_KEY: string = "AchivesItemBuilder";
pixiBuilder.initClass(ACHIVES_ITEM_BUILDER_KEY, { cl: AchivesItem });

export { 
    AchivesItem, 
    ACHIVES_ITEM_BUILDER_KEY, 
    ITEM_WIDTH, 
    ITEM_HEIGHT, 
    ACHIVE_STATUS_NOT_COMPLETED, 
    ACHIVE_STATUS_COMPLETED, 
    ACHIVE_STATUS_CLAIMED
};