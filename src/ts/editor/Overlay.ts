import { getBuiltUiTrees, UiTree } from "../ui/buildUi";
import { EditorElement, EditorState } from "./EditorState";
import { Box, getLayoutBox, isShown, pickElement } from "./layoutBox";
import { StageArea } from "./StageArea";

/**
 * Draws element boxes over the canvas and, in the select mode, catches the pointer
 * so clicks pick elements instead of reaching the game.
 */
export class Overlay {
    private readonly state: EditorState;
    private readonly area: StageArea;
    /** Lies exactly over the canvas and catches the pointer. */
    private readonly catcher: HTMLDivElement = document.createElement("div");
    /** Holds the boxes; covers the page and lets the pointer through. */
    private readonly layer: HTMLDivElement = document.createElement("div");
    private readonly hoverBox: HTMLDivElement = createBox("ui-editor-box is-hovered");
    private readonly selectedBox: HTMLDivElement = createBox("ui-editor-box is-selected");
    private readonly selectedLabel: HTMLDivElement = document.createElement("div");
    private readonly allBoxes: Array<HTMLDivElement> = [];

    /** Trees clicks can pick from (only the preview while one is open: it covers the game). */
    private readonly getPickableTrees: () => Array<UiTree>;

    constructor(state: EditorState, area: StageArea, getPickableTrees: () => Array<UiTree> = getBuiltUiTrees) {
        this.state = state;
        this.area = area;
        this.getPickableTrees = getPickableTrees;

        this.catcher.className = "ui-editor-catcher";
        this.layer.className = "ui-editor-layer";
        this.selectedLabel.className = "ui-editor-box-label";
        this.layer.append(this.hoverBox, this.selectedBox, this.selectedLabel);
        document.body.append(this.catcher, this.layer);

        this.initPointer();
    }

    private initPointer(): void {
        this.catcher.addEventListener("pointermove", (event: PointerEvent) => {
            this.state.setHovered(this.pick(event));
        });
        this.catcher.addEventListener("pointerleave", () => {
            this.state.setHovered(null);
        });
        this.catcher.addEventListener("pointerdown", (event: PointerEvent) => {
            event.preventDefault();
            this.state.setSelected(this.pick(event));
        });
    }

    private pick(event: PointerEvent): EditorElement | null {
        const point = this.area.pageToStage(event.clientX, event.clientY);
        return point ? pickElement(point.x, point.y, this.getPickableTrees()) : null;
    }

    /** Called every frame: elements move with layout, animations and the zoom. */
    public update(): void {
        this.updateCatcher();
        this.updateAllBoxes();
        this.drawElement(this.hoverBox, this.state.getHovered());
        const selectedBox: Box | null = this.drawElement(this.selectedBox, this.state.getSelected());
        this.drawLabel(selectedBox);
    }

    private updateCatcher(): void {
        const rect: DOMRect | null = this.area.getCanvasRect(),
            selecting: boolean = this.state.getMode() === "select";
        this.catcher.style.display = rect && selecting ? "block" : "none";
        if(!rect)return;
        setBoxStyle(this.catcher, { x: rect.left, y: rect.top, width: rect.width, height: rect.height });
    }

    private updateAllBoxes(): void {
        const boxes: Array<Box> = [];
        if(this.state.areAllBoxesShown()) {
            getBuiltUiTrees().forEach((tree) => tree.views.forEach((view) => {
                if(!isShown(view))return;
                const box: Box | null = getLayoutBox(view),
                    pageBox: Box | null = box && this.area.stageToPage(box);
                if(pageBox)boxes.push(pageBox);
            }));
        }

        while(this.allBoxes.length < boxes.length) {
            const box: HTMLDivElement = createBox("ui-editor-box is-outline");
            this.layer.prepend(box);
            this.allBoxes.push(box);
        }
        this.allBoxes.forEach((element, index) => {
            const box: Box | undefined = boxes[index];
            element.style.display = box ? "block" : "none";
            if(box)setBoxStyle(element, box);
        });
    }

    /** Puts a box over an element; returns its box in page pixels. */
    private drawElement(element: HTMLDivElement, target: EditorElement | null): Box | null {
        const box: Box | null = target && isShown(target.view) ? getLayoutBox(target.view) : null,
            pageBox: Box | null = box && this.area.stageToPage(box);
        element.style.display = pageBox ? "block" : "none";
        if(pageBox)setBoxStyle(element, pageBox);
        return pageBox;
    }

    private drawLabel(pageBox: Box | null): void {
        const selected: EditorElement | null = this.state.getSelected(),
            box: Box | null = selected ? getLayoutBox(selected.view) : null;
        if(!pageBox || !selected || !box) {
            this.selectedLabel.style.display = "none";
            return;
        }
        const data = selected.tree.getData(selected.view),
            name: string = data?.id ? `#${data.id}` : data?.type ?? "",
            text: string = `${name}  ${Math.round(box.width)}×${Math.round(box.height)}`;
        if(this.selectedLabel.textContent !== text)this.selectedLabel.textContent = text;
        this.selectedLabel.style.display = "block";
        this.selectedLabel.style.left = `${pageBox.x}px`;
        // Above the box, or inside it when there is no room above.
        this.selectedLabel.style.top = `${pageBox.y >= 20 ? pageBox.y - 20 : pageBox.y + 2}px`;
    }
}

function createBox(className: string): HTMLDivElement {
    const box: HTMLDivElement = document.createElement("div");
    box.className = className;
    box.style.display = "none";
    return box;
}

function setBoxStyle(element: HTMLElement, box: Box): void {
    element.style.left = `${box.x}px`;
    element.style.top = `${box.y}px`;
    element.style.width = `${box.width}px`;
    element.style.height = `${box.height}px`;
}
