import { Menu } from "../../modules/menus/Menu";
import { IconButton } from "./IconButton";

export class CloseMenuButton extends IconButton {
    private menu: Menu;

    constructor(menu?: Menu) {
        super();
        if(menu)this.setMenu(menu);
        this.back.setTexture("ui", "close");
        this.setSize(60);
        this.setCallback(() => {
            this.menu.closeItself();
        });
    }

    public setMenu(menu: Menu): void {
        this.menu = menu;
    }
}