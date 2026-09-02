import { millisecondsToString } from "../helpingFunctiouns";
import UiText from "./adaptive/UiText";

export class UiTimer extends UiText {
    public set(time: number): void {;
        this.setText(millisecondsToString(time));
    }
};