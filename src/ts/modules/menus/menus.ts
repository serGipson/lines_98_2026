import { handInfo } from "../handInfo";
import AchivesWindow from "./AchivesWindow";
import AdsPauseWindow from "./AdsPauseWindow";
import AuthWindow from "./AuthWindow";
import { BuyLifesOfferWindow } from "./BuyLifesOfferWindow";
import { CollectMasteryWindow } from "./CollectMasteryWindow";
import { ContinueOfferWindow } from "./ContinueOfferWindow";
import LeaderBoardWindow from "./leaderboard/LeaderboardWindow";
import { LevelMenu } from "./LevelMenu";
import { LoseWindow } from "./LoseWindow";
import { MainMenu } from "./MainMenu";
import { Menu } from "./Menu";
import { MenusContainer } from "./MenusContainer";
import { OpenNewMechanicWindow } from "./OpenNewMechanicWindow";
import { PiggyWindow } from "./piggy/PiggyWidow";
import { ReceiveWindow } from "./ReceiveWindow";
import { RestartWindow } from "./RestartWindow";
import { SettingsWindow } from "./SettingsWindow";
import ShopWindow from "./shop/ShopWindow";
import { WinWindow } from "./WinWindow";

export const MAIN_MENUS_CONTAINER_NAME: string = "main_menus_container";
export const MIDDLE_MENUS_CONTAINER_NAME: string = "middle_menus_container";
export const TOP_MENUS_CONTAINER_NAME: string = "top_menus_container";

export const MAIN_MENU_NAME: string = "main_menu";
export const LEVEL_MENU_NAME: string = "level_menu";

export const WIN_WINDOW_NAME: string = "win_window";
export const LOSE_WINDOW_NAME: string = "lose_window";
export const SHOP_WINDOW_NAME: string = "shop_window";
export const LEADERBOARD_WINDOW_NAME: string = "leaderboard_window";
export const PIGGY_WINDOW_NAME: string = "piggy_window";
export const ACHIVES_WINDOW_NAME: string = "achives_window";
export const CONTINUE_OFFER_WINDOW_NAME: string = "continue_offer_window";
export const BUY_LIFES_OFFER_WINDOW_NAME: string = "buy_lifes_offer_window";
export const RESTART_WINDOW_NAME: string = "restart_window";

export const SETTINGS_MENU_NAME: string = "settings_menu";
export const RECEIVE_WINDOW_NAME: string = "receive_window";
export const COLLECT_MASTERY_WINDOW_NAME: string = "collect_mastery_window";
export const AUTH_WINDOW_NAME: string = "auth_window";
export const OPEN_NEW_MECHANIC_WINDOW_NAME: string = "open_new_mechanic_window";
export const ADS_PAUSE_WINDOW_NAME: string = "ads_pause_window";

const STACK: Array<string> = [MAIN_MENUS_CONTAINER_NAME, MIDDLE_MENUS_CONTAINER_NAME, TOP_MENUS_CONTAINER_NAME];

const MASK: {
    [CONTAINER_NAME: string]: {
        [MENU_NAME: string]: any;
    };
} = {
    [MAIN_MENUS_CONTAINER_NAME]: {
        [MAIN_MENU_NAME]: MainMenu,
        [LEVEL_MENU_NAME]: LevelMenu
    },
    [MIDDLE_MENUS_CONTAINER_NAME]: {
        [WIN_WINDOW_NAME]: WinWindow,
        [LOSE_WINDOW_NAME]: LoseWindow,
        [SHOP_WINDOW_NAME]: ShopWindow,
        [LEADERBOARD_WINDOW_NAME]: LeaderBoardWindow,
        [PIGGY_WINDOW_NAME]: PiggyWindow,
        [ACHIVES_WINDOW_NAME]: AchivesWindow,
        [CONTINUE_OFFER_WINDOW_NAME]: ContinueOfferWindow,
        [BUY_LIFES_OFFER_WINDOW_NAME]: BuyLifesOfferWindow,
        [RESTART_WINDOW_NAME]: RestartWindow
    },
    [TOP_MENUS_CONTAINER_NAME]: {
        [SETTINGS_MENU_NAME]: SettingsWindow,
        [RECEIVE_WINDOW_NAME]: ReceiveWindow,
        [COLLECT_MASTERY_WINDOW_NAME]: CollectMasteryWindow,
        [AUTH_WINDOW_NAME]: AuthWindow,
        [OPEN_NEW_MECHANIC_WINDOW_NAME]: OpenNewMechanicWindow,
        [ADS_PAUSE_WINDOW_NAME]: AdsPauseWindow
    },
};

class Menus {
    constructor() {

    }

    private containers: Record<string, MenusContainer> = {};

    public addContainer(containerName: string): void {
        const container: MenusContainer = new MenusContainer();
        this.containers[containerName] = container;
    }

    public addMenu(containerName: string, menuName: string, menu: Menu): void {
        if(!this.getContainer(containerName))this.addContainer(containerName);
        this.containers[containerName].addMenu(menuName, menu);
    }

    public getContainer(containerName: string): MenusContainer {
        return this.containers[containerName];
    }

    public getAllContainers(): Record<string, MenusContainer> {
        return { ...this.containers };
    }

    public open(menuName: string, ...args: Array<any>): Promise<any> {
        if(menuName !== LEVEL_MENU_NAME)handInfo.hide();

        return this.getContainerByMenuName(menuName).open(menuName, ...args);
    }

    public close(menuName: string, ...args: Array<any>): Promise<any> {
        return this.getContainerByMenuName(menuName).close(menuName, ...args)
            .finally(() => {
                this.getTopMenu()?.active();
            });
    }

    public get(menuName: string): any {
        return this.getContainerByMenuName(menuName).get(menuName);
    }

    public createMenu(menuName: string): Promise<any> {
        return this.getContainerByMenuName(menuName).createMenu(menuName);
    }

    public isOpen(menuName: string): boolean {
        return this.getContainerByMenuName(menuName).isOpen(menuName);
    }

    public getTopMenu(): Menu | undefined {
        const stack: Array<string> = STACK.slice(0).reverse(),
            topContainerName: string = stack.find((containerName: string) => {
                return !!this.getContainer(containerName).getUpMenu();
            }) || "";
        if(!topContainerName)return undefined;
        return this.getContainer(topContainerName)?.getUpMenu();
    }

    public getTopMenuName(): string {
        return this.getTopMenu()?.getKey() || "";
    }

    public closeTopMenu(): Promise<any> {
        return this.close(this.getTopMenuName());
    }

    private getContainerByMenuName(menuName: string): MenusContainer {
        const containerName: string = Object.keys(MASK).find((containerName: string) => {
            return Object.keys(MASK[containerName]).includes(menuName);
        }) || MAIN_MENUS_CONTAINER_NAME;
        return this.getContainer(containerName);
    }
};

const menus: Menus = new Menus();

Object.keys(MASK).forEach((containerName: string) => {
    menus.addContainer(containerName);
    Object.keys(MASK[containerName]).forEach((menuName: string) => {
        menus.addMenu(containerName, menuName, new MASK[containerName][menuName]());
    });
});

export { menus };