import { Container } from "pixi.js-legacy";
import UiContainer from "../../ui/adaptive/UiContainer";
import { Word } from "./Word";
import { PIXI_CONTAINER, pixiBuilder } from "../pixiBuilder";
import { PI, SECOND } from "../../constants";
import { setPromisesTimer } from "../../helpingFunctiouns";
import { animObj, Ease, packAnimToPromise, stopAnimations, Tween } from "../../animation";
import { WORD_BUILDER_KEY } from "./builders";

export class WordsContainer extends UiContainer {
    private words: Array<Word> = [];

    public getWords(): Array<string> {
        return this.words.map(word => word.get());
    }

    public animSetWord(word: string): Promise<any> {
        const oldWords: Container = pixiBuilder.get(PIXI_CONTAINER);
        this.words.splice(0).forEach(word => {
            word.removeFromParent();
            oldWords.addChild(word);
        });
        this.addChild(oldWords);
        
        const newWord: Word = this.__addWord(word);
        newWord.scale.set(0);

        this.layoutWords();
        
        return setPromisesTimer(SECOND * .3)
            .then(() => {
                const anim: any = Tween.get(oldWords.scale, animObj);
                anim.to({x: 0, y: 0}, SECOND * .3, Ease.backIn);
                return packAnimToPromise(anim);
            })
            .then(() => {
                oldWords.removeFromParent();
                oldWords.children.forEach(word => {
                    word.removeFromParent();
                    pixiBuilder.put(word, WORD_BUILDER_KEY);
                });
                pixiBuilder.put(oldWords, PIXI_CONTAINER);

                return newWord.animBorn();
            });
    }

    public addWord(...strs: Array<string>): void {
        strs.forEach(str => {
            const word: Word = this.__addWord(str);
            word.animBorn();
        });

        this.layoutWords();
    }

    private __addWord(str: string): Word {
        const word: Word = pixiBuilder.get(WORD_BUILDER_KEY);
        word.set(str);
        this.addChild(word);
        this.words.push(word);
        return word;
    }

    public animShake(): Promise<void> {
        stopAnimations(this.position);
        this.position.set(0);
        const anim: any = Tween.get(this.position, animObj),
            amplitude: number = this.getDiameter() * .07;
        anim.to({ x: amplitude }, SECOND * .7, shakeFunction);
        anim.call(() => this.position.set(0) );
        return packAnimToPromise(anim);
    }

    public removeAllWords(): void {
        this.words.splice(0).forEach(word => {
            word.removeFromParent();
            pixiBuilder.put(word, WORD_BUILDER_KEY);
        });
    }

    private layoutWords(): void {
        const words: Array<Word> = this.words,
            count: number = words.length;

        if(count < 0)return;

        const diameter: number = this.getDiameter(),
            dy: number = (diameter / count) * .62,
            h: number = dy * .9,
            w: number = diameter * .82,
            y0: number = -(count - 1) * dy * .5;

        words.forEach((word: Word, i: number) => {
            word.setSize(w, h);
            animMoveWord(word, y0 + dy * i);
        });
    }

    public getDiameter(): number {
        return Math.min(this.getWidth(), this.getHeight());
    }

    public resize(): void {
        this.layoutWords();
    }
};

function animMoveWord(word: Word, y: number): void {
    stopAnimations(word.position);
    
    if(Math.abs(y - word.position.y) < 4) {
        word.position.set(0, y);
        return;
    }

    Tween.get(word.position, animObj)
        .to({ y }, SECOND * .5, Ease.backOut);
};

function shakeFunction(x: number): number {
    return Math.sin(x * PI * 7) * (1 - Math.pow(x, 2));
};