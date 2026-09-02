import { SECOND } from "../../constants";
import { COLLECTION_WINDOW_NAME, middleMenus } from "../../modules/menus/middleMenus";
import { particles } from "../../modules/particles";
import { pixiBuilder } from "../../modules/pixiBuilder";
import { matchChapterForLevel } from "../../modules/progress/chaptersFunctions";
import { sound } from "../../modules/sound";
import { LEVEL_STORAGE_KEY, storage } from "../../modules/storages/storage";
import { Ripple, RIPPLE_BUILDER_CLASS_NAME } from "../Ripple";
import { MainIconButton } from "./MainIconButton";

export class CollectionButton extends MainIconButton {
    protected create(): void {
        super.create();
        this.setSprite({
            texture: "ui",
            frame: "collection"
        });
        this.setCallback(() => {
            middleMenus.open(COLLECTION_WINDOW_NAME);
        });
    }

    public updateCount(): void {
        const level: number = storage.get(LEVEL_STORAGE_KEY),
            chapter: number = matchChapterForLevel(level),
            count: number = chapter;

        this.info.setText(count > 0 ? String(count) : "");
    }

    public anim(): Promise<any> {
        sound.play({
            key: "win",
            volume: .5
        });

        return Promise.all([
            this.bounceAnim(),
            this.animParticles(),
            this.animRipple()
        ]);
    }

    private animParticles(): Promise<any> {
        const ripple: Ripple = pixiBuilder.get(RIPPLE_BUILDER_CLASS_NAME);
        this.addChild(ripple);
        return ripple.start({
            radius: this.getHeight() * .7,
            time: SECOND * .4
        });
    }

    private animRipple(): Promise<any> {
        const s: number = this.getHeight() * .1;
        particles.anim({
            self: this,
            x: 0,
            y: 0,
            count: 20,
            alpha: 1,
            size: {min: s, max: s * 1.5},
            time: SECOND,
            radius: {min: 0, max: s * 4},
            speed: {min: s * 20, max: s * 30},
            slowdown: 2,
            gravity: s * 20,
            end: {
                alpha: 1,
                size: 0
            }
        });
        return Promise.resolve();
    }
};

export const collectionButton: CollectionButton = new CollectionButton();