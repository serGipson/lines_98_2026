import adapter from "../../../adapter";
import { mainField } from "../field/mainField";
import { Menu } from "./Menu";

export class LevelMenu extends Menu {
    public create(): Promise<any> {
        this.addChild(mainField);
        return super.create();
    }

    public open(byClick: boolean = false): Promise<void> {
        adapter.gameplayStart();

        mainField.show();

        // start() resolves only when the game is over. The menu must not wait for it:
        // MenusContainer keeps its input-blocking cover until open() resolves,
        // and game.ts waits for the menu before calling adapter.gameReady().
        mainField.start();

        return super.open();
    }

    public close(): Promise<void> {
        adapter.gameplayStop();

        mainField.hide();
        return super.close();
    }

    public resize(): void {
        super.resize();
        this.resizeMainField();
    }

    private resizeMainField(): void {
        if(!mainField)return;
        mainField.setSize(this.getWidth(), this.getHeight());
    }
};