/**
 * The UI editor's page (editor.html, dev only): its layout and a frame with the game.
 * The frame is a real window of the chosen screen size, so the game sees that size everywhere
 * (window size, resize events, media queries). The editor itself starts inside the frame,
 * with the game's own modules, and puts its panels into this page (see editorHost.ts).
 */
import "./editor.css";

const root: HTMLDivElement = document.createElement("div"),
    area: HTMLDivElement = document.createElement("div"),
    frame: HTMLIFrameElement = document.createElement("iframe");

root.className = "ui-editor";
area.className = "ui-editor-stage";
frame.className = "ui-editor-frame";
frame.title = "Game";
// Sized and zoomed by the editor (StageArea) once it starts inside.
frame.style.visibility = "hidden";
frame.src = `./index.html?editor${window.location.hash}`;

area.append(frame);
root.append(area);
document.body.append(root);
