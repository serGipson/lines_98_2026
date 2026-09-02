import { Container, Graphics } from "pixi.js-legacy";
import UiContainer from "../ui/adaptive/UiContainer";
import { IconButton } from "../ui/buttons/IconButton";
import { lazyLoadLoader } from "../lazyLoaders";
import { mainField } from "./core/mainField";
import { BoosterButtonData, TabButtonData } from "../interfaces";
import { TabBar } from "../ui/buttons/TabBar";
import { ACHIVES_WINDOW_NAME, MAIN_MENU_NAME, menus, SHOP_WINDOW_NAME } from "./menus/menus";
import { BoosterButton } from "../ui/buttons/BoosterButton";
import { AUTO_COLLECT_ITEM_ID, EXTRA_BUBBLES_ITEM_ID, HINT_ITEM_ID } from "./shop/shop_items";
import { AUTO_COLLECT_STORAGE_KEY, EXTRA_BUBBLES_STORAGE_KEY, HINT_STORAGE_KEY } from "./storages/storage";
import { achives } from "./achives";
import { getFreeCoinsLogic } from "./menus/shop/FreeCoinsItem";
import { ACHIVES_MECHANIC_KEY, AUTO_COLLECT_MECHANIC_KEY, EXTRA_BUBBLES_MECHANIC_KEY, mechanics, SHOP_MECHANIC_KEY, TIPS_MECHANIC_KEY } from "./mechanics";

const BOOSTERS_BUTTONS_DATA: Array<BoosterButtonData> = [
    {
        storageKey: EXTRA_BUBBLES_STORAGE_KEY,
        itemId: EXTRA_BUBBLES_ITEM_ID,
        mechanicKey: EXTRA_BUBBLES_MECHANIC_KEY,
        callback: () => {
            return mainField.extraBubles();
        },
        icon: {
            texture: "ui",
            frame: "plus_booster"
        }
    },
    {
        storageKey: HINT_STORAGE_KEY,
        itemId: HINT_ITEM_ID,
        mechanicKey: TIPS_MECHANIC_KEY,
        callback: () => {
            return mainField.hint();
        },
        icon: {
            texture: "ui",
            frame: "telescope_booster"
        }
    },
    {
        storageKey: AUTO_COLLECT_STORAGE_KEY,
        itemId: AUTO_COLLECT_ITEM_ID,
        mechanicKey: AUTO_COLLECT_MECHANIC_KEY,
        callback: () => {
            return mainField.collectGroup();
        },
        icon: {
            texture: "ui",
            frame: "magnet_booster"
        }
    }
];

const TABS_DATA: Array<TabButtonData> = [
    {
        key: "shop",
        callback: () => {
            menus.open(SHOP_WINDOW_NAME);
        },
        icon: {
            texture: "ui",
            frame: "shop_icon"
        },
        isMark: () => {
            return getFreeCoinsLogic().isReady();
        },
        isAvailable: () => {
            return mechanics.isAvailable(SHOP_MECHANIC_KEY);
        }
    },
    {
        key: "home",
        callback: () => {
            menus.open(MAIN_MENU_NAME);
        },
        icon: {
            texture: "ui",
            frame: "home_icon",
            scale: {x: 1.1, y: 1.1},
            anchor: {x: .5, y: .95}
        }
    },
    {
        key: "achives",
        callback: () => {
            menus.open(ACHIVES_WINDOW_NAME);
        },
        icon: {
            texture: "ui",
            frame: "star",
            scale: {x: -1.25, y: 1.25},
            anchor: {x: .565, y: 1.2}
        },
        isMark: () => {
            return achives.hasNotReceivedAchives();
        },
        isAvailable: () => {
            return mechanics.isAvailable(ACHIVES_MECHANIC_KEY);
        }
    }
];

export class BottomPanel extends UiContainer {
    private back: Graphics = new Graphics();

    private levelPanelContainer: Container = new Container();
    private menuPanelContainer: Container = new Container();

    private tabs: TabBar = new TabBar();

    private buttons: Array<BoosterButton> = [];

    constructor() {
        super();
        this.menuPanelContainer.addChild(this.tabs);
        this.levelPanelContainer.addChild(this.back);
        this.addChild(this.levelPanelContainer, this.menuPanelContainer);
        this.create();
        this.switchToMenuPanel();
    }

    public update(): void {
        this.tabs.update();
    }

    public switchToLevelPanel(): void {
        this.levelPanelContainer.visible = true;
        this.menuPanelContainer.visible = false;

        this.buttons.forEach((button: BoosterButton) => {
            button.update();
        });
    }

    public switchToMenuPanel(): void {
        this.levelPanelContainer.visible = false;
        this.menuPanelContainer.visible = true;
    }

    private async create(): Promise<void> {
        await lazyLoadLoader.get();
        this.createTabs();
        this.createButtons();
    }

    private createTabs(): void {
        this.tabs.addTab(...TABS_DATA.map((data: TabButtonData) => {
            return {
                ...data,
                callback: () => {
                    this.tabs.selectTab("home");
                    data.callback();
                }
            }
        }));
        this.tabs.selectTab("home");
    }

    private async createButtons(): Promise<void> {
        BOOSTERS_BUTTONS_DATA.forEach((data: BoosterButtonData) => {
            const button: BoosterButton = new BoosterButton(data.storageKey, data.itemId, data.mechanicKey);
            button.setIcon(data.icon);
            button.setCallback(data.callback);
            this.buttons.push(button);
            this.levelPanelContainer.addChild(button);
        });

        this.layoutButtons();
    }

    public getBoosterButton(mechanicKey: string): BoosterButton | undefined {
        return this.buttons.find((button: BoosterButton) => button.getMechanicKey() === mechanicKey);
    }

    private redrawBack(): void {
        if(!this.back)return;

        const l: number = 0,//2,
            w: number = this.getWidth() + l,
            h: number = this.getHeight() + l * 2;

        this.back.clear();
        this.back.beginFill(0, 0);//(0xC27C4F, 1);
        this.back.lineStyle(l, 0xFFCC5F, 1);
        this.back.drawRect(-l * .5, l * .5, w, h);
    }

    public resize(): void {
        this.redrawBack();
        this.layoutButtons();
        this.layoutTabs();
    }

    private layoutTabs(): void {
        this.tabs?.setSize(this.getWidth(), this.getHeight());            
    }

    public layoutButtons(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            count: number = this.buttons.length,
            buttonSize: number = Math.min(fullWidth * .2, (fullWidth * .8) / count, fullHeight * .7),
            xc: number = fullWidth * .5,
            dx: number = buttonSize * 1.3,
            x0: number = xc - dx * (count - 1) * .5,
            y: number = fullHeight * .5;

        this.buttons.forEach((button: IconButton, index: number) => {
            button.setSize(buttonSize);
            button.position.set(x0 + dx * index, y);
        });
    }
};

export const bottomPanel = new BottomPanel();