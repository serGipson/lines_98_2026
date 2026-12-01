import { getBetween } from "../../helpingFunctiouns";
import ProgressBar from "./ProgressBar";

export class TargetableProgressBar extends ProgressBar {
    private target: number = 1;

    public setValue(v: number = 0): void {
        this.value = getBetween(v, 0, this.getTarget());
        this.updateValue();
    }

    public setTarget(target: number): void {
        this.target = target;
        this.updateValue();
    }

    public getTarget(): number {
        return this.target;
    }

    protected getProgress(): number {
        return this.getValue() / this.getTarget();
    }

    protected matchText(): string {
        return this.getValue() + "/" + this.getTarget();
    }
};