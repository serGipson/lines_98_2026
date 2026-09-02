import { MAIN_LEADERBOARD_ID } from "../../../constants";
import UiSprite, { COVER_FIT_TYPE, FILL_FIT_TYPE } from "../../../ui/adaptive/UiSprite";
import { analytics } from "../../analytics";
import { loader } from "../../loader";
import { localization } from "../../localization";
import { stage } from "../../stage";
import { topPanel } from "../../topPanel";
import { Menu } from "../Menu";
import { Leaderboard } from "./Leaderboard";

export default class LeaderBoardWindow extends Menu {
    public isWindow: boolean = false;
    private leaderboard: Leaderboard = new Leaderboard(MAIN_LEADERBOARD_ID);
    protected leaderboardId: string | undefined;
    private back: UiSprite = new UiSprite();

    private top: UiSprite = new UiSprite();

    public create(): Promise<any> {
        this.back.eventMode = "dynamic";
        return loader.loadResources(["leaderboard", "ui"])
            .then(() => {
                this.back.setFitType(FILL_FIT_TYPE);
                this.back.setTexture("ui", "back_gradient");

                this.top.setFitType(COVER_FIT_TYPE);
                this.top.setTexture("leaderboard", "top");
                this.top.anchor.set(.5, 0);

                this.addChild(this.back, this.top, this.leaderboard);
                return super.create();
            });
    }

    public analyticsOpen(): void {
        analytics.openLeaderboard();
    }

    public open(): Promise<any> {
        this.analyticsOpen();
        this.leaderboard.update();
        return super.open();
    }

    public close(): Promise<any> {
        return super.close();
    }

    public active(): void {
        topPanel.switchToTitlePanel(localization.get("leaderboard"));
    }

    public resize(): void {
        super.resize();
        this.resizeLeaderboard();
        this.resizeTop();
        this.resizeBack();
    }

    private resizeLeaderboard(): void {
        if(!this.leaderboard)return;

        const fullWith: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            border: number = stage.getMainPadding(),
            h: number = fullHeight - border * 2,
            w: number = fullWith - border * 2;

        this.leaderboard.setSize(w, h);
        this.leaderboard.position.set(fullWith * .5, border);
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