import UiContainer from "../../ui/adaptive/UiContainer";
import Matter from "matter-js";
import { Bubble } from "./Bubble";
import { Borders } from "./Borders";
import { Container } from "pixi.js-legacy";
import { EXTRA_BUBBLES_COUNT, FIELD_HEIGHT, FIELD_WIDTH, NEXT_BUBBLES_COUNT, STARDET_BUBBLES_COUNT, STARTED_BUBBLE_RADIUS, WORDS_COUNT_FOR_COLLECT } from "./constants";
import { pixiBuilder, WorldTransform } from "../pixiBuilder";
import { BUBBLE_BUILDER_KEY } from "./builders";
import { Point } from "../../interfaces";
import { addToWorld, removeFromWorld, setBodyPosition } from "./physicsFunctions";
import { getRnd, removeFromArray, matchDistance, getNewPromiseObject, mixArray, setPromisesTimer } from "../../helpingFunctiouns";
import { dragContainer } from "../dragContainer";
import { WordsLogic } from "./WordsLogic";
import { ChangeField, CollectData, FieldCallbacks, LevelData } from "./interfaces";
import { achives } from "../achives";
import { storage } from "../storages/storage";
import { Stats, StatsInterface } from "./Stats";
import { sound } from "../sound";
import { Tutor } from "./Tutor";
import { SECOND } from "../../constants";

export const WRONG_STEP_STATS_KEY: string = "wrongSteps";
export const STEPS_STATS_KEY: string = "steps";
export const CORRECT_STEPS_STATS_KEY: string = "correctSteps";
export const HINTS_STATS_KEY: string = "hints";
export const EXTRA_BUBBLES_STATS_KEY: string = "extraBubbles";
export const AUTO_COLLECT_STATS_KEY: string = "autoCollect";

export class Field extends UiContainer {
    private engine: Matter.Engine = Matter.Engine.create({
        gravity: {
            x: 0,
            y: .8
        }
    });
    private runner: Matter.Runner = Matter.Runner.create();
    private borders: Borders = new Borders();
    private wrap: Container = new Container();
    private bubbles: Array<Bubble> = [];

    private wordsLogic: WordsLogic = new WordsLogic();

    private promiseObject: {promise: Promise<void>, resolve: any, reject: any} | null = null;

    private changeCallback: any;
    private collectCallback: any;

    private lastLevel: LevelData | null = null;

    private stats: Stats = new Stats();

    private tutorContainer: Tutor = new Tutor();

    constructor() {
        super();
        this.initEngine();
        this.initBorders();
        this.addChild(this.wrap);
    }

    public async tutor(): Promise<void> {
        await setPromisesTimer(SECOND * 2);

        const target: Array<Bubble> | null = this.findTwoBubblesSameCombination();
        if(!target)return;
        this.wrap.addChild(this.tutorContainer);
        this.tutorContainer.setSize(FIELD_WIDTH, FIELD_HEIGHT);
        this.tutorContainer.start(target[0], target[1]);
    }

    public stopTutor(): void {
        this.tutorContainer.stop();
    }

    public extraBubles(): boolean {
        const count: number = this.tryAddBubbles(EXTRA_BUBBLES_COUNT);
        if(!count)return false;

        this.stats.addStat(EXTRA_BUBBLES_STATS_KEY);
        this.checkBoostersStats();

        return true;
    }

    private checkBoostersStats(): void {
        const stats: StatsInterface = this.stats.getStats();
        if(!stats[HINTS_STATS_KEY] || !stats[EXTRA_BUBBLES_STATS_KEY] || !stats[AUTO_COLLECT_STATS_KEY])return;
        achives.reach("use_all_boosters");
    }

    public getWordsCount(): number {
        return this.bubbles.reduce((sum: number, bubble: Bubble) => sum + bubble.getWords().length, 0);
    }

    public hint(): boolean {
        this.bubbles.forEach(bubble => bubble.unhighlight());

        const target: Array<Bubble> | null = this.findTwoBubblesSameCombination();
        if(!target)return false;
        target.forEach(bubble => bubble.highlight());

        this.stats.addStat(HINTS_STATS_KEY);
        this.checkBoostersStats();

        return true;
    }

    private findTwoBubblesSameCombination(): Array<Bubble> | null {
        const allGroups: Array<Array<Bubble>> = this.getBubblesGroups(),
            target: Array<Bubble> | undefined = mixArray(allGroups).find(group => group.length > 1);
        if(!target)return null;
        return mixArray(target).slice(0, 2);
    }

    private getBubblesGroups(): Array<Array<Bubble>> {
        const groups: { [key: string]: Array<Bubble> } = {};
        this.bubbles.forEach(bubble => {
            const firstWord: string = bubble.getWords()[0],
                key: string = this.wordsLogic.getCombinationResultForWord(firstWord);
            if(!groups[key])groups[key] = [];
            groups[key].push(bubble);
        });
        return Object.values(groups);
    }

    public collectGroup(): boolean {
        const allGroups: Array<Array<Bubble>> = this.getBubblesGroups(),
            target: Array<Bubble> | undefined = mixArray(allGroups).find((group: Array<Bubble>) => {
                const sumWords: number = group.reduce((sum: number, bubble: Bubble) => sum + bubble.getWords().length, 0);
                return sumWords === WORDS_COUNT_FOR_COLLECT;
            });
        if(!target)return false;

        const result: boolean = this.joinBubbles(mixArray(target), false);

        if(!result)return false;

        this.stats.addStat(AUTO_COLLECT_STATS_KEY);
        this.checkBoostersStats();

        return true;
    }

    public getProgressValue(): number {
        return this.wordsLogic.getCollectedCombinationsCount();
    }

    public getProgressTarget(): number {
        return this.wordsLogic.getCombinationsCount();
    }

    private initEngine(): void {
        this.engine.positionIterations = 4;//6
        this.engine.velocityIterations = 4;//6
        //this.engine.enableSleeping = true;//false
        this.engine.inertia = Infinity;//0

        Matter.Runner.run(this.runner, this.engine);

        //this.initCollision();
    }

    /*
    private initCollision(): void {
        Matter.Events.on(this.engine, "collisionStart", (event) => {
            for (const pair of event.pairs) {
                const collision = pair.collision;
                const bodyA = collision.parentA;
                const bodyB = collision.parentB;

                if (bodyA.isStatic && bodyB.isStatic) return;

                const impact = getImpactSpeed(bodyA, bodyB, collision.normal);

                if (impact < MIN_IMPACT) continue;

                bodyA.plugin?.bubble?.animShake();
                bodyB.plugin?.bubble?.animShake();
            }
        });
    }
        */

    public startLevel(level: LevelData, fieldCallbacks: FieldCallbacks): Promise<void> {
        this.lastLevel = level;
        this.stats.clear();
        this.resetLevel(level);
        this.setChangeCallback(fieldCallbacks.change);
        this.setCollectCallback(fieldCallbacks.collect);
        return this.newPromise();
    }

    public getStats(): StatsInterface {
        return this.stats.getStats();
    }

    public restartLevel(): void {
        if(!this.lastLevel)return;
        this.resetLevel(this.lastLevel);
        this.callChangeCallback({
            isStep: false,
            isSuccess: false
        });
    }

    private resetLevel(level: LevelData): void {
        this.clean();
        this.wordsLogic.set(level);
        this.tryAddBubbles(STARDET_BUBBLES_COUNT);
    }

    public stopLevel(): void {
        this.end(false);
    }

    public clean(): void {
        while(this.bubbles.length > 0) {
            this.removeBubble(this.bubbles[0]);
        }
        this.wordsLogic.clean();
    }

    public setChangeCallback(changeCallback: any): void {
        this.changeCallback = changeCallback;
    }

    private callChangeCallback(change: ChangeField): void {
        if(!this.changeCallback)return;
        this.changeCallback(change);
    }

    private setCollectCallback(collectCallback: any): void {
        this.collectCallback = collectCallback;
    }

    private callCollectCallback(collectData: CollectData): void {
        if(!this.collectCallback)return;
        this.collectCallback(collectData);
    }

    private newPromise(): Promise<void> {
        this.promiseObject = getNewPromiseObject();
        return this.promiseObject.promise;
    }

    private tryAddBubbles(count: number = NEXT_BUBBLES_COUNT): number {
        const words: Array<string> = this.wordsLogic.getRandomWords(count);
        words.forEach(word => {
            this.wordsLogic.spawnWord(word);
            this.addBubble(word);
        });
        return words.length;
    }

    private addBubble(...words: Array<string>): void {
        const bubble: Bubble = pixiBuilder.get(BUBBLE_BUILDER_KEY);
        bubble.addWord(...words);
        setBodyPosition(bubble.getBody(), getRandomPositionForBubble());
        this.bubbles.push(bubble);
        bubble.setCallback(this.selectBubble.bind(this, bubble));
        bubble.setInteractive(true);
        bubble.unfreeze();

        this.wrap.addChild(bubble);
        addToWorld(this.engine, bubble.getBody());

        bubble.animBorn();
    }

    private removeBubble(bubble: Bubble): void {
        removeFromArray(bubble, this.bubbles);
        removeFromWorld(this.engine, bubble.getBody());
        bubble.removeFromParent();
        pixiBuilder.put(bubble, BUBBLE_BUILDER_KEY);
    }

    private selectBubble(bubble: Bubble): void {
        let lastClosestBubble: Bubble | null = null;

        bubble.freeze();

        sound.play({ key: "pop_3" });

        dragContainer.start({
            move: (point: Point) => {
                this.moveBubbleTo(bubble, point);

                const closestBubble: Bubble | null = findClosestBubble(this.bubbles, bubble, point);

                if(closestBubble === lastClosestBubble)return;

                if(lastClosestBubble)lastClosestBubble.out();

                closestBubble?.over();
                lastClosestBubble = closestBubble;
            },
            end: (point: Point) => {
                bubble.unfreeze();

                if(lastClosestBubble)lastClosestBubble.out();

                const closestBubble: Bubble | null = findClosestBubble(this.bubbles, bubble, point);
                if(!closestBubble) {
                    sound.play({ key: "move" });
                    return;
                }

                this.stats.addStat(STEPS_STATS_KEY);

                if(!this.wordsLogic.isSameCombination(...bubble.getWords(), ...closestBubble.getWords())) {
                    this.stats.addStat(WRONG_STEP_STATS_KEY);

                    sound.play({ key: "wrong", volume: .5 });

                    bubble.animWrong();
                    closestBubble.animWrong();
                    this.callChangeCallback({
                        isStep: true,
                        isSuccess: false
                    });
                    return;
                }

                this.stats.addStat(CORRECT_STEPS_STATS_KEY);

                this.joinBubbles([closestBubble, bubble], true);

                this.stopTutor();
            }
        });
    }

    private joinBubbles(bubbles: Array<Bubble>, isStep: boolean = true): boolean {
        if(bubbles.length < 2)return false;

        this.checkAchivesForJoinBubbles(bubbles);

        const firstBubble: Bubble = bubbles[0];

        bubbles.slice(1).forEach((bubble: Bubble) => {
            firstBubble.addWord(...bubble.getWords());
            this.removeBubble(bubble);
        });

        if(!this.tryCollectBubble(firstBubble))sound.play({ key: "join", volume: .3 });

        this.callChangeCallback({
            isStep,
            isSuccess: true
        });

        this.check();

        return true;
    }

    private checkAchivesForJoinBubbles(bubbles: Array<Bubble>): void {
        let changed: boolean = false;

        if(bubbles.length === 2 && bubbles[0].getWords().length === 2 && bubbles[1].getWords().length === 2) {
            achives.reach("2x2");
            changed = true;
        }

        const allWords: Array<string> = bubbles.flatMap(bubble => bubble.getWords());

        if(allWords.length === WORDS_COUNT_FOR_COLLECT && allWords.some(word => this.wordsLogic.isCombinationResult(word))) {
            achives.reach("recursion");
            changed = true;
        }

        if(changed)storage.save();
    }

    private tryCollectBubble(bubble: Bubble): boolean {
        if(!isBubbleCompleted(bubble))return false;
        const isWord: boolean = this.collectBubble(bubble);
        this.tryAddBubbles(NEXT_BUBBLES_COUNT - (isWord ? 1 : 0));
        return true;
    }

    private collectBubble(bubble: Bubble): boolean {
        this.wordsLogic.collectWord(...bubble.getWords());
        const combinationResult: string = this.wordsLogic.getCombinationResultForWord(bubble.getWords()[0]);

        let isWord: boolean = false;

        bubble.setInteractive(false);

        this.callCollectCallback({
            center: pixiBuilder.getWorldPosition(bubble),
            words: bubble.getWords(),
            combinationResult
        });

        if(this.wordsLogic.isWord(combinationResult)) {
            isWord = true;
            this.wordsLogic.spawnWord(combinationResult);
        }

        sound.play({ key: "collect", volume: .5 });

        bubble.animSetWord(combinationResult)
            .then(() => {
                if(this.wordsLogic.isWord(combinationResult)) {
                    bubble.setInteractive(true);
                    bubble.updateBubbleScale();
                } else {
                    bubble.animCollect()
                        .then(() => {
                            applyRadialImpact(this.bubbles.map(bubble => bubble.getBody()), { 
                                x: bubble.getBody().position.x,
                                y: bubble.getBody().position.y
                            }, 500, 4);
                            this.removeBubble(bubble);
                        });
                }
            });

        return isWord;
    }

    private moveBubbleTo(bubble: Bubble, point: Point): void {
        const scale: number = pixiBuilder.searchWorldScale(this.wrap),
            tr: WorldTransform = pixiBuilder.getWorldTransform(this.wrap),
            x0: number = tr.x / scale,
            y0: number = tr.y / scale;
        bubble.position.set(point.x / scale - x0, point.y / scale - y0);
    }

    private initBorders(): void {
        this.borders.setSize(FIELD_WIDTH, FIELD_HEIGHT);
        this.wrap.addChild(this.borders);
        Matter.Composite.add(this.engine.world, this.borders.getBodiesList());
    }

    public resize(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            scale: number = fullWidth / FIELD_WIDTH,
            width: number = FIELD_WIDTH * scale,
            height: number = FIELD_HEIGHT * scale,
            dy: number = fullHeight - height;

        this.wrap.scale.set(scale);
        this.wrap.position.set(0, dy);
    }

    private check(): void {
        if(!this.isFinished())return;
        this.end(true);
    }

    public isFinished(): boolean {
        return this.wordsLogic.isFinished();
    }

    private end(result: boolean): void {
        const func: any = this.promiseObject?.[result ? "resolve" : "reject"];
        this.promiseObject = null;
        func?.();
    }

    public isActive(): boolean {
        return this.promiseObject !== null;
    }
};

function getRandomPositionForBubble(): Point {
    const width: number = FIELD_WIDTH,
        height: number = FIELD_HEIGHT;
    return {x: (getRnd(-1, 1) * .8 + 1) * .5 * width, y: getRnd(0, .1) * height + STARTED_BUBBLE_RADIUS};
};

function findClosestBubble(bubbles: Array<Bubble>, target: Bubble, point: Point): Bubble | null {
    const targetRadius: number = target.getRadius();
    let closestBubble: Bubble | null = null,
        closestDistance: number = Infinity;

    bubbles.forEach(bubble => {
        if(bubble === target)return;

        const ts: WorldTransform = pixiBuilder.getWorldTransform(bubble),
            radiusSum: number = targetRadius + bubble.getRadius(),
            maxDistance: number = (radiusSum * ts.s) * .75,
            distance: number = matchDistance(ts, point);

        if(distance > maxDistance)return;

        if(distance < closestDistance) {
            closestBubble = bubble;
            closestDistance = distance;
        }
    });

    return closestBubble;
};

function isBubbleCompleted(bubble: Bubble): boolean {
    return bubble.getWords().length >= WORDS_COUNT_FOR_COLLECT;
};

function applyRadialImpact(
    bodies: Matter.Body[],
    center: { x: number; y: number },
    radius: number,
    strength: number
): void {
    for (const body of bodies) {
        if (body.isStatic) continue;

        const dx = body.position.x - center.x;
        const dy = body.position.y - center.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > radius) continue;

        const falloff = 1 - dist / radius;
        const nx = dx / dist;
        const ny = dy / dist;

        //A
        const speed = strength * falloff;
        Matter.Body.setVelocity(body, {
            x: body.velocity.x + nx * speed,
            y: body.velocity.y + ny * speed
        });

        //B
        // Matter.Body.applyForce(body, body.position, {
        //     x: nx * strength * falloff * 0.001,
        //     y: ny * strength * falloff * 0.001
        // });
    }
};