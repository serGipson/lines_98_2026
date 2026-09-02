import UiText from "../../ui/adaptive/UiText";
import { lazyLoadLoader, lazyStorageLoad } from "../../lazyLoaders";
import { VisualBubble } from "./VisualBubble";
import { SCORE_STORAGE_KEY, storage } from "../storages/storage";
import { localization } from "../localization";
import { colors, TEXT_STROKE_COLOR } from "../colors";
import { BubblesCenter } from "../../ui/BubblesCenter";

export class ScoreBubble extends VisualBubble {
    private text: UiText = new UiText();
    private scoreText: ScoreText = new ScoreText();
    private score: number = 0;
    private bubblesCenter: BubblesCenter = new BubblesCenter();

    constructor() {
        super();
        this.addChild(this.text, this.scoreText, this.bubblesCenter);
    }

    public show(): Promise<void> {
        super.show();
        return this.animShow();
    }

    public hide(): Promise<void> {
        return this.animHide()
            .then(() => {
                super.hide();
            });
    }

    public shake(): void {
        super.shake();
        this.bubblesCenter.spread(2);
    }

    public init(): Promise<void> {
        return Promise.all([ lazyLoadLoader.get(), lazyStorageLoad.get() ])
            .then(() => {
                this.text.setStyle({
                    stroke: colors.get(TEXT_STROKE_COLOR),
                    strokeThickness: 1
                });
                this.scoreText.setMaxFontSize(250);
                this.scoreText.setStyle({
                    stroke: colors.get(TEXT_STROKE_COLOR),
                    strokeThickness: 1
                });
                this.text.setText(localization.get("mastery").toUpperCase());
                this.setFrame("def");
                this.showActualScore();
                return Promise.resolve();
            });
    }

    public getActualScore(): number {
        return storage.get(SCORE_STORAGE_KEY);
    }

    public showActualScore(): void {
        this.setScore(this.getActualScore());
    }

    public setScore(score: number): void {
        this.score = score;
        this.updateTextScore();
    }

    public getScore(): number {
        return this.score;
    }

    public addScore(score: number): void {
        this.setScore(this.getScore() + score);
    }

    public subScore(score: number): void {
        this.setScore(this.getScore() - score);
    }

    private updateTextScore(): void {
        this.scoreText.setText(String(this.score));
    }

    public resize(): void {
        super.resize();
        this.resizeText();
        this.resizeBubblesCenter();
    }

    private resizeText(): void {
        if(!this.scoreText)return;

        const radius: number = this.getRadius(),
            diam: number = radius * 2,
            width: number = diam * .7,
            height: number = diam * .45,
            textHeight: number = height * .35,
            strokeThickness: number = height * .08;

        this.text.setSize(width, textHeight);
        this.scoreText.setSize(width, height);

        this.text.position.set(0, -height * .38);
        this.scoreText.position.set(0, height * .22);

        this.text.setStyle( { strokeThickness: textHeight * .15 } );
        this.scoreText.setStyle( { strokeThickness } );
    }

    private resizeBubblesCenter(): void {
        this.bubblesCenter.setRadius(this.getRadius());
    }
};

export class ScoreText extends UiText {
    constructor() {
        super();
    }
};