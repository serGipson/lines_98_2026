import { CountedType } from "../../../interfaces";
import UiContainer from "../../../ui/adaptive/UiContainer";
import { TypedCurrencyCounter } from "../../../ui/TypedCurrencyCounter";
import { arrangementPixiObjects } from "../../../helpingFunctiouns";

export const DEFAULT_GOODS_FIT_TYPE: string = "default";
export const DIAGONAL_GOODS_FIT_TYPE: string = "diagonal";

export const DEFAULT_GOODS_MAX_HEIGHT_RATIO: number = .6;

export class Goods extends UiContainer {
    private pool: Array<TypedCurrencyCounter> = [];
    private maxHeightRatio: number = DEFAULT_GOODS_MAX_HEIGHT_RATIO;
    private fitType: string = DEFAULT_GOODS_FIT_TYPE;

    public set(array: Array<CountedType>): void {
        this.clearPool();
        array.forEach(data => this.addCurrency(data));
        this.arrange();
    }

    public setStyle(style: Partial<any>): void {
        this.pool.forEach(currency => currency.setStyle(style));
    }

    public get(): Array<CountedType> {
        return this.pool.map(currency => currency.get());
    }

    public setFitType(type: string): void {
        this.fitType = type;
        this.resize();
    }

    public setMaxHeightRatio(ratio: number): void {
        this.maxHeightRatio = ratio;
        this.resize();
    }

    public resize(): void {
        this.arrange();
    }

    private addCurrency(data: CountedType): void {
        const currency = new TypedCurrencyCounter();
        currency.set(data);
        this.addInPool(currency);
    }

    public addInPool(currency: TypedCurrencyCounter, first: boolean = false): void {
        this.pool[first ? "unshift" : "push"](currency);
        this.addChild(currency);
    }

    private clearPool(): void {
        this.pool.forEach(currency => this.removeChild(currency));
        this.pool.length = 0;
    }

    private arrange(): void {
        switch(this.fitType) {
            case DIAGONAL_GOODS_FIT_TYPE:
                this.diagonalArrange();
                break;
            default:
                this.defaultArrange();
                break;
        }
    }

    private defaultArrange(): void {
        const width: number = this.getWidth(),
            height: number = width * this.maxHeightRatio;
        this.pool.forEach(currency => {
            currency.setSize(width, height);
        });

        arrangementPixiObjects({
            container: this,
            objects: this.pool,
            areaSize: {w: this.getWidth(), h: this.getHeight()},
            objectSize: {w: width, h: height}
        });
    }

    private diagonalArrange(): void {
        if(this.pool.length !== 2) {
            this.defaultArrange();
            return;
        }

        const width: number = this.getWidth(),
            height: number = width * .5,
            d: number = Math.min(width, height) * .45;

        this.pool.forEach((currency: TypedCurrencyCounter, index: number) => {
            const currentD: number = d * (index === 0 ? 1 : -1);
            currency.setSize(width, height);
            currency.position.set(currentD);
        });
    }
};