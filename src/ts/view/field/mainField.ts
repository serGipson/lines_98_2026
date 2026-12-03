import { SECOND } from "../../constants";
import { setPromisesTimer } from "../../helpingFunctiouns";
import { loader } from "../../logic/loader";
import { storage } from "../../logic/storages/storage";
import { LEVEL_PROGRESS_STORAGE_KEY } from "../../logic/storages/storageItems";
import { Field } from "./Field";
import { InfoPanel } from "./InfoPanel";
import { FieldData } from "../../logic/field/interfaces";
import { lazyLoadStartResources } from "../../lazyLoaders";
import { screens } from "../../ui/screens";
import { ConfirmScreen } from "../screens/ConfirmScreen";
import { SettingsResult, SettingsScreen } from "../screens/SettingsScreen";
import { GameOverScreen } from "../screens/GameOverScreen";
import { ScoreResult, submitScore } from "../../logic/score";
import { flags } from "../../logic/flags";
import { ads } from "../../logic/ads";

export class MainField extends Field {
    private infoPanel: InfoPanel = new InfoPanel();
    private running: boolean = false;
    /** Set by restart(): the game that just ended was dropped, not finished. */
    private restarting: boolean = false;

    constructor() {
        super();
        this.subInit();
    }

    private subInit(): void {
        this.addChild(this.infoPanel);

        this.setChangeCallback((data: FieldData) => {
            storage.set(LEVEL_PROGRESS_STORAGE_KEY, data);
            storage.localSave();
        });

        lazyLoadStartResources.get()
            .then(() => {
                this.infoPanel.init({
                    backStepCallback: () => {
                        this.backStep();
                    },
                    cancelCallback: () => {
                        this.instantEnd();
                    },
                    settingsCallback: () => {
                        this.openSettings();
                    }
                });
            });
    }

    /** Plays games one after another: a game, its game over screen, the next game. Runs once. */
    public async run(): Promise<void> {
        if(this.running)return;
        this.running = true;
        for(;;) {
            await this.start();
            if(this.restarting) {
                this.restarting = false;
                continue;
            }
            await this.showGameOver(this.logicalField.getScore());
        }
    }

    private async showGameOver(score: number): Promise<void> {
        const result: ScoreResult = submitScore(score);
        await screens.open(GameOverScreen, { score, ...result });
        if(flags.getBoolean("ads_after_level"))await ads.showFullscreen().catch(() => {});
    }

    public start(saveData?: FieldData): Promise<void> {
        const promise: Promise<void> = super.start(getSaveData() || undefined)
            .then(() => {
                storage.set(LEVEL_PROGRESS_STORAGE_KEY, {});
                storage.localSave();
            });

        this.updateInfoPanel();

        return promise;
    }

    public informAboutChanges(): void {
        super.informAboutChanges();
        this.updateInfoPanel();
    }

    public updateInfoPanel(): void {
        this.infoPanel.setNextBallsTypes(this.logicalField.getNextBallsTypes());
    }

    public resize(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            infoPanelHeight: number = Math.min(fullHeight * .1, 100, fullWidth * .2),
            fieldSize: number = Math.min(fullWidth, fullHeight);//

        this.visualField.setSize(fieldSize);
        this.visualField.position.set(0, (fullHeight - fieldSize) * .5);
        this.infoPanel.setSize(fullWidth, infoPanelHeight);
    }

    protected end(): void {
        if(!this.startPromiseCallbacks)return;
        setPromisesTimer(SECOND)
        .then(() => {
            super.end();
        });
    }

    private instantEnd(): void {
        super.end();
    }

    private async openSettings(): Promise<void> {
        const result: SettingsResult = await screens.open(SettingsScreen);
        if(result !== "restart")return;
        const confirmed: boolean = await screens.open(ConfirmScreen, {
            messageKey: "restart_confirm_message",
            confirmKey: "restart",
            confirmIcon: "ui/refresh"
        });
        if(confirmed)this.restart();
    }

    /** Drops the current game (and its save); run() starts a new one without the game over screen. */
    public restart(): void {
        storage.set(LEVEL_PROGRESS_STORAGE_KEY, {});
        storage.localSave();
        this.restarting = true;
        // Ends the running game now, not after end()'s delay.
        super.end();
    }
};

export const mainField: MainField = new MainField();

function getSaveData(): FieldData | null {
    const save: any = storage.get(LEVEL_PROGRESS_STORAGE_KEY);
    if(!save?.matrix)return null;
    return save;
    return {
        matrix: [
            [1,2,3,4,2,6,7,8,9],
            [9,8,7,6,2,4,3,2,-9],
            [1,2,3,4,5,6,7,8,9],
            [9,8,7,6,5,4,3,2,9],
            [1,2,3,4,4,6,7,8,9],
            [9,8,7,6,5,4,3,2,9],
            [1,2,3,4,5,6,7,8,2],
            [9,8,7,6,5,4,3,2,2],
            [1,2,3,4,5,6,7,8,2]
        ],
        score: 0,
        history: []
    };
};