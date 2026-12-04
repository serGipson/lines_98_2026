import type { UiNodeData } from "../ui/uiData";

/** Component types meant to hold children (the editor drops and adds elements into them). */
const CONTAINER_TYPES: ReadonlyArray<string> = ["container", "rect", "scroll"];

/**
 * True when elements may be put inside this one: a container type, or anything that already has
 * children. Not an element made from a component: its children are the component's.
 */
export function canHoldChildren(data: UiNodeData): boolean {
    if(data.preset !== undefined)return false;
    return CONTAINER_TYPES.includes(data.type) || !!data.children?.length;
}

/** Where an element sits: its parent's data and its index among the parent's children. */
export interface DataPlace {
    parent: UiNodeData;
    index: number;
}

/** The parent and index of a node inside a tree of data; null for the root or a node not in it. */
export function findPlace(root: UiNodeData, target: UiNodeData): DataPlace | null {
    const children: Array<UiNodeData> = root.children ?? [];
    for(let index = 0; index < children.length; index++) {
        if(children[index] === target)return { parent: root, index };
        const place: DataPlace | null = findPlace(children[index], target);
        if(place)return place;
    }
    return null;
}

/** True when target is node itself or somewhere inside it. */
export function contains(node: UiNodeData, target: UiNodeData): boolean {
    return node === target || !!node.children?.some((child) => contains(child, target));
}

export function collectIds(root: UiNodeData, ids: Set<string> = new Set()): Set<string> {
    if(root.id)ids.add(root.id);
    root.children?.forEach((child) => collectIds(child, ids));
    return ids;
}

/** "button" -> "button1"; "button1" taken -> "button2"; "closeButton3" -> "closeButton4". */
export function uniqueId(base: string, taken: Set<string>): string {
    const stem: string = base.replace(/\d+$/, "") || "element";
    let number: number = 1;
    while(taken.has(`${stem}${number}`))number++;
    return `${stem}${number}`;
}

/** A deep copy whose ids don't clash with the taken ones (they are added to taken). */
export function cloneWithNewIds(node: UiNodeData, taken: Set<string>): UiNodeData {
    const copy: UiNodeData = JSON.parse(JSON.stringify(node));
    const renew = (data: UiNodeData): void => {
        if(data.id) {
            data.id = uniqueId(data.id, taken);
            taken.add(data.id);
        }
        data.children?.forEach(renew);
    };
    renew(copy);
    return copy;
}

export function insertChild(parent: UiNodeData, index: number, child: UiNodeData): void {
    const children: Array<UiNodeData> = parent.children ?? [];
    children.splice(Math.max(0, Math.min(index, children.length)), 0, child);
    parent.children = children;
}

export function removeChild(parent: UiNodeData, index: number): UiNodeData {
    const children: Array<UiNodeData> = parent.children ?? [];
    const [removed] = children.splice(index, 1);
    if(!children.length)delete parent.children;
    return removed;
}
