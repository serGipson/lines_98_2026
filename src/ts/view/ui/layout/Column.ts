import { List } from "@pixi/ui";

export interface ColumnOptions {
    /** Width the children are centered in (usually the panel width). */
    width: number;
    /** Vertical space between children. */
    gap?: number;
}

/**
 * Vertical stack of children, centered horizontally (@pixi/ui List only aligns to the left).
 * Children are measured by their bounds, so anchors and pivots are taken into account.
 */
export class Column extends List {
    private columnWidth: number;

    constructor({ width, gap = 0 }: ColumnOptions) {
        super({ type: "vertical", elementsMargin: gap });
        this.columnWidth = width;
    }

    public setColumnWidth(width: number): void {
        this.columnWidth = width;
        this.arrangeChildren();
    }

    public arrangeChildren(): void {
        super.arrangeChildren();
        if(this.columnWidth === undefined)return; // called by the List constructor before setup

        this.children.forEach((child) => {
            const bounds = child.getLocalBounds(),
                offsetX: number = (bounds.x - child.pivot.x) * child.scale.x;
            child.x = (this.columnWidth - child.width) * .5 - offsetX;
        });
    }
}
