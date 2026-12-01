import { Size } from "../../../interfaces";
import { loader } from "../../../logic/loader";
import { Button } from "./Button";

export class PlayButton extends Button {
    protected maxContextSizeFactor: Size = {
        w: .75,
        h: .6
    };
    
    constructor() {
        super();
        
        loader.loadResources(["ui"]).then(() => {
            this.back.setAnchor(.5, .455);
            this.setTexture("ui", "play_button");
        });
    }
};