import EmptyButton from "../../../ui/buttons/EmptyButton";
import UiSprite from "../../../ui/adaptive/UiSprite";
import { Price } from "./Price";
import { CountedType, Empty } from "../../../interfaces";
import { Sticker } from "./Sticker";
import { DEFAULT_GOODS_FIT_TYPE, DEFAULT_GOODS_MAX_HEIGHT_RATIO, Goods } from "./Goods";
import { Texture } from "pixi.js-legacy";
import { COINS_CURRENCY_TYPE, MONEY_CURRENCY_TYPE } from "../../../ui/TypedCurrencyCounter";
import adapter from "../../../../adapter";
import { loader } from "../../loader";
import { shop } from "../../shop/shop";

export const TILE_WIDTH: number = 227;
export const TILE_HEIGHT: number = 300;
export const TILE_BORDER: number = 10;

export const PRICE_WIDTH: number = 240;
export const PRICE_HEIGHT: number = 100;

export interface ItemData {
    id: string;
    price: CountedType;
    goods: CountedType[];
    weight?: number;
    discount?: number;
    image?: {
        texture: string;
        frame?: string;
    },
    fitType?: string;
    maxHeightRatio?: number;
};

export class Item extends EmptyButton {
    protected back: UiSprite = new UiSprite();
    protected sprite: ItemSprite = new ItemSprite();
    protected goods: Goods = new Goods();
    protected price: Price = new Price();
    protected sticker: Sticker = new Sticker();
    protected weight: number = 1;

    constructor(readonly itemId: string) {
        super();
        this.addChild(this.back, this.sprite, this.goods, this.price, this.sticker);
        this.back.anchor.set(0.5);
        this.set(itemId);
        this.setCallback(() => {
            this.buy()
                .catch(() => {
                    this.wrong();
                });
        });
    }

    public buy(): Promise<any> {
        return shop.buy(this.itemId);
    }

    public wrong(): void {
        //
    }

    public set(itemId: string): void {
        this.clear();
        const data: ItemData | Empty = shop.getItemData(itemId),
            isSmall: boolean = data?.weight == 1,
            isCoins: boolean = data?.goods?.[0]?.type === COINS_CURRENCY_TYPE;
        if(!data)return;

        this.weight = data.weight || 1;
        this.back.texture = loader.getTexture("shop", "panel_" + (isSmall ? "small" : "large"));
        this.price.set(data.price);
        this.setGoods(data.goods);
        this.goods.setFitType(data.fitType || DEFAULT_GOODS_FIT_TYPE);
        this.goods.setMaxHeightRatio(data.maxHeightRatio || DEFAULT_GOODS_MAX_HEIGHT_RATIO);
        this.sprite.set(data.image);
        this.setSize(this.getWeight() * TILE_WIDTH + (this.getWeight() - 1) * TILE_BORDER, TILE_HEIGHT);
        if(data.discount)this.setDiscount(data.discount);

        if(data.price.type === MONEY_CURRENCY_TYPE && !adapter.purchase.isAvailable()) {
            this.visible = false;
        }
    }

    protected setGoods(goods: Array<CountedType>): void {
        this.goods.set(goods);
    }

    public getWeight(): number {
        return this.weight;
    }

    public setDiscount(percent: number): void {
        this.sticker.setText("-" + percent + "%");
        this.sticker.visible = true;
    }

    public clear(): void {
        this.sticker.visible = false;
    }

    public resize(): void {
        this.resizeBack();
        this.resizeGoods();
        this.resizePrice();
        this.resizeSticker();
    }

    protected resizeBack(): void {
        if(!this.back)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight();

        this.back.setSize(fullWidth, fullHeight);
    }

    protected resizeGoods(): void {
        if(!this.goods)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight(),
            maxWidth: number = fullWidth * .8;

        if(this.isSpritedGoods()) {
            this.goods.setSize(maxWidth, fullHeight * .17);
            this.goods.position.set(0, fullHeight * -.36);

            this.sprite.setSize(maxWidth, fullHeight * .33);
            this.sprite.position.set(0, fullHeight * -.03);
        } else {
            this.goods.setSize(maxWidth, fullHeight * .47);
            this.goods.position.set(0, fullHeight * -.16);
        }
    }

    private isSpritedGoods(): boolean {
        return this.sprite.texture !== Texture.EMPTY;
    }

    private isWide(): boolean {
        return this.weight > 1;
    }

    protected resizePrice(): void {
        if(!this.price)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight();

        this.price.setSize(PRICE_WIDTH, PRICE_HEIGHT);
        this.price.position.set(0, fullHeight * .5 - PRICE_HEIGHT * .6);
    }

    protected resizeSticker(): void {
        if(!this.sticker)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight(),
            fy: number = this.isWide() ? -.25 : (this.isSpritedGoods() ? .15 : -.38);

        this.sticker.position.set((fullWidth * .5 - this.sticker.getWidth() * .55), fullHeight * fy);
    }
};

export class ItemSprite extends UiSprite {
    constructor() {
        super();
        this.anchor.set(0.5);
    }

    public set(image?: {texture: string, frame?: string}): void {
        this.texture = image ? loader.getTexture(image.texture, image.frame) : Texture.EMPTY;
        this.resize();
    }
};