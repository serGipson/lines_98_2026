import { LogicalField } from "../../logic/field/LogicField";
import { VisualField } from "./VisualField";
import { Container } from "pixi.js";
import { Point } from "../../interfaces";
import { getNewPromiseObject } from "../../helpingFunctiouns";
import { Changes, FieldData } from "../../logic/field/interfaces";
import { FieldSelection } from "../../input/field/FieldSelection";
import { FieldInput } from "../../input/field/FieldInput";
import { TILE_SIZE } from "./constants";

export class Field extends Container {
    protected logicalField: LogicalField = new LogicalField();
    protected visualField: VisualField = new VisualField();
    private selection: FieldSelection = this.createSelection();
    private input: FieldInput = new FieldInput(this.visualField.getGridContainer(), {
        rows: this.visualField.getRowCount(),
        cols: this.visualField.getColumnCount(),
        cellSize: TILE_SIZE,
    });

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
        this.input.setTapCallback((point: Point) => {
            this.selection.tap(point);
        });
    }

    private createSelection(): FieldSelection {
        return new FieldSelection({
            hasRisenBall: (point: Point) => this.logicalField.isThereRaisedBall(point),
            tryMove: (from: Point, to: Point) => this.move(from, to),
            clearHighlight: () => this.visualField.clearHighlight(),
            highlight: (point: Point) => this.visualField.highlight(point),
            animSelect: (point: Point) => this.visualField.animSelect(point),
            animWrongMove: (from: Point, to: Point) => this.visualField.animWrongMove(from, to),
        });
    }

    /** Applies a move to the logic and plays it on the visual field; false if the move is impossible. */
    private move(from: Point, to: Point): boolean {
        const result: Changes | null = this.logicalField.move(from, to);
        if(!result)return false;
        this.informAboutChanges();
        this.visualField.change(result, this.logicalField.getMatrix());
        this.check();
        return true;
    }

    /** Same as tapping the cell. */
    public select(point: Point): void {
        this.selection.tap(point);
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

    /** Lays the field out in a box of this size (from its top-left corner). */
    public resizeTo(width: number, height: number): void {
        this.visualField.resizeTo(width, height);
    }
};