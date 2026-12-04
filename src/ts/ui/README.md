# UI from data

A screen or a panel is described as a JSON tree and built with `buildUi()`.
Layout is done by [@pixi/layout](https://layout.pixijs.io/) (flexbox, the same rules as CSS),
so there is no `resize()` math: sizes in `%`, `gap`, `min`/`max`, alignment.

```ts
import panelUi from "../layouts/myPanel.json";

const ui = buildUi(panelUi as UiNodeData, {
    name: "myPanel", // the file name in src/ts/view/layouts
    // Views used only by this panel; sizeFromLayout() hands a view its box (resizeTo).
    components: { nextBalls: () => sizeFromLayout(this.nextBalls) }
});
ui.get<UiButton>("settingsButton").setCallback(() => screens.open(SettingsScreen));
this.addChild(ui.root);

// In the owner's resizeTo(width, height): the size the percentages are counted from.
ui.setSize(width, height);
```

Example: `src/ts/view/layouts/gameplayScreen.json` (used by `screens/GameplayScreen.ts`).

One layout can hold another: build the inner tree yourself and give its root as a component of
the outer one. `mainScreen.json` has the element `{ "type": "gameplayScreen" }`, and `MainScreen`
passes `components: { gameplayScreen: () => gameplay.build() }`. The inner tree is a tree of its
own (its own file, its own ids, its own entry in the editor); the outer element's `layout` places
it (size, position), the inner root's `layout` arranges its children.

## Element

| Field      | Meaning                                                          |
|------------|------------------------------------------------------------------|
| `id`       | Name the code finds the element by: `ui.get("id")`               |
| `type`     | Component, see below                                             |
| `preset`   | Component (preset) it is made from, see "Components (presets)"   |
| `layout`   | @pixi/layout styles                                              |
| `props`    | Settings of the component                                        |
| `children` | Nested elements                                                  |

## Components

| Type         | props                                                          |
|--------------|----------------------------------------------------------------|
| `container`  | —                                                              |
| `sprite`     | `texture` (`"ui/frame"` or `"image"`); use `"objectFit": "contain"` |
| `rect`       | `color`, `alpha`, `radius`, `borderColor`, `borderWidth`; can hold children, so it is also a panel |
| `scroll`     | — ; children scroll (drag, wheel) when they don't fit; needs `"overflow": "scroll"` and a size (in a column give it `"flexGrow": 1, "flexBasis": 0`) |
| `label`      | `text`/`textKey`, `style`, `wrap` (break lines at the box width), `align`; plain PixiJS text, shrinks to fit; `"objectPosition": "center"` centers it |
| `button`     | `text`/`textKey`, `icon`, `iconRotation` (degrees), `color`, `textColor`, `radius`, `maxFontSize`, `texture`; fills its box (`widgets/UiButton.ts`) |

A round icon button is the component `iconButton` (`presets/iconButton.json`: a `button` with the
`ui/icon_btn_back` texture, square): `{ "type": "button", "preset": "iconButton", "props": { "icon": "ui/arrow" } }`.

Add a component for every tree with `registerUiComponent(type, factory)`
(uiComponents.ts) or for one tree with `components` in the options of `buildUi()`.

## Components (presets)

An element many places share, like a component in Figma: one file per component in
`src/ts/view/layouts/presets/<name>.json` with `type`, `layout`, `props` and `children`.

```json
{ "id": "closeButton", "type": "button", "preset": "closeButton" }
```

The element is built with the component's layout and props, then its own on top, key by key:
`"layout": { "top": 8 }` moves only this one. Its children always come from the component
(an element made from a component has no `children` of its own). Change the component and
every element made from it changes. The element's `type` must be the component's type, and a
component may not contain itself (at any depth). The game registers the files in
`view/setupUi.ts` (`registerUiPresets`, `uiPresets.ts`).

The code finds a component's children by the element's id and theirs:
`ui.get("settingsPanel.closeButton")` for the child `closeButton` of the element
`settingsPanel`. Children of an element without an id can't be found by id.

## Screens and windows

A screen is a class plus a layout file (`screens.ts`). `screens.open()` resolves when the
screen closes, with what it passed to `close()`; opening a screen that is already open waits
for it to close, so requests queue up. Example: `view/screens/ReceiveScreen.ts`.

```ts
export class ConfirmScreen extends Screen<{ question: string }, boolean> {
    public static readonly layer = POPUPS_LAYER;   // GAME_LAYER < WINDOWS_LAYER < POPUPS_LAYER
    protected readonly name = "confirmScreen";     // view/layouts/confirmScreen.json
    protected readonly data = confirmScreenUi as UiNodeData;

    protected onCreate(): void {                   // once, after the tree is built
        this.ui.get<UiButton>("yesButton").setCallback(() => this.close(true));
        this.ui.get<UiButton>("noButton").setCallback(() => this.close(false));
    }

    protected onOpen(props: { question: string }): void {
        this.ui.get<Text>("question").text = props.question;
    }
}

if(await screens.open(ConfirmScreen, { question: "Restart?" }))restart();
```

- Elements with ids `backdrop` and `panel` get the standard animation (backdrop fades,
  panel pops). For your own, override `animateIn()` / `animateOut()`.
- The screen takes every click in its area; only the topmost open screen reacts.
- Animations: `tween(target, values, { duration, delay, ease, onUpdate })`,
  `sequence(target, steps)` and `wait(ms)` from `tween.ts` (the whole game uses them; there is
  no CreateJS any more). They stop while the game is paused. A tween resolves with `true` when it
  played to the end and `false` when `tweens.stop(target)` or a newer tween of the same field cut it. Scale around the middle with
  `"transformOrigin": "center"` in the element's layout; `position` and `scale` you set
  are added on top of what layout computes.

### Overlays

Layouts that stay on the stage and are only shown or hidden, with nothing to wait for:
the pause screen, the input cover, the loader, the preloader, the background
(`view/overlays/`, `view/pause.ts`, `view/preloader.ts`, `view/background.ts`).

```ts
export class PauseOverlay extends Overlay {
    protected readonly name = "pauseOverlay";      // view/layouts/pauseOverlay.json
    protected readonly data = pauseOverlayUi as UiNodeData;
}

stage.addChild(pauseOverlay.view);                 // view/layers.ts keeps the order of the layers
pauseOverlay.show();
```

- Hooks: `onCreate()` once, `onShow()` / `onHide()` on every change.
- While shown it takes every click that misses its elements (`blocksInput = false` to let them through).

## Layout cheat sheet

```json
"layout": {
    "flexDirection": "row",            // row | column
    "justifyContent": "space-between", // along the direction: flex-start | center | flex-end | space-between | space-around | space-evenly
    "alignItems": "center",            // across the direction: flex-start | center | flex-end | stretch
    "gap": 10,
    "padding": "5%",                   // also paddingLeft, paddingTop, ...
    "width": "15%", "height": 80,      // px or % of the parent
    "maxWidth": 90, "minHeight": 40,
    "aspectRatio": 1,
    "flexGrow": 1,                     // take the free space
    "position": "absolute", "left": 0, "bottom": 0
}
```

## Editor

`npm run dev`, then open http://localhost:8000/editor.html (`/?editor` goes there too).
Dev builds only: production builds have neither the page nor the editor's code.

- The game runs in a frame of the chosen screen size: a real window of that size for it, with
  the page's background around the canvas, resize events and media queries. The editor's code
  runs inside that frame (the game's own modules) and puts its panels into the page around it
  (`editor/editorHost.ts`, `editor/shell.ts`). After a code change Vite reloads only the frame.
- Screen presets in the toolbar set the frame's size; big screens are zoomed out.
  In "Fit the area" drag the handles on the window's right and bottom edges (or its corner)
  to resize it like a browser window; the size is shown while dragging and kept after a reload.
  A double click on a handle (or choosing "Fit the area" again) fills the area.
- Select mode (S): hover and click elements on the canvas or in the list.
- Inspector: id, layout styles (grouped, with hints on the names) and props change live.
  The blocks start folded: a click on a title unfolds it (Alt: every block), and which are
  open is kept for every element and after a reload. A folded title counts the values set in
  it (violet: only from the component). Empty field = not set. In number fields ↑/↓ step by 1 (Shift 10, Alt 0.1) and keep `%`.
- Save (Ctrl+S / Cmd+S) writes `src/ts/view/layouts/<name>.json` in the same hand-written
  format, so git diffs show only what changed; the page isn't reloaded. Closing the page
  with unsaved changes asks first.
- "Add element" in the element list adds a component: into the selected container, otherwise right
  after the selected element. New elements get a free id (`button1`) and the component's
  `defaults` (size, props).
- Drag rows in the list: upper / lower part of a row puts the element before / after it,
  the middle of a container puts it inside. Alt+↑/↓ moves the selected element among its siblings.
- Cmd+D duplicates (with new ids), Delete / Backspace removes. Undo / Redo: Cmd+Z, Cmd+Shift+Z
  (or the toolbar buttons); arrow-key steps on one field are one undo step.
- Texture props have a picker (▦) with every loaded texture; a path that isn't among them
  (a typo, or a frame missing from the atlas) is marked.
- Removing an element only takes it out of the tree: undo brings back the same object, with
  the callbacks the code had set. Elements added in the editor get their callbacks from the
  code after Save and a reload (the code finds them by id).
- Components: an element made from a component shows "◆ name" in the list and in the
  inspector. Its empty fields show the component's values in violet; what it sets goes on
  top, ↺ goes back to the component. Its children are listed dimmed and are read-only there.
  "Detach" copies the component's values and children into the element. "Make component"
  turns an element (with its children) into a new component (the name is checked like a file
  name; the code then finds the children as `element.child`). "Add element" lists "Built-in" types
  and "Components".
- Component workspace: "New" next to "Open component…" makes a new one, "Open component…" (or "Open" in the
  inspector) shows one alone instead of the game, in an area on a checkerboard. Set the area
  (roughly the box the component gets in a screen) in the toolbar fields or drag its handles;
  a double click on a handle resets it. Edit it like a screen: add elements and other
  components, Save writes `presets/<name>.json`, and every element made from it changes.
  "Used by" lists the elements made from it in the open screens. "← Game" goes back; the
  open component and its area are kept after a reload.
- Play mode (P): clicks go to the game. All boxes (B) outlines every element. Esc deselects.
- Only trees built with `buildUi()` show up; pass `name` so the editor knows their file.
- A component shows its props in the inspector when it declares them (`props` in
  `UiComponent`) and changes live when it has `update()`; others apply after a reload.

## Rules

- Build trees after `stage.init()`: layout loads Yoga during the renderer init.
- `src/ts/ui` doesn't import the game. Textures (`"ui/close"`) and texts (`textKey`) come
  from `configureUi()` (`uiResources.ts`); the game calls it in `view/setupUi.ts`.
- A view that draws its own content for a given size (the field, the next balls) has
  `resizeTo(width, height)`; wrap it in `sizeFromLayout()` in its component factory and
  draw from (0, 0). Don't use PixiJS `setSize()` for that: it scales the container.
- `layout` is a property of every PixiJS `Container` now: don't name methods `layout()`.
