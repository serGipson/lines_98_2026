import { Container } from "pixi.js-legacy";
import { ACHIVE_STATUS_CLAIMED, ACHIVE_STATUS_COMPLETED, ACHIVE_STATUS_NOT_COMPLETED, ACHIVES_ITEM_BUILDER_KEY, AchivesItem, ITEM_HEIGHT, ITEM_WIDTH } from "./AchivesItem";
import UiContainer from "./adaptive/UiContainer";
import { Scrollable } from "./Scrollable";
import { pixiBuilder } from "../modules/pixiBuilder";
import { getBetween, isBetween } from "../helpingFunctiouns";
import { topPanel } from "../modules/topPanel";
import { achives } from "../modules/achives";
import { localization } from "../modules/localization";
import { AchiveInfo } from "../interfaces";

const ITEMS_GAP: number = ITEM_HEIGHT * .07;

export class Achives extends UiContainer {
    private items: Array<AchivesItem> = [];
    private wrap: Container = new Container();

    private cols: number = 1;

    private scroll: Scrollable = new Scrollable(this, this.wrap, () => {
        this.redraw();
    });

    constructor() {
        super();
    }

    public show(): void {
        this.updateMaxScroll();
        this.addChild(this.wrap);
        this.redraw();
        super.show();
    }

    public getAllAchivesCount(): number {
        return achives.getAchivesCount();
    }

    private updateMaxScroll(): void {
        this.scroll.setMaxScroll(this.matchMaxScroll());
    }

    private matchMaxScroll(): number {
        return this.getAllAchivesCount() * (ITEM_HEIGHT + ITEMS_GAP) * this.wrap.scale.y - this.getHeight() - ITEMS_GAP;
    }

    private redraw(): void {
        const scale: number = this.wrap.scale.y,
            { start, count, end } = matchVisibleItemsInList({
            cols: this.cols,
            count: this.getAllAchivesCount(),
            height: this.getHeight() / scale,
            extraVisibleTop: topPanel.getHeight(),
            y: this.wrap.position.y / scale,
            rowHeight: ITEM_HEIGHT + ITEMS_GAP
        });

        this.items.slice().forEach((item: AchivesItem) => { 
            if(isBetween(item.getIndex(), start, end))return;
            this.removeItem(item);
        });

        for(let i: number = start; i < end; i++) {
            const item: AchivesItem = this.getItemByIndex(i) || this.addItemByIndex(i);
            item.setData(this.getItemDataByIndex(i));
        }
    }

    private getItemByIndex(index: number): AchivesItem | undefined {
        return this.items.find((item: AchivesItem) => item.getIndex() === index);
    }

    private addItemByIndex(index: number): AchivesItem {
        const item: AchivesItem = pixiBuilder.get(ACHIVES_ITEM_BUILDER_KEY);
        item.setIndex(index);
        item.setCallback((key: string) => {
            achives.receive(key)
                .then(() => {
                    this.redraw();
                });
        });
        this.layoutItem(item);
        this.wrap.addChild(item);
        this.items.push(item);
        return item;
    }

    private getItemDataByIndex(index: number): AchiveInfo {
        return achives.getAchiveInfo(achives.getSortedAchivesKeys()[index]);
    }

    private removeItem(item: AchivesItem): void {
        this.items.splice(this.items.indexOf(item), 1);
        item.removeFromParent();
        pixiBuilder.put(item);
    }

    private layoutItem(item: AchivesItem): void {
        item.x = 0;
        item.y = item.getIndex() * (ITEM_HEIGHT + ITEMS_GAP);
    }

    public resize(): void {
        if(!this.wrap)return;

        const fullWidth: number = this.getWidth(),
            itemWidth: number = ITEM_WIDTH,
            scale: number = fullWidth / itemWidth;

        this.wrap.scale.set(scale);

        this.updateMaxScroll();

        this.redraw();
    }
};


interface MatchVisibleItemsInListParams {
    cols: number,
    count: number,
    height: number,
    y: number,
    rowHeight: number,
    extraVisibleTop?: number,
    extraVisibleBottom?: number
};

function matchVisibleItemsInList(params: MatchVisibleItemsInListParams): { start: number, count: number, end: number } {
    const { start, count } = getVisibleRows(params),
        startIndex: number = getBetween(start * params.cols, 0, params.count),
        countIndex: number = getBetween(count * params.cols, 0, params.count - startIndex),
        endIndex: number = startIndex + countIndex;
    return { 
        start: startIndex,
        count: countIndex,
        end: endIndex
    };
};

function getVisibleRows(params: MatchVisibleItemsInListParams): { start: number, count: number } {
    const { start, count } = getVisibleArea(params),
        end: number = start + count,
        startRow: number = Math.floor(start / params.rowHeight),
        endRow: number = Math.ceil(end / params.rowHeight);
    return { 
        start: startRow,
        count: endRow - startRow
    };
};

function getVisibleArea(params: MatchVisibleItemsInListParams): { start: number, count: number } {
    const top: number = params.extraVisibleTop || 0,
        bottom: number = params.extraVisibleBottom || 0,
        start: number = -(top + params.y),
        count: number = params.height + top + bottom;
    return { 
        start,
        count
    };
};