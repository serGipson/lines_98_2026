import { Container } from "pixi.js";
import { Ball, ballPool } from "./Ball";

/** The balls that grow on the next move, in a row centered in the box layout gives it (sizeFromLayout). */
export class NextBalls extends Container {
    private balls: Array<Ball> = [];
    private boxWidth: number = 0;
    private boxHeight: number = 0;

    public show(types: Array<number>): void {
        this.clear();
        this.balls = types.map((type: number) => {
            const ball: Ball = ballPool.get();
            ball.setType(type);
            ball.rise();
            this.addChild(ball);
            return ball;
        });
        this.layoutBalls();
    }

    public clear(): void {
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
            firstX: number = this.boxWidth * .5 - ballArea * (count - 1) * .5;

        this.balls.forEach((ball: Ball, index: number) => {
            ball.setDiameter(ballArea * .7);
            ball.position.set(firstX + ballArea * index, this.boxHeight * .5);
        });
    }
};
