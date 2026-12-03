import { LevelMenu } from "./LevelMenu";

export const MAIN_MENUS_CONTAINER_NAME: string = "main_menus_container";
export const MIDDLE_MENUS_CONTAINER_NAME: string = "middle_menus_container";
export const TOP_MENUS_CONTAINER_NAME: string = "top_menus_container";

export const LEVEL_MENU_NAME: string = "level_menu";

export const MENUS_CONTAINERS_STACK: Array<string> = [MAIN_MENUS_CONTAINER_NAME, MIDDLE_MENUS_CONTAINER_NAME, TOP_MENUS_CONTAINER_NAME];

export const MENUS_CONTAINERS_MASK: {
    [CONTAINER_NAME: string]: {
        [MENU_NAME: string]: any;
    };
} = {
    [MAIN_MENUS_CONTAINER_NAME]: {
        [LEVEL_MENU_NAME]: LevelMenu
    },
    [MIDDLE_MENUS_CONTAINER_NAME]: {},
    [TOP_MENUS_CONTAINER_NAME]: {}
};
