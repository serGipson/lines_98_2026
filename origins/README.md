# origins

Original (source) game assets. [AssetPack](https://pixijs.io/assetpack/) builds them into
`src/res/` (git-ignored) together with `src/res/manifest.json` for PixiJS `Assets`.
It runs automatically on `npm run dev` (and rebuilds on every change here) and `npm run build`;
`npm run assets` runs it on its own. Settings: `scripts/assetpack/config.js`.

## Layout

Folder names carry AssetPack tags in braces:

```
origins/
  main{m}/              bundle "main"   — everything inside is loaded together
    ui{tps}/            spritesheet "ui" — every image inside becomes a frame
    sounds/click.mp3    sound "click"
    dark_gradient.png   image "dark_gradient"
  music{m}/loop.mp3     bundle "music"
  logo{m}/logo_en.png   bundle "logo"  (localized: code loads `logo_<lang>`)
  static/               NOT processed: copied to the site root as is
    images/icon.png     -> ./images/icon.png  (index.html, css and other fixed urls)
```

Common tags: `{m}` bundle, `{tps}` spritesheet, `{nc}` no compression, `{fix}` / `{nomip}` no
resolution variants, `{jpg}` jpg spritesheet. Files and folders starting with `.` are ignored.

What AssetPack does: packs spritesheets, compresses images (palette png + webp; the browser gets
webp when it supports it), copies sounds as they are, adds content hashes to file names, and only
rebuilds what changed (cache in `.assetpack/`).

## In code

Names are the file / folder names without tags and extensions. After every build the list of all
names is written to `src/ts/generated/resources.ts`, so names are autocompleted and a missing
resource fails `npm run typecheck`:

```ts
await loader.loadBundle("main");                 // or loader.loadResourcesPackage("first")
new Sprite(loader.getTexture("ui", "close"));    // spritesheet frame
new Sprite(loader.getTexture("dark_gradient"));  // single image
sound.play({ key: "click" });                    // sound from a loaded bundle
```

Packages (`json/config.json` → `resources.packages`) are named groups of bundles, e.g. `first`
is loaded before the game starts. Names must be unique across all bundles; on a clash AssetPack
keeps only the long name (`main/ui`).
