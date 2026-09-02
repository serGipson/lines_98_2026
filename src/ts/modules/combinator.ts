import UiContainer from "../ui/adaptive/UiContainer";
import { stage } from "./stage";
import { background } from "./background";
import { menus, MIDDLE_MENUS_CONTAINER_NAME } from "./menus/menus";
import { MAIN_MENUS_CONTAINER_NAME, TOP_MENUS_CONTAINER_NAME } from "./menus/menus";
import { particles } from "./particles";
import { dragContainer } from "./dragContainer";
import { preloader } from "./preloader";
import { topPanel } from "./topPanel";
import { bottomPanel } from "./bottomPanel";
import { MenusContainer } from "./menus/MenusContainer";
import { coverContainer } from "./coverContainer";
import { completedLevelAnimation } from "./completedLevelAnimation";
import { loaderContainer } from "./loaderContainer";
import { notifications } from "./notifications";
import { rightPanel } from "./rightPanel";
import { leftPanel } from "./leftPanel";
import { handInfo } from "./handInfo";
import { pauseScreen } from "./pause";

export class Combinator extends UiContainer {
    public init(): void {
        this.addChild(
            background, 
            menus.getContainer(MAIN_MENUS_CONTAINER_NAME),
            leftPanel,
            rightPanel,
            bottomPanel,
            menus.getContainer(MIDDLE_MENUS_CONTAINER_NAME), 
            topPanel, 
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

        topPanel.setSize(fullWidth, topPanelHeight);

        bottomPanel.setSize(fullWidth, bottomPanelHeight);
        bottomPanel.position.set(0, fullHeight - bottomPanelHeight);

        const panelHeiht: number = fullHeight * .5,
            panelWidth: number = Math.min((fullWidth - padding * 2) * .2, 90),
            panelY: number = (fullHeight - panelHeiht) * .5;

        leftPanel.setSize(panelWidth, panelHeiht);
        leftPanel.position.set(padding, panelY);

        rightPanel.setSize(panelWidth, panelHeiht);
        rightPanel.position.set(fullWidth - padding, panelY);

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