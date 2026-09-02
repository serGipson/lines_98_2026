import adapter from "../../../adapter";
import { MAIN_LEADERBOARD_ID, SECOND } from "../../constants";
import { getNewPromiseObject, setPromisesTimer } from "../../helpingFunctiouns";
import { PromiseObject } from "../../interfaces";
import { lazyStorageLoad } from "../../lazyLoaders";
import UiContainer from "../../ui/adaptive/UiContainer";
import { PraisePanel } from "../../ui/PraisePanel";
import { achives } from "../achives";
import { ads } from "../ads";
import { coins } from "../coins";
import { completedLevelAnimation } from "../completedLevelAnimation";
import { flags } from "../flags";
import { lifesLogic } from "../lifesLogic";
import { loaderContainer } from "../loaderContainer";
import { localization } from "../localization";
import { EXTRA_MOVES_MECHANIC_KEY, mechanics, MOVES_MECHANIC_KEY } from "../mechanics";
import { COLLECT_MASTERY_WINDOW_NAME, CONTINUE_OFFER_WINDOW_NAME, LOSE_WINDOW_NAME, menus, WIN_WINDOW_NAME } from "../menus/menus";
import { checkLifes } from "../menus/noLifes";
import { addPiggyCoins, PIGGY_CAPACITY_FOR_LEVEL } from "../menus/piggy/PiggyWidow";
import { music } from "../music";
import { notifications } from "../notifications";
import { pixiBuilder } from "../pixiBuilder";
import { sound } from "../sound";
import { stepsCounter } from "../stepsCounter";
import { LEVEL_STORAGE_KEY, SCORE_STORAGE_KEY, storage } from "../storages/storage";
import { topPanel } from "../topPanel";
import { adsPause } from "./adsPause";
import { COLLECT_PART_BUILDER_KEY } from "./CollectPart";
import { COINS_PER_LEVEL, EXTRA_BUBBLES_COUNT, MAX_WORDS_COUNT } from "./constants";
import { AUTO_COLLECT_STATS_KEY, Field, HINTS_STATS_KEY, STEPS_STATS_KEY, WRONG_STEP_STATS_KEY } from "./Field";
import { ChangeField, CollectData, LevelData } from "./interfaces";
import { levelsCounter } from "./levelsCounter";
import { levelsLoader } from "./levelsLoader";
import { StatsInterface } from "./Stats";
import { StepsLogic } from "./StepsLogic";

export class MainField extends UiContainer {
    private field: Field = new Field();
    private stepsLogic: StepsLogic = new StepsLogic();
    private praisePanel: PraisePanel = new PraisePanel();

    private lifeIsDeposited: boolean = false;

    constructor() {
        super();
        this.addChild(this.field, this.praisePanel);
        this.hide();
    }

    public extraBubles(): boolean {
        if((this.field.getWordsCount() + EXTRA_BUBBLES_COUNT) > MAX_WORDS_COUNT) {
            notifications.add({
                id: "not_enough_place_for_bubles",
                title: localization.get("not_enough_place"),
                sound: {
                    key: "wrong"
                }
            });
            return false;
        }
        return this.field.extraBubles();
    }

    public hint(): boolean {
        return this.field.hint();
    }

    public collectGroup(): boolean {
        return this.field.collectGroup();
    }

    public startOrContinue(byClick: boolean = false): Promise<void> {
        adsPause.start();

        if(this.field.isActive()) {
            this.show();
            return Promise.resolve();
        } else {
            return ((byClick && !flags.getBoolean("ads_after_level")) ? ads.showFullscreen() : Promise.resolve())
                .catch(() => {})
                .finally(() => this.startLevel());
        }
    }

    public restart(): void {
        checkLifes().then(() => {
            this.stepsLogic.restart();
            lifesLogic.subLife();

            ads.showFullscreen()
            .catch(() => {})
            .finally(() => {
                adsPause.start();
                this.field.restartLevel();
                this.updateStepsCounter();
            });            
        })
        .catch(() => {
            notifications.add({
                title: localization.get("no_lifes")
            });
        });
    }

    public async startLevel(): Promise<void> {
        this.show();

        stepsCounter.visible = mechanics.isAvailable(MOVES_MECHANIC_KEY);

        this.lifeIsDeposited = false;

        const levelNumber: number = this.getLevelNumber() + 1;

        topPanel.setLevelNum(levelNumber);

        topPanel.setProgressValue(0);

        loaderContainer.show();

        const levelData: LevelData = await this.getLevelData(),
            combbinationsCount: number = Object.keys(levelData).length;

        loaderContainer.hide();

        const promise: Promise<void> = this.field.startLevel(levelData, {
            change: this.changeField.bind(this),
            collect: this.collect.bind(this)
        });

        const maxMovesCount: number = Math.round(combbinationsCount * 3 * 1.5);

        topPanel.setProgressTarget(this.field.getProgressTarget());
        this.stepsLogic.start(maxMovesCount);
        stepsCounter.set(this.stepsLogic.getResidueSteps());
        stepsCounter.setSeriaProgress(this.stepsLogic.getSeriaProgress());

        if(levelNumber === 1)this.field.tutor();

        mechanics.tryShowInfo(levelNumber);

        promise
            .finally(() => {
                music.volumeTo(0, SECOND);
            })
            .then(() => {
                levelsCounter.add();
                lifesLogic.restoreDepositLife();
                storage.add(LEVEL_STORAGE_KEY, 1);
                this.addScore();
                coins.add(COINS_PER_LEVEL);
                addPiggyCoins(PIGGY_CAPACITY_FOR_LEVEL);

                this.checkAchivesByStats(true, levelNumber);

                achives.update();

                storage.save();

                this.preload();

                return setPromisesTimer(SECOND);
            })
            .then(() => {
                sound.play({ key: "win" });

                this.praisePanel.praise();
                completedLevelAnimation.play();

                if(levelNumber === 1)return;//this.stepsLogic.getResidueSteps() <= 0

                const promiseObject: PromiseObject = getNewPromiseObject();
                menus.open(COLLECT_MASTERY_WINDOW_NAME, promiseObject.resolve);
                return promiseObject.promise;
            })
            .then(() => {
                menus.open(WIN_WINDOW_NAME, storage.get(LEVEL_STORAGE_KEY))
                    .then(() => {
                        music.volumeTo(1, SECOND * 2);
                    });
            })
            .catch(() => {
                this.checkAchivesByStats(false, levelNumber);

                lifesLogic.restoreDepositLife();
                lifesLogic.subLife();
                achives.update();
                storage.save();

                sound.play({ key: "lose" });

                menus.open(LOSE_WINDOW_NAME);

                setPromisesTimer(SECOND * 2)
                    .then(() => {
                        music.volumeTo(1, SECOND * 2);
                    });
            });
    }

    private addScore(): void {
        const score: number = this.stepsLogic.getResidueSteps();
        if(score > 0) {
            storage.add(SCORE_STORAGE_KEY, score);
            adapter.leaderboards.setScore(MAIN_LEADERBOARD_ID, storage.get(SCORE_STORAGE_KEY));
            adapter.setRecord.act(storage.get(SCORE_STORAGE_KEY));
        }
    }

    private checkAchivesByStats(isWin: boolean, levelNumber: number): void {
        const stats: StatsInterface = this.field.getStats();

        if(isWin) {
            if(stats[STEPS_STATS_KEY] <= 0) {
                achives.reach("only_auto_collect");
            } else if(
                levelNumber >= 5
                && stats[WRONG_STEP_STATS_KEY] <= 0
                && stats[AUTO_COLLECT_STATS_KEY] <= 0
                && stats[HINTS_STATS_KEY] <= 0
            ) {
                achives.reach("excellent_level");
            }
        } else {
            if(stats[WRONG_STEP_STATS_KEY] === stats[STEPS_STATS_KEY]) achives.reach("no_one_correct_move");
        }
    }

    private gameOver(): void {
        music.volumeTo(0, SECOND);
        
        sound.play({ key: "lose" });

        this.offerToContinue()
            .then((steps: number) => {
                achives.reach("extra_continue");
                storage.save();
                this.continue(steps);
                music.volumeTo(1, SECOND * 2);
            })
            .catch(() => {
                this.field.stopLevel();
            });
    }

    private offerToContinue(): Promise<number> {
        const promiseObject: PromiseObject = getNewPromiseObject();

        menus.open(CONTINUE_OFFER_WINDOW_NAME, (extraMoves: number) => {
            if(!extraMoves)return promiseObject.reject();
            promiseObject.resolve(extraMoves);
        });

        return promiseObject.promise;
    }

    private continue(steps: number): void {
        this.stepsLogic.addExtraSteps(steps);
        this.updateStepsCounter();
    }

    private getLevelData(): Promise<LevelData> {
        return lazyStorageLoad.get()
            .then(() => levelsLoader.load(this.getLevelNumber()));
    }

    public preload(): Promise<LevelData> {
        return this.getLevelData();
    }

    public getLevelNumber(): number {
        return storage.get(LEVEL_STORAGE_KEY);
    }

    public resize(): void {
        this.field?.setSize(this.getWidth(), this.getHeight());
        this.resizePraisePanel();
    }

    private resizePraisePanel(): void {
        if(!this.praisePanel) return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            width: number = fullWidth * .4,
            height: number = width * .2;
        this.praisePanel.position.set(fullWidth * .5, fullHeight * .15);
        this.praisePanel.setSize(width, height);
    }

    private changeField(change: ChangeField): void {
        if(change.isStep)this.step(change.isSuccess);
        this.check();
    }

    private step(isSuccess: boolean): void {
        this.stepsLogic.step(isSuccess);

        this.updateStepsCounter();

        if(isSuccess) {
            this.trySeriaComplete();
            this.tryPraise();

            if(!this.field.isFinished())adsPause.trigger();
        }

        this.tryDepositLife();

        mechanics.tryShowInfo(this.getLevelNumber() + 1, this.field.getStats());
    }

    private updateStepsCounter(): void {
        stepsCounter.set(this.stepsLogic.getResidueSteps());
        stepsCounter.setSeriaProgress(this.stepsLogic.getSeriaProgress());
    }

    private trySeriaComplete(): void {
        if(!this.stepsLogic.getSeriaProgress() && mechanics.isAvailable(EXTRA_MOVES_MECHANIC_KEY)) stepsCounter.animComplete();
    }

    private tryPraise(): void {
        this.praisePanel.praise();
    }

    private tryDepositLife(): void {
        if(this.lifeIsDeposited)return;
        this.lifeIsDeposited = true;
        lifesLogic.depositLife();
        storage.save();
    }

    private check(): void {
        if(this.isFirstLevel())return;
        if(this.stepsLogic.getResidueSteps() <= 0 && !this.field.isFinished())this.gameOver();
    }

    private isFirstLevel(): boolean {
        return this.getLevelNumber() === 0;
    }

    private collect(collectData: CollectData): void {
        pixiBuilder.get(COLLECT_PART_BUILDER_KEY).anim(collectData);
    }
};

const mainField = new MainField();
mainField.preload();

export { mainField };