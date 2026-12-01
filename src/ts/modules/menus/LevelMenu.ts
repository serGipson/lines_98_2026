import adapter from "../../../adapter";
import { mainField } from "../core/mainField";
import { Menu } from "./Menu";

export class LevelMenu extends Menu {
    public create(): Promise<any> {
        this.addChild(mainField);
        return super.create();
    }

    public open(byClick: boolean = false): Promise<void> {
        adapter.gameplayStart();

        mainField.show();

        super.open();

        return mainField.start();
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