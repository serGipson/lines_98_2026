/** One change that can be undone. */
export interface EditCommand {
    /** Shown in the Undo / Redo tooltips: "Change width". */
    label: string;
    apply(): void;
    revert(): void;
    /**
     * Edits with the same key that come quickly one after another become one step
     * (arrow-key steps, dragging the color picker): one undo takes all of them back.
     */
    mergeKey?: string;
}

interface HistoryEntry {
    command: EditCommand;
    time: number;
    mergeable: boolean;
}

/** Undo / redo stacks of edit commands. */
export class EditHistory {
    private readonly undoStack: Array<HistoryEntry> = [];
    private redoStack: Array<HistoryEntry> = [];
    private readonly mergeWindow: number;
    private readonly now: () => number;

    constructor(mergeWindow: number = 1500, now: () => number = () => Date.now()) {
        this.mergeWindow = mergeWindow;
        this.now = now;
    }

    /** Applies a command and remembers it. */
    public run(command: EditCommand): void {
        command.apply();
        this.redoStack = [];

        const time: number = this.now(),
            top: HistoryEntry | undefined = this.undoStack[this.undoStack.length - 1];
        if(top && top.mergeable && command.mergeKey && top.command.mergeKey === command.mergeKey
            && time - top.time <= this.mergeWindow) {
            // Keep the first revert (the value before the series) and the latest apply.
            top.command = { ...command, revert: top.command.revert };
            top.time = time;
            return;
        }
        this.undoStack.push({ command, time, mergeable: true });
    }

    /** The next edit starts a new step even if it has the same merge key. */
    public breakMerge(): void {
        const top: HistoryEntry | undefined = this.undoStack[this.undoStack.length - 1];
        if(top)top.mergeable = false;
    }

    public undo(): EditCommand | null {
        const entry: HistoryEntry | undefined = this.undoStack.pop();
        if(!entry)return null;
        entry.command.revert();
        entry.mergeable = false;
        this.redoStack.push(entry);
        return entry.command;
    }

    public redo(): EditCommand | null {
        const entry: HistoryEntry | undefined = this.redoStack.pop();
        if(!entry)return null;
        entry.command.apply();
        entry.mergeable = false;
        this.undoStack.push(entry);
        return entry.command;
    }

    public getUndoLabel(): string | null {
        return this.undoStack[this.undoStack.length - 1]?.command.label ?? null;
    }

    public getRedoLabel(): string | null {
        return this.redoStack[this.redoStack.length - 1]?.command.label ?? null;
    }
}
