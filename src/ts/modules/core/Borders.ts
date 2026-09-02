import { Graphics } from "pixi.js-legacy";
import UiContainer from "../../ui/adaptive/UiContainer";
import Matter from "matter-js";
import { setBodyPosition, setRectangleBodySize } from "./physicsFunctions";

interface BordersBodies {
    top: Matter.Body,
    bottom: Matter.Body,
    left: Matter.Body,
    right: Matter.Body
};

const BORDERS_OPTIONS: any = {
    isStatic: true,
    restitution: .7,
    friction: .1,
};

export class Borders extends UiContainer {
    private gr: Graphics = new Graphics();

    private bodies: BordersBodies = {
        top: Matter.Bodies.rectangle(0, 0, 100, 100, BORDERS_OPTIONS),
        bottom: Matter.Bodies.rectangle(0, 0, 100, 100, BORDERS_OPTIONS),
        left: Matter.Bodies.rectangle(0, 0, 100, 100, BORDERS_OPTIONS),
        right: Matter.Bodies.rectangle(0, 0, 100, 100, BORDERS_OPTIONS)
    };

    constructor() {
        super();
        this.addChild(this.gr);
        this.gr.visible = false;
    }

    public getBodiesList(): Matter.Body[] {
        return Object.values(this.bodies);
    }

    public resize(): void {
        this.changeBodies();
        this.redraw();
    }

    private changeBodies(): void {
        if(!this.bodies)return;

        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            l: number = 100,
            x0: number = -l * .5,
            y0: number = -l * .5,
            x1: number = w + l * .5,
            y1: number = h + l * .5,
            xc: number = w * .5,
            yc: number = h * .5;

        setRectangleBodyParams(this.bodies.top, xc, y0, w + l * 2, l);
        setRectangleBodyParams(this.bodies.bottom, xc, y1, w + l * 2, l);
        setRectangleBodyParams(this.bodies.left, x0, yc, l, h);
        setRectangleBodyParams(this.bodies.right, x1, yc, l, h);
    }

    private redraw(): void {
        if(!this.gr)return;

        this.gr.clear();

        this.getBodiesList().forEach(body => {
            const vertices: Matter.Vector[] = body.vertices;
            this.gr.beginFill(0x000000, 1);
            this.gr.drawPolygon(vertices);
            this.gr.endFill();
        });
    }
};

function setRectangleBodyParams(
    body: Matter.Body,
    x: number,
    y: number,
    width: number,
    height: number
): void {
    setRectangleBodySize(body, width, height);
    setBodyPosition(body, { x, y });
};