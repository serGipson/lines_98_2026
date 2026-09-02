import { achives } from "./achives";
import { loader } from "./loader";
import UiContainer from "../ui/adaptive/UiContainer";
import CurrencyCounter from "../ui/CurrencyCounter";

export class AchivesCounter extends UiContainer {
    private counter: CurrencyCounter = new CurrencyCounter();

    constructor() {
        super();
        this.addChild(this.counter);
        this.init();
    }

    private init(): void {
        this.counter.setStyle({
            stroke: 0x000000,
            strokeThickness: 5
        });

        this.counter.setMinIconWidthFactor(.4);

        loader.loadResources(["ui"])
            .then(() => {
                this.counter.setImage({
                    texture: "ui",
                    frame: "star"
                });
            });
    }

    public update(): void {
        const achievementsCount: number = achives.getAchivesCount(),
            achievementsCompleted: number = achives.getReceivedAchivesCount();

        this.counter.setValue(achievementsCompleted);
        this.counter.setSuffix(`/${achievementsCount}`);
    }

    public show(): void {
        super.show();
        this.update();
    }

    public resize(): void {
        this.counter.setSize(this.getWidth(), this.getHeight());
    }
};

export const achivesCounter: AchivesCounter = new AchivesCounter();