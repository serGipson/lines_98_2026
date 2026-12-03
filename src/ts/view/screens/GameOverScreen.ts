import { Container, Text } from "pixi.js";
import { localization } from "../../logic/localization";
import { ScoreResult } from "../../logic/score";
import { BACKDROP_ID, PANEL_ID, Screen, WINDOWS_LAYER } from "../../ui/screens";
import { easeBackIn, easeBackOut, easeOutCubic, tween } from "../../ui/tween";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import { sound } from "../audio/sound";
import gameOverScreenUi from "../layouts/gameOverScreen.json";

export interface GameOverScreenProps extends ScoreResult {
    score: number;
}

/** Counting up takes this long at most, however big the score. */
const COUNT_DURATION: number = 1200;

/** End of a game: its score, the best one and "play again" (see layouts/gameOverScreen.json). */
export class GameOverScreen extends Screen<GameOverScreenProps> {
    public static readonly layer: string = WINDOWS_LAYER;
    protected readonly name: string = "gameOverScreen";
    protected readonly data: UiNodeData = gameOverScreenUi as UiNodeData;

    private props: GameOverScreenProps = { score: 0, best: 0, isRecord: false };

    protected onCreate(): void {
        this.ui.get<UiButton>("playButton").setCallback(() => this.close());
    }

    protected onOpen(props: GameOverScreenProps): void {
        this.props = props;
        this.showScore(0);
        this.ui.get<Text>("best").text = localization.get("best_score_$").replace("$", String(props.best));

        const newRecord: Text = this.ui.get<Text>("newRecord");
        newRecord.visible = props.isRecord;
        newRecord.layout = { display: props.isRecord ? "flex" : "none" };
    }

    protected async animateIn(): Promise<void> {
        const backdrop: Container = this.ui.get(BACKDROP_ID),
            panel: Container = this.ui.get(PANEL_ID),
            title: Container = this.ui.get("title"),
            score: Container = this.ui.get("score"),
            newRecord: Container = this.ui.get("newRecord"),
            button: Container = this.ui.get("playButton");

        backdrop.alpha = 0;
        panel.alpha = 0;
        panel.scale.set(.6);
        title.scale.set(0);
        newRecord.scale.set(0);
        button.scale.set(0);

        sound.play({ key: "lose", volume: .6 });
        await Promise.all([
            tween(backdrop, { alpha: 1 }, { duration: 500 }),
            tween(panel, { alpha: 1 }, { duration: 200 }),
            tween(panel.scale, { x: 1, y: 1 }, { duration: 450, ease: easeBackOut })
        ]);
        await tween(title.scale, { x: 1, y: 1 }, { duration: 450, ease: easeBackOut });

        await this.countUp();
        if(this.props.isRecord) {
            sound.play({ key: "win" });
            await tween(newRecord.scale, { x: 1, y: 1 }, { duration: 500, ease: easeBackOut });
        } else {
            // A little bump of the number at the end of counting.
            await tween(score.scale, { x: 1.15, y: 1.15 }, { duration: 120, ease: easeOutCubic });
            await tween(score.scale, { x: 1, y: 1 }, { duration: 250, ease: easeBackOut });
        }
        await tween(button.scale, { x: 1, y: 1 }, { duration: 400, ease: easeBackOut });
    }

    protected async animateOut(): Promise<void> {
        await Promise.all([
            tween(this.ui.get(BACKDROP_ID), { alpha: 0 }, { duration: 300 }),
            tween(this.ui.get(PANEL_ID), { alpha: 0 }, { duration: 300 }),
            tween(this.ui.get(PANEL_ID).scale, { x: .6, y: .6 }, { duration: 300, ease: easeBackIn })
        ]);
    }

    /** The score label counts from 0 to the game's score. */
    private async countUp(): Promise<void> {
        const target: number = this.props.score;
        if(target <= 0)return;
        // A tween target whose field writes the label.
        let current: number = 0;
        const counter = {
            get value(): number {
                return current;
            },
            set value(value: number) {
                current = value;
                this.show(Math.round(value));
            },
            show: (value: number) => this.showScore(value)
        };
        await tween(counter, { value: target }, { duration: Math.min(COUNT_DURATION, 300 + target * 20), ease: easeOutCubic });
    }

    private showScore(score: number): void {
        this.ui.get<Text>("score").text = String(score);
    }
}
