import { CALENDAR_LEADERBOARD_ID } from "../../constants";
import { CALENDAR_LEADERBOARD_WINDOW_NAME, middleMenus } from "../../modules/menus/middleMenus";
import { LeaderboardButton } from "./leaderboardButton";

export class CalendarLeaderboardButton extends LeaderboardButton {
    protected leaderboardId: string = CALENDAR_LEADERBOARD_ID;

    protected openLeaderboard(): void {
        middleMenus.open(CALENDAR_LEADERBOARD_WINDOW_NAME);
    }
};

export const calendarLeaderboardButton: CalendarLeaderboardButton = new CalendarLeaderboardButton();