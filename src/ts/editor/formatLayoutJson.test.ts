import { describe, expect, it } from "vitest";
import gameScreenText from "../view/layouts/gameScreen.json?raw";
import { formatLayoutJson } from "./formatLayoutJson";

describe("formatLayoutJson", () => {
    it("writes a hand-written layout file back unchanged", () => {
        expect(formatLayoutJson(JSON.parse(gameScreenText))).toBe(gameScreenText);
    });

    it("keeps short flat objects on one line", () => {
        expect(formatLayoutJson({ props: { icon: "ui/plus", iconRotation: 45 } })).toBe(
            "{\n    \"props\": { \"icon\": \"ui/plus\", \"iconRotation\": 45 }\n}\n"
        );
    });

    it("breaks long or nested objects into lines", () => {
        const long = { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: "2.5%", paddingRight: "2.5%" };
        expect(formatLayoutJson(long).split("\n").length).toBe(8);
        expect(formatLayoutJson({ children: [{ type: "rect" }] })).toBe(
            "{\n    \"children\": [\n        { \"type\": \"rect\" }\n    ]\n}\n"
        );
    });

    it("leaves out removed (undefined) values", () => {
        expect(formatLayoutJson({ type: "rect", id: undefined })).toBe("{ \"type\": \"rect\" }\n");
    });

    it("writes empty objects and arrays compactly", () => {
        expect(formatLayoutJson({ layout: {}, children: [] })).toBe("{\n    \"layout\": {},\n    \"children\": []\n}\n");
    });
});
