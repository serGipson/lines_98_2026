import adapter from "../../../adapter";
import { bottomPanel } from "../bottomPanel";
import { mainField } from "../core/mainField";
import { LEVEL_STORAGE_KEY, storage } from "../storages/storage";
import { topPanel } from "../topPanel";
import { Menu } from "./Menu";

export class LevelMenu extends Menu {
    public create(): Promise<any> {
        this.addChild(mainField);
        return super.create();
    }

    public active(): void {
        topPanel.switchToLevelPanel();
        bottomPanel.switchToLevelPanel();
        if(storage.get(LEVEL_STORAGE_KEY) === 0) {
            topPanel.hideExtra();
        }
    }

    public open(byClick: boolean = false): Promise<void> {
        adapter.gameplayStart();

        mainField.show();

        super.open();

        return mainField.startOrContinue(byClick);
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