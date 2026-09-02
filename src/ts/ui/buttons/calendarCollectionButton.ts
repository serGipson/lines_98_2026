import { calendar } from "../../modules/calendar/calendar";
import { CALENDAR_COLLECTION_WINDOW_NAME, middleMenus } from "../../modules/menus/middleMenus";
import { CollectionButton } from "./collectionButton";

export class CalendarCollectionButton extends CollectionButton {
    protected create(): void {
        super.create();
        this.setCallback(() => {
            middleMenus.open(CALENDAR_COLLECTION_WINDOW_NAME);
        });
    }

    public updateCount(): void {
        const count: number = calendar.getCompletedMonthsCount();
        this.info.setText(count > 0 ? String(count) : "");
    }
}

export const calendarCollectionButton: CalendarCollectionButton = new CalendarCollectionButton();