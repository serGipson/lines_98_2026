import { createElement, hostDocument } from "./editorHost";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg" as const;

/** Line icons of the editor's panels: 24×24, drawn with the text's color. */
const ICON_PATHS = {
    /** A sheet with a plus: a new layout file. */
    newFile: ["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5", "M12 11v6", "M9 14h6"],
    /** An open folder: open a layout file. */
    openFile: ["M4 20a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v2", "M4 20l2.6-8.4A2 2 0 0 1 8.5 10H21a1 1 0 0 1 1 1.3L19.6 19a1.5 1.5 0 0 1-1.4 1H4"],
    /** A diamond (the mark of components) with a plus: a new component. */
    newComponent: ["M12 2.5 21.5 12 12 21.5 2.5 12z", "M12 8.5v7", "M8.5 12h7"],
    /** A diamond in a diamond: open a component. */
    openComponent: ["M12 2.5 21.5 12 12 21.5 2.5 12z", "M12 8.5 15.5 12 12 15.5 8.5 12z"],
    /** A box with a plus: add an element. */
    addElement: ["M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z", "M12 8v8", "M8 12h8"],

    // The inspector's sections.
    /** Points right; turned down while its section is open. */
    chevron: ["M9 6l6 6-6 6"],
    /** A diamond: the mark of components. */
    component: ["M12 2.5 21.5 12 12 21.5 2.5 12z"],
    /** A box in corner marks: the computed box. */
    box: ["M3 8V3h5", "M16 3h5v5", "M21 16v5h-5", "M8 21H3v-5", "M8 8h8v8H8z"],
    /** Arrows apart: size. */
    size: ["M15 3h6v6", "M9 21H3v-6", "M21 3l-7 7", "M3 21l7-7"],
    /** Three rows: how children are laid out. */
    children: ["M4 4h16v4H4z", "M4 10h16v4H4z", "M4 16h16v4H4z"],
    /** A small box inside a big one: the element in its parent. */
    inTheParent: ["M3 3h18v18H3z", "M10 10h7v7h-7z"],
    /** Arrows into a frame: padding. */
    padding: ["M3 3h18v18H3z", "M7 12h4", "M9 10l2 2-2 2", "M17 12h-4", "M15 10l-2 2 2 2"],
    /** Arrows out of a box: margin. */
    margin: ["M9 6h6v12H9z", "M6 12H2", "M4 10l-2 2 2 2", "M18 12h4", "M20 10l2 2-2 2"],
    /** A crosshair: position. */
    position: ["M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16z", "M12 1v5", "M12 18v5", "M1 12h5", "M18 12h5"],
    /** A picture: how an image fits. */
    content: ["M3 5h18v14H3z", "M3 17l5-5 4 4 3-3 6 6", "M15 8.5a1.5 1.5 0 1 0 .01 0"],
    /** Lines: any other style. */
    otherLayout: ["M4 6h16", "M4 12h16", "M4 18h10"],
    /** Sliders: the component's settings. */
    props: ["M4 7h9", "M17 7h3", "M15 5v4", "M4 17h3", "M11 17h9", "M9 15v4"],
    /** Brackets: the file. */
    source: ["M8 6l-6 6 6 6", "M16 6l6 6-6 6"]
} satisfies Record<string, Array<string>>;

export type IconName = keyof typeof ICON_PATHS;

/** An icon of the shell page (an element of the frame's document would belong to the game's page). */
export function createIcon(name: IconName): SVGSVGElement {
    const icon: SVGSVGElement = hostDocument.createElementNS(SVG_NAMESPACE, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    icon.classList.add("ui-editor-icon");
    ICON_PATHS[name].forEach((data: string) => {
        const path: SVGPathElement = hostDocument.createElementNS(SVG_NAMESPACE, "path");
        path.setAttribute("d", data);
        icon.append(path);
    });
    return icon;
}

/** A button with an icon before its text. */
export function setButtonIcon(button: HTMLButtonElement, icon: IconName, text: string): void {
    button.replaceChildren(createIcon(icon), text);
    button.classList.add("has-icon");
}

/** A select inside a box that shows an icon at its left (an option can't hold one). */
export function wrapSelectWithIcon(select: HTMLSelectElement, icon: IconName): HTMLElement {
    const wrapper: HTMLSpanElement = createElement("span");
    wrapper.className = "ui-editor-icon-select";
    wrapper.append(createIcon(icon), select);
    return wrapper;
}
