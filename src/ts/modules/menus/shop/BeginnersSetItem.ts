import { IS_USED_BEGINNERS_SET_STORAGE_KEY, storage } from "../../storages/storage";
import { localization } from "../../localization";
import { DefaultSetItem } from "./DefaultSetItem";
import { menus, SHOP_WINDOW_NAME } from "../menus";

export class BeginnersSetItem extends DefaultSetItem {
    public buy(): Promise<any> {
        return super.buy()
            .then(() => {
                console.log("buy beginners set");
                storage.set(IS_USED_BEGINNERS_SET_STORAGE_KEY, 1);
                storage.save();
                menus.get(SHOP_WINDOW_NAME)?.updateShop();
            });
    }

    protected initTitle(): void {
        super.initTitle();
        this.title.setText(localization.get("beginners_set"));
    }
}
