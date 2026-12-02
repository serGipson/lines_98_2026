import { Size } from "../../../interfaces";
import { loader } from "../../../logic/loader";
import { Button } from "./Button";

export class PlayButton extends Button {
    protected maxContextSizeFactor: Size = {
        width: .75,
        height: .6
    };
    
    constructor() {
        super();
        
        loader.loadResources(["ui"]).then(() => {
            this.back.setAnchor(.5, .455);
            this.setTexture("ui", "play_button");
        });
    }
};