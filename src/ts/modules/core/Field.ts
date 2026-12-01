import { LogicalField } from "./LogicField";
import { VisualField } from "./VisualField";
import UiContainer from "../../ui/adaptive/UiContainer";
import { Point } from "../../interfaces";
import { getNewPromiseObject } from "../../helpingFunctiouns";
import { Changes, FieldData } from "./interfaces";

export class Field extends UiContainer {
    protected logicalField: LogicalField = new LogicalField();
    protected visualField: VisualField = new VisualField();

    protected startPromiseCallbacks: {resolve: any, reject: any} | null = null;

    private changeCallback: ((data: FieldData) => void) | null = null;

    constructor() {
        super();
        this.addChild(this.visualField);
        this.initEvents();
    }

    public start(saveData?: FieldData): Promise<void> {
        this.stop();

        console.log("START", saveData);

        const { promise, resolve, reject} = getNewPromiseObject();
        this.startPromiseCallbacks = {resolve, reject};

        if(saveData) {
            this.logicalField.load(saveData);
        } else {
            this.logicalField.gener();
        }

        this.redrawVisual();

        this.check();
        
        return promise;
    }

    public stop(): void {
        this.logicalField.clean();
        this.redrawVisual();
        this.end();
    }

    public backStep(): void {
        if(!this.logicalField.backStep())return;
        this.informAboutChanges();
        this.redrawVisual();
        this.check();
    }

    public setChangeCallback(callback: any): void {
        this.changeCallback = callback;
    }

    public informAboutChanges(): void {
        this.changeCallback?.(this.logicalField.getData());
    }

    private initEvents(): void {
        this.visualField.setMoveCallback((from: Point, to: Point) => {
            const result: Changes | null = this.logicalField.move(from, to);
            if(!result)return;
            this.informAboutChanges();
            this.visualField.change(result, this.logicalField.getMatrix());
            this.check();
            return result;
        });

        this.visualField.setHaveRaisedBallCallback((point: Point) => {
            return this.logicalField.isThereRaisedBall(point);
        });
    }

    public select(point: Point): void {
        this.visualField.select(point);
    }

    private check(): void {
        if(this.logicalField.isGameOver()) {
            this.end();
        }
    }

    protected end(): void {
        if(!this.startPromiseCallbacks)return;
        this.startPromiseCallbacks.resolve();
        this.startPromiseCallbacks = null;
    }

    private redrawVisual(): void {
        this.visualField.redraw(this.logicalField.getMatrix());
    }

    public resize(): void {
        this.visualField.setSize(this.getWidth(), this.getHeight());
    }
};