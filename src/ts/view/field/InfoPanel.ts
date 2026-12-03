import { pixiBuilder } from "../pixiBuilder";
import UiContainer from "../adaptive/UiContainer";
import { IconButton } from "../ui/buttons/IconButton";
import { buildUi, UiTree } from "../../ui/buildUi";
import type { UiNodeData } from "../../ui/uiData";
import infoPanelUi from "../layouts/infoPanel.json";
import { Ball } from "./Ball";
import { InfoPanelInitData } from "./interfaces";
import { BALL_BUILDER_KEY } from "./VisualField";

/** Panel above the field: settings and cancel buttons, the next balls, step back button (see layouts/infoPanel.json). */
export class InfoPanel extends UiContainer {
    private ballsInfo: BallsInfo = new BallsInfo();
    private ui: UiTree | null = null;

    /** Builds the panel; needs the renderer to be ready (layout loads Yoga during its init). */
    public init(data: InfoPanelInitData): void {
        this.ui = buildUi(infoPanelUi as UiNodeData, {
            name: "infoPanel",
            components: {
                nextBalls: () => this.ballsInfo
            }
        });
        this.ui.get<IconButton>("cancelButton").setCallback(data.cancelCallback);
        this.ui.get<IconButton>("backStepButton").setCallback(data.backStepCallback);
        this.ui.get<IconButton>("settingsButton").setCallback(data.settingsCallback);
        this.addChild(this.ui.root);
        this.resize();
    }

    public setNextBallsTypes(types: Array<number>): void {
        this.ballsInfo.set(types);
    }

    public resize(): void {
        this.ui?.setSize(this.getWidth(), this.getHeight());
    }
};

class BallsInfo extends UiContainer {
    private balls: Array<Ball> = [];

    public set(types: Array<number>): void {
        this.clean();
        this.generateBalls(types);
        this.layoutBalls();
    }

    private generateBalls(types: Array<number>): void {
        types.forEach((type: number) => {
            const ball: Ball = pixiBuilder.get(BALL_BUILDER_KEY);
            ball.setType(type);
            ball.rise();
            this.addChild(ball);
            this.balls.push(ball);
        });
    }

    public clean(): void {
        this.balls.splice(0).forEach((ball: Ball) => {
            ball.removeFromParent();
            pixiBuilder.put(ball);
        });
    }

    public resize(): void {
        this.layoutBalls();
    }

    private layoutBalls(): void {
        const fullWidth: number = this.getWidth(),
            fulllHeight: number = this.getHeight(),
            count: number = this.balls.length,
            ballArea: number = Math.min(fullWidth / count, fulllHeight),
            ballSize: number = ballArea * .7,
            x0: number = -ballArea * (count - 1) * .5;

        this.balls.forEach((ball: Ball, index: number) => {
            ball.setSize(ballSize);
            ball.position.set(x0 + ballArea * index, 0);
        });
    }
};