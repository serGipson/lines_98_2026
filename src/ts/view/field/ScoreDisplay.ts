import { Color, ColorSource, Container, Text, TextStyle } from "pixi.js";
import type { LayoutStyles } from "@pixi/layout";
import { localization } from "../../logic/localization";
import { easeBackOut, easeOutQuad, tween, tweens } from "../../ui/tween";
import { burstConfetti } from "../confetti";
import { fieldSounds } from "./fieldSounds";

/**
 * The score of the info panel (layouts/gameplayScreen.json: score, bestScore).
 *
 * The best score of the games before stands under the score, small and gray; with no best
 * yet (0) it isn't shown. When the score goes over it, the score fades out and the best score
 * takes its place, big and light, showing the score from then on (with confetti, once a game).
 */
export class ScoreDisplay {
    private best: number = 0;
    /** The score is over the best: the best label shows it. */
    private beaten: boolean = false;
    /** Confetti was shown in this game. */
    private celebrated: boolean = false;
    /** The next score is the first of the game (a new or a saved one): shown without animation. */
    private first: boolean = true;
    /** The best label's own look, from the layout, to go back to. */
    private readonly bestStyle: TextStyle;
    private readonly bestHeight: LayoutStyles["height"];

    constructor(
        private readonly scoreLabel: Text,
        private readonly bestLabel: Text,
        /** What the confetti comes out of. */
        private readonly box: Container
    ) {
        this.bestStyle = bestLabel.style.clone();
        this.bestHeight = bestLabel.layout?.style.height;
    }

    /** A game starts (a new or a saved one); `best` is the best score of the games before it. */
    public startGame(best: number): void {
        this.best = best;
        this.celebrated = false;
        this.first = true;
        this.showUnder();
    }

    public show(score: number): void {
        const animate: boolean = !this.first;
        this.first = false;

        const beaten: boolean = this.best > 0 && score > this.best;
        if(beaten && !this.beaten)this.showBeaten(animate);
        else if(!beaten && this.beaten)this.showUnder();

        if(this.beaten) {
            this.setText(this.bestLabel, this.bestText(score));
        } else {
            this.setText(this.scoreLabel, String(score));
            this.setText(this.bestLabel, this.bestText(this.best));
        }
    }

    /** The score is not over the best (or there is no best): score big, best small and gray. */
    private showUnder(): void {
        this.beaten = false;
        this.stopAnimations();
        this.scoreLabel.alpha = 1;
        this.setShown(this.scoreLabel, true);
        this.bestLabel.style = this.bestStyle.clone();
        this.bestLabel.scale.set(1);
        this.bestLabel.layout = { height: this.bestHeight };
        this.setShown(this.bestLabel, this.best > 0);
    }

    /** The best label takes the score's place and look. */
    private async showBeaten(animate: boolean): Promise<void> {
        this.beaten = true;
        this.stopAnimations();
        if(animate) {
            await tween(this.scoreLabel, { alpha: 0 }, { duration: 200 });
            // Back under the best meanwhile (a step back).
            if(!this.beaten)return;
        }

        const style: TextStyle = this.scoreLabel.style.clone(),
            to: Color = fillColor(style),
            from: Color = fillColor(this.bestStyle);
        this.setShown(this.scoreLabel, false);
        this.bestLabel.style = style;
        this.bestLabel.layout = { height: this.scoreLabel.layout?.style.height };
        this.bestLabel.layout?.forceUpdate();
        if(!animate)return;

        if(!this.celebrated) {
            this.celebrated = true;
            burstConfetti(this.box);
            fieldSounds.record();
        }
        // Grows into place and lightens from the best label's gray to the score's color.
        this.bestLabel.scale.set(.5);
        style.fill = from.toNumber();
        const progress = { value: 0 };
        tween(this.bestLabel.scale, { x: 1, y: 1 }, { duration: 500, ease: easeBackOut });
        tween(progress, { value: 1 }, {
            duration: 500,
            ease: easeOutQuad,
            onUpdate: () => style.fill = mixColors(from, to, progress.value)
        });
    }

    private bestText(value: number): string {
        return localization.get("best_score_$").replace("$", String(value));
    }

    private setText(label: Text, text: string): void {
        if(label.text === text)return;
        label.text = text;
        label.layout?.forceUpdate();
    }

    private setShown(label: Text, shown: boolean): void {
        label.visible = shown;
        label.layout = { display: shown ? "flex" : "none" };
    }

    private stopAnimations(): void {
        [this.scoreLabel, this.bestLabel.scale].forEach((target: object) => tweens.stop(target));
    }
}

/** The plain color of a text's fill (PixiJS 8 may keep it as a fill object: { color, ... }). */
function fillColor(style: TextStyle): Color {
    const fill: unknown = style.fill;
    if(fill && typeof fill === "object" && "color" in fill)return new Color((fill as { color: ColorSource }).color);
    return new Color(fill as ColorSource);
}

/** The color `progress` (0..1) of the way from `from` to `to`. */
function mixColors(from: Color, to: Color, progress: number): number {
    const [fromRed, fromGreen, fromBlue] = from.toRgbArray(),
        [toRed, toGreen, toBlue] = to.toRgbArray(),
        mix = (start: number, end: number): number => Math.round((start + (end - start) * progress) * 255);
    return (mix(fromRed, toRed) << 16) | (mix(fromGreen, toGreen) << 8) | mix(fromBlue, toBlue);
}
