import { clonePoint } from "../helpingFunctiouns";
import { Point } from "../interfaces";
import UiContainer from "../view/ui/adaptive/UiContainer";
import UiGraphics from "../view/ui/adaptive/UiGraphics";

export interface DragContainerCallbacks {
    end?: (point: Point) => void;
    move?: (point: Point) => void;
};

export class DragContainer extends UiContainer {
    private gr: UiGraphics = new UiGraphics(0, 1);
    private callbacks: DragContainerCallbacks | null = null;

    constructor() {
        super();
        this.init();
    }

    public start(callbacks: DragContainerCallbacks): void {
        this.callbacks = callbacks;
        this.show();
    }

    public show(): void {
        this.visible = true;
    }

    public hide(): void {
        this.visible = false;
    }

    public resize(): void {
        this.gr.setSize(this.getWidth(), this.getHeight());
    }

    private init(): void {
        this.gr.alpha = 0;
        this.addChild(this.gr);
        this.hide();
        this.initEvents();
    }

    private initEvents(): void {
        this.gr.on("pointerup", (e: any) => {
            this.end(e);
        });
        this.gr.on("pointerout", (e: any) => {
            this.end(e);
        });
        this.gr.on("pointermove", (e: any) => {
            this.move(e);
        });

        this.gr.eventMode = "dynamic";
        this.gr.cursor = "grabbing";
    }

    private move(e: any): void {
        this.callbacks?.move?.(clonePoint(e.data.global));
    }

    private end(e: any): void {
        this.callbacks?.end?.(clonePoint(e.data.global));
        this.clear();
        this.hide();
    }

    private clear(): void {
        this.callbacks = null;
    }
};

export const dragContainer: DragContainer = new DragContainer();