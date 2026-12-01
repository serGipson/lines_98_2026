import { PI } from "../../../constants";
import { pixiBuilder } from "../../pixiBuilder";
import UiContainer from "../../../ui/adaptive/UiContainer";
import UiGraphics from "../../../ui/adaptive/UiGraphics";
import { IconButton } from "../../../ui/buttons/IconButton";
import { Ball } from "./Ball";
import { InfoPanelInitData } from "./interfaces";
import { BALL_BUILDER_KEY } from "./VisualField";

export class InfoPanel extends UiContainer {
    private back: UiGraphics = new UiGraphics(0, 1);
    private ballsInfo: BallsInfo = new BallsInfo();
    //score

    private backStepButton: IconButton;
    private cancelButton: IconButton;

    constructor() {
        super();
        this.addChild(this.back, this.ballsInfo);
    }

    public init(data: InfoPanelInitData): void {
        this.backStepButton = new IconButton();
        this.backStepButton.setIcon({
            texture: "ui",
            frame: "arrow"
        });
        this.backStepButton.setCallback(data.backStepCallback);

        this.cancelButton = new IconButton();
        this.cancelButton.setIcon({
            texture: "ui",
            frame: "plus",
            rotation: PI * .25
        });
        this.cancelButton.setCallback(data.cancelCallback);

        this.addChild(this.backStepButton, this.cancelButton);

        this.resizeButtons();
    }

    public setNextBallsTypes(types: Array<number>): void {
        this.ballsInfo.set(types);
    }

    public resize(): void {
        this.redrawBack();
        this.redrawBallsInfo();
        this.resizeButtons();
    }

    private redrawBack(): void {
        if(!this.back)return;
        this.back.setSize(this.getWidth(), this.getHeight());
    }

    private redrawBallsInfo(): void {
        if(!this.ballsInfo)return;
        this.ballsInfo.setSize(this.getWidth() * .5, this.getHeight() * .9);
        this.ballsInfo.position.set(this.getWidth() * .5, this.getHeight() * .5);
    }

    private resizeButtons(): void {
        if(!this.backStepButton || !this.cancelButton)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            buttonSize: number = Math.min(fullWidth * .15, fullHeight * .8);

        this.backStepButton.setSize(buttonSize, buttonSize);
        this.cancelButton.setSize(buttonSize, buttonSize);

        this.cancelButton.position.set(fullWidth * .1, fullHeight * .5);
        this.backStepButton.position.set(fullWidth * .9, fullHeight * .5);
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