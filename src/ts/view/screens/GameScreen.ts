import adapter from "../../../adapter";
import { GAME_LAYER, Screen } from "../../ui/screens";
import type { UiComponent, UiComponentFactory } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { mainField } from "../field/mainField";
import gameScreenUi from "../layouts/gameScreen.json";

/** The playing field with the free space above and below it (see layouts/gameScreen.json). Never closes. */
export class GameScreen extends Screen {
    public static readonly layer: string = GAME_LAYER;
    protected readonly name: string = "gameScreen";
    protected readonly data: UiNodeData = gameScreenUi as UiNodeData;

    protected components(): Record<string, UiComponent | UiComponentFactory> {
        return {
            field: () => {
                // The field draws from its top-left corner, so that is where layout puts it.
                mainField.setAnchor(0);
                return mainField;
            }
        };
    }

    protected onOpen(): void {
        adapter.gameplayStart();
        mainField.show();
        // run() plays game after game and never ends, so nothing waits for it.
        mainField.run();
    }

    protected onClosed(): void {
        adapter.gameplayStop();
        mainField.hide();
    }

    /** The field is there at once, under the loading screen. */
    protected async animateIn(): Promise<void> {
    }
}
