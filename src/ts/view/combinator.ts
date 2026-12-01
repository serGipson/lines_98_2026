import UiContainer from "./ui/adaptive/UiContainer";
import { stage } from "./stage";
import { background } from "./background";
import { menus } from "./menus/menus";
import { MAIN_MENUS_CONTAINER_NAME, TOP_MENUS_CONTAINER_NAME, MIDDLE_MENUS_CONTAINER_NAME } from "./menus/menusList";
import { particles } from "./particles";
import { dragContainer } from "../input/dragContainer";
import { preloader } from "./preloader";
import { MenusContainer } from "./menus/MenusContainer";
import { coverContainer } from "./coverContainer";
import { completedLevelAnimation } from "./completedLevelAnimation";
import { loaderContainer } from "./loaderContainer";
import { notifications } from "./notifications";
import { handInfo } from "./handInfo";
import { pauseScreen } from "./pause";

export class Combinator extends UiContainer {
    public init(): void {
        this.addChild(
            background, 
            menus.getContainer(MAIN_MENUS_CONTAINER_NAME),
            menus.getContainer(MIDDLE_MENUS_CONTAINER_NAME), 
            menus.getContainer(TOP_MENUS_CONTAINER_NAME),
            particles, 
            dragContainer, 
            completedLevelAnimation, 
            loaderContainer, 
            preloader, 
            notifications,
            handInfo,
            coverContainer,
            pauseScreen
        );

        stage.addChild(this);
    }

    public resize(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            topPanelHeight: number = Math.min(fullHeight * .095, fullWidth * .17),
            bottomPanelHeight: number = topPanelHeight * 1.16,
            padding: number = stage.getMainPadding(),
            mainMenus: MenusContainer | null = menus.getContainer(MAIN_MENUS_CONTAINER_NAME),
            middleMenus: MenusContainer | null = menus.getContainer(MIDDLE_MENUS_CONTAINER_NAME);

        const panelHeiht: number = fullHeight * .5,
            panelWidth: number = Math.min((fullWidth - padding * 2) * .2, 90),
            panelY: number = (fullHeight - panelHeiht) * .5;

        mainMenus?.setSize(fullWidth, fullHeight - bottomPanelHeight - topPanelHeight);
        mainMenus?.position.set(0, topPanelHeight);

        middleMenus?.setSize(fullWidth, fullHeight - topPanelHeight);
        middleMenus?.position.set(0, topPanelHeight);

        [
            dragContainer,
            preloader,
            particles,
            menus.getContainer(TOP_MENUS_CONTAINER_NAME),
            completedLevelAnimation,
            loaderContainer,
            coverContainer,
            handInfo,
            pauseScreen
        ].forEach((element: any) => element.setSize(fullWidth, fullHeight));

        background.setSize(fullWidth, fullHeight - bottomPanelHeight);
        background.position.set(0, fullHeight - bottomPanelHeight);

        notifications.setSize(fullWidth * .8);
        notifications.position.set(fullWidth * .1, topPanelHeight);
    }
};

export const combinator: Combinator = new Combinator();