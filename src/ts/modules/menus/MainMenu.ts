import { leaderboardButton } from "../../ui/buttons/leaderboardButton";
import { MainPlayButton } from "../../ui/buttons/MainPlayButton";
import { piggyButton } from "../../ui/buttons/piggyButton";
import { bottomPanel } from "../bottomPanel";
import { ScoreBubble } from "../core/ScoreBubble";
import { leftPanel } from "../leftPanel";
import { lifesLogic } from "../lifesLogic";
import { rightPanel } from "../rightPanel";
import { topPanel } from "../topPanel";
import { Menu } from "./Menu";
import { LEVEL_MENU_NAME, menus } from "./menus";
import { checkLifes } from "./noLifes";

export class MainMenu extends Menu {
    private mainPlayButton: MainPlayButton;
    private scoreBubble: ScoreBubble = new ScoreBubble();

    public open(): Promise<void> {
        return super.open();
    }

    public active(): void {
        topPanel.switchToMainPanel();
        bottomPanel.switchToMenuPanel();
        this.scoreBubble.showActualScore();
        this.mainPlayButton.updateText();

        leftPanel.show();
        rightPanel.show();

        piggyButton.update();
        leaderboardButton.update();

        bottomPanel.update();
    }

    protected create(): Promise<void> {
        return this.scoreBubble.init()
            .then(() => {
                this.addChild(this.scoreBubble);
                this.mainPlayButton = new MainPlayButton();
                this.mainPlayButton.setCallback(() => {
                    checkLifes().then(() => {
                        menus.open(LEVEL_MENU_NAME, true);
                    })
                    .catch(() => {
                        
                    });
                });
                this.mainPlayButton.updateText();
                this.addChild(this.mainPlayButton);
                this.resize();
            });
    }

    public resize(): void {
        if(!this.scoreBubble)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            bubbleSize: number = Math.min(fullWidth * .55, fullHeight * .45),
            xc: number = fullWidth * .5,
            yc: number = fullHeight * .5;

        this.scoreBubble.setSize(bubbleSize);
        this.scoreBubble.position.set(xc, yc);

        if(!this.mainPlayButton)return;
        this.mainPlayButton.setSize(bubbleSize, bubbleSize * .3);
        this.mainPlayButton.position.set(xc, fullHeight - bubbleSize * .35);
    }

    public close(): Promise<any> {
        leftPanel.hide();
        rightPanel.hide();
        return super.close();
    }
};