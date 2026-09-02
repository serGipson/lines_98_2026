import { TabButtonData } from "../../interfaces";
import UiContainer from "../adaptive/UiContainer";
import { TabButton } from "./TabButton";

export class TabBar extends UiContainer {
    private tabs: Array<TabButton> = [];

    public update(): void {
        this.tabs.forEach((tab: TabButton) => {
            tab.update();
        });
    }

    public addTab(...tabs: Array<TabButtonData>): void {
        tabs.forEach((data: TabButtonData) => {
            const tab: TabButton = new TabButton({
                ...data,
                callback: () => {
                    this.selectTab(data.key);
                    data.callback();
                }
            });
            this.addChild(tab);
            this.tabs.push(tab);
        });

        this.layoutTabs();
    }

    public selectTab(key: string): void {
        const tab: TabButton | undefined = this.getTab(key);
        if(!tab)return;
        this.unselectAllTabs();
        tab.select();
    }

    public getSelectedTabKey(): string {
        return this.getSelectedTab()?.getKey() || "";
    }

    private getSelectedTab(): TabButton | undefined {
        return this.tabs.find((tab: TabButton) => tab.isSelected());
    }

    private getTab(key: string): TabButton | undefined {
        return this.tabs.find((tab: TabButton) => tab.getKey() === key);
    }

    private unselectAllTabs(): void {
        this.tabs.forEach((tab: TabButton) => {
            tab.unselect();
        });
    }

    public resize(): void {
        this.layoutTabs();
    }

    public layoutTabs(): void {
        if(!this.tabs.length)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            count: number = this.tabs.length,
            buttonWidth: number = fullWidth / count,
            buttonHeight: number = fullHeight,
            dx: number = buttonWidth,
            x0: number = 0,
            dy: number = 0,
            y0: number = 0;

        this.tabs.forEach((tab: TabButton, index: number) => {
            tab.setSize(buttonWidth, buttonHeight);
            tab.position.set(x0 + dx * index, y0 + dy * index);
        });
    }
};