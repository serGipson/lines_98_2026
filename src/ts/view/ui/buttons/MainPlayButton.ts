import { localization } from "../../../logic/localization";
import { PlayButton } from "./PlayButton";

export class MainPlayButton extends PlayButton {
    constructor() {
        super();
        this.setTexture("ui", "play_button");
        this.text.setText(localization.get("play").toUpperCase());
    }

    public updateText(): void {
        this.setText(localization.get("level").toUpperCase() + " " + this.getLevelNumber());
    }

    public getLevelNumber(): number {
        return 0;
    }
};