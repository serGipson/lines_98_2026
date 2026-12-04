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
    addElement: ["M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z", "M12 8v8", "M8 12h8"]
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
