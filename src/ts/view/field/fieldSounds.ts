import type { SoundName } from "../../../res/resources";
import { sound } from "../audio/sound";

/** Sounds of the game on the field (clips of origins/sounds/sfx). */

/** A popping ball plays the next of them each time, from the first again after the last. */
const POP_SOUNDS: Array<SoundName> = ["pop_1", "pop_2", "pop_3", "pop_4"];
let nextPop: number = 0;

export const fieldSounds = {
    /** A ball was picked. */
    select: (): void => {
        sound.play({ key: "click", volume: .7 });
    },
    /** The picked ball set off to the tapped cell. */
    move: (): void => {
        sound.play({ key: "move" });
    },
    /** The picked ball cannot get to the tapped cell. */
    wrong: (): void => {
        sound.play({ key: "wrong", volume: .5 });
    },
    /** A move collected lines (once for all of them). */
    line: (): void => {
        sound.play({ key: "line" });
    },
    /** A collected ball bursts. */
    pop: (): void => {
        sound.play({ key: POP_SOUNDS[nextPop] });
        nextPop = (nextPop + 1) % POP_SOUNDS.length;
    },
    /** The score went over the best one. */
    record: (): void => {
        sound.play({ key: "fireworks" });
    }
};
