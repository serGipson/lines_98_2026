# UI from data

A screen or a panel is described as a JSON tree and built with `buildUi()`.
Layout is done by [@pixi/layout](https://layout.pixijs.io/) (flexbox, the same rules as CSS),
so there is no `resize()` math: sizes in `%`, `gap`, `min`/`max`, alignment.

```ts
import panelUi from "../layouts/myPanel.json";

const ui = buildUi(panelUi as UiNodeData, {
    // Views used only by this panel (any UiContainer works).
    nextBalls: () => this.ballsInfo
});
ui.get<IconButton>("settingsButton").setCallback(() => menus.open(SETTINGS_MENU_NAME));
this.addChild(ui.root);

// In the owner's resize(): the size the percentages are counted from.
ui.setSize(this.getWidth(), this.getHeight());
```

Example: `src/ts/view/layouts/infoPanel.json` (used by `field/InfoPanel.ts`).

## Element

| Field      | Meaning                                                          |
|------------|------------------------------------------------------------------|
| `id`       | Name the code finds the element by: `ui.get("id")`               |
| `type`     | Component, see below                                             |
| `layout`   | @pixi/layout styles                                              |
| `props`    | Settings of the component                                        |
| `children` | Nested elements                                                  |

## Components

| Type         | props                                                          |
|--------------|----------------------------------------------------------------|
| `container`  | —                                                              |
| `sprite`     | `texture` (`"ui/frame"` or `"image"`); use `"objectFit": "contain"` |
| `rect`       | `color` (`"#000000"`), `alpha`                                 |
| `text`       | `text` or `textKey` (localization), `style`, `maxFontSize`     |
| `button`     | `text`/`textKey`, `texture`, `icon`; height is width / 2.5     |
| `iconButton` | `icon`, `iconRotation` (degrees), `background`                 |

Add a component for every tree with `registerUiComponent(type, factory)`
(uiComponents.ts) or for one tree with the second argument of `buildUi()`.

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

## Rules

- Build trees after `stage.init()`: layout loads Yoga during the renderer init.
- Views of the old adaptive system (`UiContainer`, `UiSprite`) get their box through
  `setSize()` and are placed by their anchor; don't set their `position` yourself.
- `layout` is a property of every PixiJS `Container` now: don't name methods `layout()`.
