# origins

All original game files: art, sounds, game config, texts, fonts. Edit files only here.

[AssetPack](https://pixijs.io/assetpack/) builds them into `src/res/` (git-ignored, never edit it):
`npm run dev` builds and then rebuilds on every change here, `npm run build` builds before
bundling, `npm run assets` builds on its own. Pipeline code: `scripts/assetpack/`.

## Where things go

Folders are sorted by type; inside a type, a subfolder is packed into one sprite:

```
origins/
  images/
    logo_en.png        image "logo_en"
    ui/*.png           spritesheet "ui", frames "close", "coin", ...
  sounds/
    loop.mp3           sound "loop"
    sfx/*.mp3          audio sprite "sfx", clips "click", "win", ...
  json/
    config.json        game config (packages, languages)
    texts_en.json      localization texts, loaded as texts_<lang>
  fonts/
    main.ttf           web font, family "main"
  static/              NOT built: copied to the site root as is, for fixed urls
    images/icon.png    -> ./images/icon.png (index.html, css, ...)
```

- A sprite folder must hold only files of its type (only images / only sounds).
- Names are file / folder names without extensions. The same name may be used by different
  types (`images/main/` and `sounds/main/`); loading `main` then loads both.
- Files and folders starting with `.` are ignored.

## When things load: packages

`json/config.json` → `resources.packages` lists resource names per package:

```json
"packages": {
    "first": ["main", "ui", "sfx", "dark_gradient"],
    "shop":  ["shop", "logo_${lang}", ">first"]
}
```

`first` is loaded before the game starts (plus `texts_<lang>`). `${lang}` is the current language,
`>name` includes another package. Moving a resource to another loading stage is a config edit,
not a file move. The build fails when a package names a resource that doesn't exist.

## What you get

`src/res/` mirrors these folders: packed and compressed images (palette png + webp, the browser
gets webp when it supports it), audio sprites (mp3, 128 kbps), single sounds copied as they are,
minified json, woff2 fonts, content hashes in all file names, `manifest.json` for PixiJS `Assets`
and `resources.ts` with the typed names of everything.

## In code

```ts
await loader.loadResourcesPackage("shop");       // or loader.loadResources(["ui", "sfx"])
new Sprite(loader.getTexture("ui", "close"));    // spritesheet frame
new Sprite(loader.getTexture("dark_gradient"));  // single image
sound.play({ key: "click" });                    // clip of an audio sprite or a single sound
loader.getJson("config");
```

Names are autocompleted, and a name that doesn't exist fails `npm run typecheck`.
