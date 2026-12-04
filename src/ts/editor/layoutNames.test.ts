import { describe, expect, it } from "vitest";
import { checkNewLayoutName } from "./layoutNames";

describe("checkNewLayoutName", () => {
    const taken: Array<string> = ["infoPanel", "gameplayScreen"];

    it("accepts a free name", () => {
        expect(checkNewLayoutName("shopScreen", taken)).toBeNull();
        expect(checkNewLayoutName("shop_screen-2", taken)).toBeNull();
    });

    it("refuses a name that is taken, whatever the letter case", () => {
        expect(checkNewLayoutName("infoPanel", taken)).toBe("infoPanel.json already exists");
        expect(checkNewLayoutName("InfoPanel", taken)).toBe("infoPanel.json already exists");
    });

    it("refuses empty names, folders, extensions and names not starting with a letter", () => {
        expect(checkNewLayoutName("", taken)).toBe("Type a name");
        ["../hack", "a/b", "shop.json", "2shop", "_shop", "shop screen"].forEach((name) => {
            expect(checkNewLayoutName(name, taken)).toMatch(/^Letters, digits/);
        });
    });
});
