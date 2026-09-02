import { menus, SHOP_WINDOW_NAME } from "../../modules/menus/menus";
import { MainIconButton } from "./MainIconButton";

export const SHOP_BUTTON_MARK_EVENT: string = "shop_button_mark";
export const SHOP_BUTTON_UNMARK_EVENT: string = "shop_button_unmark";

export class ShopButton extends MainIconButton {
    protected create(): void {
        super.create();
        this.setSprite({
            texture: "ui",
            frame: "shop"
        });

        this.setCallback(() => {
            menus.open(SHOP_WINDOW_NAME);
        });
    }

    public isOpened(): boolean {
        //return this.game.bonuses.isOpened(BONUS_SHOP);
        return true;
    }

    public update(): void {
        this.visible = this.isOpened();
    }
};

export const shopButton: ShopButton = new ShopButton();