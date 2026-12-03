import { Container } from "pixi.js";
import { UiButton } from "../../ui/widgets/UiButton";
import { buildUi, UiTree } from "../../ui/buildUi";
import { sizeFromLayout } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import infoPanelUi from "../layouts/infoPanel.json";
import { Ball, ballPool } from "./Ball";
import { InfoPanelInitData } from "./interfaces";

/** Panel above the field: settings and cancel buttons, the next balls, step back button (see layouts/infoPanel.json). */
export class InfoPanel extends Container {
    private ballsInfo: BallsInfo = new BallsInfo();
    private ui: UiTree | null = null;
    private panelWidth: number = 0;
    private panelHeight: number = 0;

    /** Builds the panel; needs the renderer to be ready (layout loads Yoga during its init). */
    public init(data: InfoPanelInitData): void {
        this.ui = buildUi(infoPanelUi as UiNodeData, {
            name: "infoPanel",
            components: {
                nextBalls: () => sizeFromLayout(this.ballsInfo)
            }
        });
        this.ui.get<UiButton>("cancelButton").setCallback(data.cancelCallback);
        this.ui.get<UiButton>("backStepButton").setCallback(data.backStepCallback);
        this.ui.get<UiButton>("settingsButton").setCallback(data.settingsCallback);
        this.addChild(this.ui.root);
        this.ui.setSize(this.panelWidth, this.panelHeight);
    }

    public setNextBallsTypes(types: Array<number>): void {
        this.ballsInfo.set(types);
    }

    public resizeTo(width: number, height: number): void {
        this.panelWidth = width;
        this.panelHeight = height;
        this.ui?.setSize(width, height);
    }
};

/** The balls that come next, in a row centered in the box layout gives it. */
class BallsInfo extends Container {
    private balls: Array<Ball> = [];
    private boxWidth: number = 0;
    private boxHeight: number = 0;

    public set(types: Array<number>): void {
        this.clean();
        this.balls = types.map((type: number) => {
            const ball: Ball = ballPool.get();
            ball.setType(type);
            ball.rise();
            this.addChild(ball);
            return ball;
        });
        this.layoutBalls();
    }

    public clean(): void {
        this.balls.splice(0).forEach((ball: Ball) => ballPool.put(ball));
    }

    public resizeTo(width: number, height: number): void {
        this.boxWidth = width;
        this.boxHeight = height;
        this.layoutBalls();
    }

    private layoutBalls(): void {
        const count: number = this.balls.length,
            ballArea: number = Math.min(this.boxWidth / Math.max(count, 1), this.boxHeight),
            x0: number = this.boxWidth * .5 - ballArea * (count - 1) * .5;

        this.balls.forEach((ball: Ball, index: number) => {
            ball.setDiameter(ballArea * .7);
            ball.position.set(x0 + ballArea * index, this.boxHeight * .5);
        });
    }
};
