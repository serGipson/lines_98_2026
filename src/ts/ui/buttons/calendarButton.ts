import { CALENDAR_OPEN_AFTER_LEVEL } from "../../constants";
import { localization } from "../../modules/localization";
import { CALENDAR_MENU_NAME, menus } from "../../modules/menus/menus";
import { NOTIFICATION_WINDOW_NAME, topMenus } from "../../modules/menus/topMenus";
import { LEVEL_STORAGE_KEY, storage } from "../../modules/storages/storage";
import { MainIconButton } from "./MainIconButton";

export const SHOP_BUTTON_MARK_EVENT: string = "shop_button_mark";
export const SHOP_BUTTON_UNMARK_EVENT: string = "shop_button_unmark";

export class CalendarButton extends MainIconButton {
    protected create(): void {
        super.create();
        this.setSprite({
            texture: "ui",
            frame: "calendar"
        });

        this.setCallback(() => {
            if(this.isOpened()) {
                this.openCalendar();
            } else {
                this.openNotification();
            }
        });
    }

    private openCalendar(): void {
        menus.open(CALENDAR_MENU_NAME);
    }

    private openNotification(): void {
        topMenus.open(NOTIFICATION_WINDOW_NAME, {
            text: localization.get("calendar_open_after_level").replace("$", String(CALENDAR_OPEN_AFTER_LEVEL))
        });
    }

    public isOpened(): boolean {
        return isCalendarOpened();
    }
};

export const calendarButton: CalendarButton = new CalendarButton();

export function isCalendarOpened(): boolean {
    return storage.get(LEVEL_STORAGE_KEY) >= CALENDAR_OPEN_AFTER_LEVEL;
};