import { Container } from "pixi.js-legacy";
import { TILE_BORDER, TILE_WIDTH } from "./Item";
import { Row } from "./Row";
import UiContainer from "../../../ui/adaptive/UiContainer";
import { AUTO_COLLECT_5_ITEM_ID, BEGINNERS_SET_ITEM_ID, COINS_FREE_ITEM_ID, COINS_LARGE_ITEM_ID, COINS_MEDIUM_ITEM_ID, COINS_SMALL_ITEM_ID, DEFAULT_SET_ITEM_ID, EXTRA_BUBBLES_5_ITEM_ID, HEART_5_ITEM_ID, HINT_5_ITEM_ID } from "../../shop/shop_items";

export class UiShop extends UiContainer {
    private rows: Array<Row> = [];
    private wrap: Container = new Container();

    constructor() {
        super();
        this.addChild(this.wrap);
    }

    private getCatalog(): Array<Array<string>> {
        const line1: Array<string> = [
                EXTRA_BUBBLES_5_ITEM_ID,
                HINT_5_ITEM_ID,
                AUTO_COLLECT_5_ITEM_ID
            ],
            line2: Array<string> = [
                HEART_5_ITEM_ID,
                COINS_FREE_ITEM_ID
            ],
            line4: Array<string> = [
                COINS_SMALL_ITEM_ID,
                COINS_MEDIUM_ITEM_ID,
                COINS_LARGE_ITEM_ID
            ]
        
        return [
            line1,
            line2,
            [this.getActualSetId()],
            line4
        ];
    }

    private getActualSetId(): string {
        const isUsedBeginnersSet: boolean = true;// storage.get(IS_USED_BEGINNERS_SET_STORAGE_KEY);
        return isUsedBeginnersSet ? DEFAULT_SET_ITEM_ID : BEGINNERS_SET_ITEM_ID;
    }

    public init(): void {
        this.clear();
        this.create(this.getCatalog());
    }

    public clear(): void {
        this.wrap.destroy();
        this.wrap = new Container();
        this.rows = [];
        this.addChild(this.wrap);
    }

    public show(): Promise<any> {
        return new Promise((resolve: any) => {
            //
            resolve();
        });
    }

    public hide(): Promise<any> {
        return new Promise((resolve: any) => {
            //
            resolve();
        });
    }

    public resize(): void {
        this.arrange();
        this.fit();
    }

    private create(catalog: Array<Array<string>>): void {
        if(!catalog)return;
        catalog.forEach(this.createRow.bind(this));
        //this.createWeeklyRow();
        this.arrange();
    }

    private createRow(rowIds: Array<string>): Row {
        const row: Row = new Row(rowIds);
        this.rows.push(row);
        this.wrap.addChild(row);
        return row;
    }

    private arrange(): void {
        const sumHeight: number = this.getRowsHeight(),
            y0: number = -sumHeight * .5;

        let lastY: number = y0;

        this.rows.forEach((row: Row, i: number) => {
            const height: number = row.getHeight();
            row.position.set(0, lastY + height * .5);
            if(height > 0)lastY += height + TILE_BORDER;
        });
    }

    private getRowsHeight(): number {
        return this.rows.reduce((sum: number, row: Row, i: number) => {
            const height: number = row.getHeight();
            if(height < 0)return sum;
            return sum + height + (i > 0 ? TILE_BORDER : 0);
        }, 0);
    }

    private fit(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            maxWeight: number = this.rows.reduce((max: number, row: Row) => Math.max(max, row.getWeight()), 0),
            realWidth: number = maxWeight * TILE_WIDTH + TILE_BORDER * (maxWeight - 1),
            realHeight: number = this.getRowsHeight(),
            scale: number = Math.min(fullWidth / realWidth, fullHeight / realHeight);

        this.wrap.scale.set(scale);
    }
};