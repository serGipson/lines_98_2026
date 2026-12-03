import { describe, expect, it } from "vitest";
import { EditCommand, EditHistory } from "./EditHistory";

/** A command that sets state.value, remembering the value before it. */
function setValue(state: { value: number }, value: number, mergeKey?: string): EditCommand {
    const before: number = state.value;
    return {
        label: `Set ${value}`,
        mergeKey,
        apply: () => { state.value = value; },
        revert: () => { state.value = before; }
    };
}

describe("EditHistory", () => {
    it("undoes and redoes in order", () => {
        const state = { value: 0 },
            history: EditHistory = new EditHistory();
        history.run(setValue(state, 1));
        history.run(setValue(state, 2));
        expect(state.value).toBe(2);

        history.undo();
        expect(state.value).toBe(1);
        history.undo();
        expect(state.value).toBe(0);
        expect(history.undo()).toBeNull();

        history.redo();
        expect(state.value).toBe(1);
        expect(history.getRedoLabel()).toBe("Set 2");
    });

    it("forgets the redo steps after a new edit", () => {
        const state = { value: 0 },
            history: EditHistory = new EditHistory();
        history.run(setValue(state, 1));
        history.undo();
        history.run(setValue(state, 5));
        expect(history.redo()).toBeNull();
        expect(history.getUndoLabel()).toBe("Set 5");
    });

    it("merges quick edits with the same key into one step", () => {
        let time: number = 0;
        const state = { value: 0 },
            history: EditHistory = new EditHistory(1000, () => time);
        [1, 2, 3].forEach((value) => {
            time += 100;
            history.run(setValue(state, value, "width"));
        });
        expect(state.value).toBe(3);

        history.undo();
        expect(state.value).toBe(0);
        history.redo();
        expect(state.value).toBe(3);
    });

    it("doesn't merge slow edits, other keys or after breakMerge", () => {
        let time: number = 0;
        const state = { value: 0 },
            history: EditHistory = new EditHistory(1000, () => time);
        history.run(setValue(state, 1, "width"));
        time += 5000;
        history.run(setValue(state, 2, "width"));
        history.run(setValue(state, 3, "height"));
        history.breakMerge();
        history.run(setValue(state, 4, "height"));

        history.undo();
        expect(state.value).toBe(3);
        history.undo();
        expect(state.value).toBe(2);
        history.undo();
        expect(state.value).toBe(1);
    });

    it("doesn't merge into a step that was undone and redone", () => {
        const state = { value: 0 },
            history: EditHistory = new EditHistory(1000, () => 0);
        history.run(setValue(state, 1, "width"));
        history.undo();
        history.redo();
        history.run(setValue(state, 2, "width"));
        history.undo();
        expect(state.value).toBe(1);
    });
});
