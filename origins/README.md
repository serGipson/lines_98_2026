# origins

All original game assets. Edit files only here.

[AssetPack](https://pixijs.io/assetpack/) builds them into `src/res/` (git-ignored, never edit it):
`npm run dev` builds and then rebuilds on every change here, `npm run build` builds before
bundling, `npm run assets` builds on its own. Pipeline code: `scripts/assetpack/`.

## Where things go

The folder layout decides what is built, no special names needed:

```
origins/
  main/                  bundle "main" (every top-level folder is a bundle, loaded as a whole)
    ui/*.png             folder of images  -> spritesheet "ui", frames "close", "coin", ...
    sfx/*.mp3            folder of sounds  -> audio sprite "sfx", clips "click", "win", ...
    dark_gradient.png    single file       -> image "dark_gradient"
  music/loop.mp3         bundle "music", single sound "loop"
  logo/logo_en.png       bundle "logo"; code loads logo_<lang>
  static/                NOT built: copied to the site root as is, for fixed urls
    images/icon.png      -> ./images/icon.png (index.html, css, ...)
```

- A folder inside a bundle must hold only images or only sounds; a mixed folder is not packed
  (its files become single resources, with a warning).
- Names are file / folder names without extensions and must be unique across all bundles.
- Files and folders starting with `.` are ignored.

## What you get

`src/res/` holds the result: packed and compressed images (palette png + webp, the browser gets
webp when it supports it), audio sprites (mp3, 128 kbps), single sounds copied as they are,
content hashes in file names, `manifest.json` for PixiJS `Assets`, and `resources.ts` with the
typed names of everything.

## In code

```ts
await loader.loadBundle("main");                 // or loader.loadResourcesPackage("first")
new Sprite(loader.getTexture("ui", "close"));    // spritesheet frame
new Sprite(loader.getTexture("dark_gradient"));  // single image
sound.play({ key: "click" });                    // clip of an audio sprite or a single sound
```

Names are autocompleted, and a name that doesn't exist fails `npm run typecheck`.
Packages (`src/assets/json/config.json` → `resources.packages`) are named groups of bundles;
`first` is loaded before the game starts.
