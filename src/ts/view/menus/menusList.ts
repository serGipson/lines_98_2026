import AchivesWindow from "./AchivesWindow";
import AuthWindow from "./AuthWindow";
import LeaderBoardWindow from "./leaderboard/LeaderboardWindow";
import { LevelMenu } from "./LevelMenu";
import { LoseWindow } from "./LoseWindow";
import { MainMenu } from "./MainMenu";
import { OpenNewMechanicWindow } from "./OpenNewMechanicWindow";
import { ReceiveWindow } from "./ReceiveWindow";
import { RestartWindow } from "./RestartWindow";
import { SettingsWindow } from "./SettingsWindow";

export const MAIN_MENUS_CONTAINER_NAME: string = "main_menus_container";
export const MIDDLE_MENUS_CONTAINER_NAME: string = "middle_menus_container";
export const TOP_MENUS_CONTAINER_NAME: string = "top_menus_container";

export const MAIN_MENU_NAME: string = "main_menu";
export const LEVEL_MENU_NAME: string = "level_menu";

export const LOSE_WINDOW_NAME: string = "lose_window";
export const LEADERBOARD_WINDOW_NAME: string = "leaderboard_window";
export const ACHIVES_WINDOW_NAME: string = "achives_window";
export const RESTART_WINDOW_NAME: string = "restart_window";

export const SETTINGS_MENU_NAME: string = "settings_menu";
export const RECEIVE_WINDOW_NAME: string = "receive_window";
export const COLLECT_MASTERY_WINDOW_NAME: string = "collect_mastery_window";
export const AUTH_WINDOW_NAME: string = "auth_window";
export const OPEN_NEW_MECHANIC_WINDOW_NAME: string = "open_new_mechanic_window";
export const ADS_PAUSE_WINDOW_NAME: string = "ads_pause_window";

export const MENUS_CONTAINERS_STACK: Array<string> = [MAIN_MENUS_CONTAINER_NAME, MIDDLE_MENUS_CONTAINER_NAME, TOP_MENUS_CONTAINER_NAME];

export const MENUS_CONTAINERS_MASK: {
    [CONTAINER_NAME: string]: {
        [MENU_NAME: string]: any;
    };
} = {
    [MAIN_MENUS_CONTAINER_NAME]: {
        [MAIN_MENU_NAME]: MainMenu,
        [LEVEL_MENU_NAME]: LevelMenu
    },
    [MIDDLE_MENUS_CONTAINER_NAME]: {
        [LOSE_WINDOW_NAME]: LoseWindow,
        [LEADERBOARD_WINDOW_NAME]: LeaderBoardWindow,
        [ACHIVES_WINDOW_NAME]: AchivesWindow,
        [RESTART_WINDOW_NAME]: RestartWindow
    },
    [TOP_MENUS_CONTAINER_NAME]: {
        [SETTINGS_MENU_NAME]: SettingsWindow,
        [RECEIVE_WINDOW_NAME]: ReceiveWindow,
        [AUTH_WINDOW_NAME]: AuthWindow,
        [OPEN_NEW_MECHANIC_WINDOW_NAME]: OpenNewMechanicWindow,
    },
};