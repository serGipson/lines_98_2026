import { Container, Graphics } from "pixi.js-legacy";
import UiContainer from "../ui/adaptive/UiContainer";
import UiText from "../ui/adaptive/UiText";
import { localization } from "./localization";
import { ProgressBar } from "./core/Progressbar";
import { stage } from "./stage";
import { IconButton } from "../ui/buttons/IconButton";
import { menus, SETTINGS_MENU_NAME } from "./menus/menus";
import { heartsPanel } from "./heartsPanel";
import { coinsPanel } from "./coinsPanel";
import { stepsCounter } from "./stepsCounter";
import { pixiBuilder } from "./pixiBuilder";
import { Point } from "../interfaces";
import { closeTopMenuButton } from "./closeTopMenuButton";
import { title } from "./title";
import { achivesCounter } from "./achivesCounter";
import { extraCoinsPanel } from "./extraCoinsPanel";
import { sound } from "./sound";
import { loader } from "./loader";

const settingsButton: IconButton = new IconButton();

export class TopPanel extends UiContainer {
    private back: Graphics = new Graphics();

    private levelNum: UiText = new UiText();
    private progressBar: ProgressBar = new ProgressBar();

    private levelPanelContainer: Container = new Container();
    private titleContainer: Container = new Container();
    private mainContainer: Container = new Container();

    private containers: Array<Container> = [this.levelPanelContainer, this.titleContainer, this.mainContainer];

    private extra: Array<UiContainer> = [settingsButton, achivesCounter, extraCoinsPanel];

    constructor() {
        super();
        this.levelNum.setAnchor(.5);
        this.mainContainer.addChild(heartsPanel, coinsPanel);
        this.titleContainer.addChild(title, closeTopMenuButton);
        this.levelPanelContainer.addChild(stepsCounter, this.progressBar, this.levelNum);
        this.addChild(this.back, this.levelPanelContainer, ...this.containers, ...this.extra);
        this.back.visible = false;

        this.switchToMainPanel();

        this.init();
    }

    public hideExtra(): void {
        this.showExtra(null);
    }

    public showSettingsButton(): void {
        this.showExtra(settingsButton);
    }

    public showAchivesCounter(): void {
        this.showExtra(achivesCounter);
    }

    public showExtraCoinsPanel(): void {
        this.showExtra(extraCoinsPanel);
    }

    public showExtra(target: UiContainer | null): void {
        this.extra.forEach((extra: UiContainer) => {
            if(extra === target)extra.show();
            else extra.hide();
        });
    }

    public async init(): Promise<void> {
        await loader.loadResourcesPackage("first");

        heartsPanel.init();
        coinsPanel.init();

        extraCoinsPanel.init();

        achivesCounter.setAnchor(1);
        extraCoinsPanel.setAnchor(1, .5);

        settingsButton.setIcon({
            texture: "ui",
            frame: "setting_icon"
        });

        settingsButton.setCallback(() => {
            menus.open(SETTINGS_MENU_NAME);
        });

        this.resize();
    }

    public switchToLevelPanel(): void {
        this.chooseContainer(this.levelPanelContainer);
        this.showSettingsButton();
    }

    public switchToMainPanel(): void {
        this.chooseContainer(this.mainContainer);

        heartsPanel.update();
        coinsPanel.update();

        this.showSettingsButton();
    }

    public switchToTitlePanel(str: string = ""): void {
        this.chooseContainer(this.titleContainer);
        if(str)title.set(str);

        this.showSettingsButton();
    }

    private chooseContainer(container: Container): void {
        this.containers.forEach(c => c.visible = false);
        container.visible = true;
    }

    public setLevelNum(levelNum: number): void {
        this.levelNum.setText(localization.get("level") + " " + levelNum);
    }

    public setProgressValue(value: number): void {
        this.progressBar.setValue(value);
    }

    public addProgressValue(value: number): void {
        sound.play({ key: "progress" });
        this.progressBar.addValue(value);
    }

    public setProgressTarget(target: number): void {
        this.progressBar.setTarget(target);
    }

    public resize(): void {
        this.redrawBack();
        this.layout();
    }

    public getProgressBarPosition(): Point {
        return pixiBuilder.getWorldPosition(this.progressBar);
    }

    private redrawBack(): void {
        if(!this.back)return;

        const w: number = this.getWidth(),
            h: number = this.getHeight();

        this.back.clear();
        this.back.beginFill(0xffffff, .5);
        this.back.drawRect(0, 0, w, h);
    }

    private layout(): void {
        this.layoutLevelPanel();
        this.layoutMenuPanel();
        this.layoutExtra();
        this.layoutTitlePanel();
    }

    private layoutLevelPanel(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            xc: number = fullWidth * .5,
            yc: number = fullHeight * .5,
            padding: number = stage.getMainPadding(),
            width: number = fullWidth - padding * 2,
            areaHeight: number = fullHeight * .8,
            dy: number = (fullHeight - areaHeight) * .5,
            centerWidth: number = fullWidth * .3;

        this.levelNum.setSize(centerWidth, areaHeight * .4);
        this.levelNum.position.set(xc, yc - areaHeight * .25);

        this.progressBar.setSize(centerWidth, areaHeight * .4);
        this.progressBar.position.set(xc, yc + areaHeight * .25);

        stepsCounter.setSize(centerWidth, areaHeight);
        stepsCounter.position.set(padding, dy);
    }

    private layoutMenuPanel(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            padding: number = stage.getMainPadding(),
            verticalPadding: number = fullHeight * .1,
            areaWidth: number = fullWidth - padding * 2,
            width: number = areaWidth * .38,
            height: number = fullHeight - verticalPadding * 2,
            yc: number = fullHeight * .5;

        heartsPanel.setSize(width, height);
        heartsPanel.position.set(padding, yc);

        coinsPanel.setSize(width, height);
        coinsPanel.position.set(padding + width * 1.07, yc);
    }

    private layoutTitlePanel(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            padding: number = stage.getMainPadding(),
            width: number = fullWidth - padding * 2,
            titleWidth: number = width * .6,
            titleHeight: number = fullHeight * .8,
            closeButtonSize: number = Math.min(width * .15, fullHeight * .75);

        title.setSize(titleWidth, titleHeight);
        title.position.set(fullWidth * .5, fullHeight * .5);

        closeTopMenuButton.setSize(closeButtonSize);
        closeTopMenuButton.position.set(padding + closeButtonSize * .5, fullHeight * .5);
    }

    private layoutExtra(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            padding: number = stage.getMainPadding(),
            maxWidth: number = fullWidth * .25,
            maxHeight: number = fullHeight,
            buttonSize: number = Math.min(maxWidth, maxHeight * .8),
            yc: number = fullHeight * .5,
            x1: number = fullWidth - padding;

        achivesCounter.setSize(maxWidth, maxHeight);
        achivesCounter.position.set(x1 - maxWidth * .5, yc);

        extraCoinsPanel.setSize(maxWidth, maxHeight);
        extraCoinsPanel.position.set(x1 - maxWidth, yc);

        settingsButton.setSize(buttonSize);
        settingsButton.position.set(fullWidth - buttonSize * .5 - padding, yc);
    }
};

export const topPanel = new TopPanel();