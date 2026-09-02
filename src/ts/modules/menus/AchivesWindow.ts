import { Achives } from "../../ui/Achives";
import UiSprite, { FILL_FIT_TYPE } from "../../ui/adaptive/UiSprite";
import { achives } from "../achives";
import { loader } from "../loader";
import { localization } from "../localization";
import { stage } from "../stage";
import { topPanel } from "../topPanel";
import { Menu } from "./Menu";

export default class LeaderBoardWindow extends Menu {
    public isWindow: boolean = false;
    protected leaderboardId: string | undefined;
    private back: UiSprite = new UiSprite();

    private achives: Achives = new Achives();

    private top: UiSprite = new UiSprite();

    public create(): Promise<any> {
        this.back.eventMode = "dynamic";
        return loader.loadResources(["leaderboard", "ui", "achives"])
            .then(() => {
                this.back.setFitType(FILL_FIT_TYPE);
                this.back.setTexture("ui", "back_gradient");

                this.top.setFitType(FILL_FIT_TYPE);
                this.top.setTexture("leaderboard", "top");
                this.top.anchor.set(.5, 0);

                this.addChild(this.back, this.achives, this.top);
                return super.create();
            });
    }

    public open(): Promise<any> {
        achives.update();
        this.achives.show();
        topPanel.showAchivesCounter();
        return super.open();
    }

    public close(): Promise<any> {
        this.achives.hide();
        return super.close();
    }

    public active(): void {
        topPanel.switchToTitlePanel(localization.get("achievements"));
        topPanel.showAchivesCounter();
    }

    public resize(): void {
        super.resize();
        this.resizeTop();
        this.resizeBack();
        this.resizeAchives();
    }

    private resizeAchives(): void {
        if(!this.achives)return;
        const padding: number = stage.getMainPadding()
        this.achives.setSize(this.getWidth() - padding * 2, this.getHeight());
        this.achives.position.set(padding, 0);
    }

    private resizeTop(): void {
        if(!this.top)return;

        const fullWith: number = this.getWidth(),
            topHeight: number = topPanel.getHeight();

        this.top.setSize(fullWith, topHeight);
        this.top.position.set(fullWith * .5, -topHeight);
    }

    private resizeBack(): void {
        if(!this.back)return;

        const fullWith: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            top: number = topPanel.getHeight(),
            width: number = fullWith,
            height: number = fullHeight + top;

        this.back.setSize(width, height);
        this.back.position.set(0, -top);
    }
};