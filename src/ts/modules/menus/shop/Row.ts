import { Item, TILE_BORDER, TILE_HEIGHT, TILE_WIDTH } from "./Item";
import UiContainer from "../../../ui/adaptive/UiContainer";
import { PiggyItem } from "./PiggyItem";
import { BeginnersSetItem } from "./BeginnersSetItem";
import { FreeCoinsItem } from "./FreeCoinsItem";
import { DefaultSetItem } from "./DefaultSetItem";
import { BEGINNERS_SET_ITEM_ID, COINS_FREE_ITEM_ID, DEFAULT_SET_ITEM_ID, PIGGY_ITEM_ID } from "../../shop/shop_items";

export class Row extends UiContainer {
    protected items: Array<Item> = [];

    constructor(ids: Array<string>) {
        super();
        this.create(ids);
        this.setSize(TILE_WIDTH * this.getWeight() + TILE_BORDER * (this.getWeight() - 1), TILE_HEIGHT);
    }

    public getHeight(): number {
        if(this.items.length === 0 || this.items.every((item: Item) => !item.visible))return 0;
        return super.getHeight();
    }

    public add(item: Item): void {
        this.items.push(item);
        this.addChild(item);
        this.arrange();
    }

    public getWeight(): number {
        return this.items.reduce((sum: number, item: Item) => sum + item.getWeight(), 0);
    }

    public resize(): void {
        this.arrange();
    }

    private create(ids: Array<string>): void {
        if(!ids)return;
        ids.forEach(this.createItem.bind(this));
        this.resize();
    }

    private createItem(id: string): Item {
        const item: Item = createItem(id);
        this.add(item);
        return item;
    }

    protected arrange(): void {
        const weightSum: number = this.getWeight(),
            dx: number = TILE_WIDTH + TILE_BORDER,
            x0: number = (weightSum - 1) * -.5 * dx;

        let i: number = 0;

        this.items.forEach((item: Item) => {
            const weight: number = item.getWeight(),
                extraWeight: number = weight - 1;
            item.position.set(x0 + (i + extraWeight * .5) * dx, 0);
            i+=item.getWeight();
        });
    }
};

export function createItem(id: string): Item {
    if(id == PIGGY_ITEM_ID)return new PiggyItem();
    if(id == BEGINNERS_SET_ITEM_ID)return new BeginnersSetItem(id);
    if(id == COINS_FREE_ITEM_ID)return new FreeCoinsItem();
    if(id == DEFAULT_SET_ITEM_ID)return new DefaultSetItem(id);
    return new Item(id);
}