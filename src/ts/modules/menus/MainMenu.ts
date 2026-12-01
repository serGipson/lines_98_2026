import { leaderboardButton } from "../../ui/buttons/leaderboardButton";
import { MainPlayButton } from "../../ui/buttons/MainPlayButton";
import { Menu } from "./Menu";
import { menus } from "./menus";
import { LEVEL_MENU_NAME } from "./menusList";

export class MainMenu extends Menu {
    private mainPlayButton: MainPlayButton;

    public active(): void {
        this.mainPlayButton.updateText();
        //piggyButton.update();
        //leaderboardButton.update();
    }

    protected async create(): Promise<void> {
        this.mainPlayButton = new MainPlayButton();
        this.mainPlayButton.setCallback(() => {
            menus.open(LEVEL_MENU_NAME, true);
        });
        this.mainPlayButton.updateText();
        this.addChild(this.mainPlayButton);
        this.resize();
    }

    public resize(): void {
        if(!this.mainPlayButton)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            bubbleSize: number = Math.min(fullWidth * .55, fullHeight * .45),
            xc: number = fullWidth * .5;

        if(!this.mainPlayButton)return;
        this.mainPlayButton.setSize(bubbleSize, bubbleSize * .3);
        this.mainPlayButton.position.set(xc, fullHeight - bubbleSize * .35);
    }
};