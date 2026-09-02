import { lazyLoadLoader } from "../lazyLoaders";
import { IconButton } from "../ui/buttons/IconButton";
import { loader } from "./loader";
import { menus } from "./menus/menus";

export class CloseTopMenuButton extends IconButton {
    constructor() {
        super();
        this.load();
        this.setCallback(() => {
            menus.closeTopMenu();
        });
    }

    private load(): void {
        lazyLoadLoader.get()
            .then(() => {
                this.setBackgroundTexture(loader.getTexture("ui", "close"));
            });
    }
};

export const closeTopMenuButton: CloseTopMenuButton = new CloseTopMenuButton();