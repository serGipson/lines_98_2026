/** Names of layout files: infoPanel -> src/ts/view/layouts/infoPanel.json. */

/** Letters, digits, "_" and "-"; starts with a letter (the dev server checks the same). */
const NAME_PATTERN: RegExp = /^[A-Za-z][A-Za-z0-9_-]*$/;

/**
 * Why a name can't be used for a new layout file, or null when it can.
 * Names differ only in letter case count as the same: on macOS and Windows they are one file.
 */
export function checkNewLayoutName(name: string, taken: Iterable<string>): string | null {
    if(!name)return "Type a name";
    if(!NAME_PATTERN.test(name))return "Letters, digits, _ and - only, starting with a letter";
    const lower: string = name.toLowerCase();
    for(const existing of taken) {
        if(existing.toLowerCase() === lower)return `${existing}.json already exists`;
    }
    return null;
}
