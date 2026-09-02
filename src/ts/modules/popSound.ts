import { SECOND } from "../constants";
import { getRndInteger } from "../helpingFunctiouns";
import { sound } from "./sound";

const SOUNDS_COUNT: number = 4;
const MIN_DELAY: number = SECOND * .05;

let lastNumber: number = 0;
let lastTime: number = 0;

export function playPopSound(volume: number = .5): void {
    const time: number = Date.now();
    if(time - lastTime < MIN_DELAY)return;
    let number: number = lastNumber;

    while(number === lastNumber) {
        number = getRndInteger(1, SOUNDS_COUNT);
    }
    lastNumber = number;
    lastTime = time;
    sound.play({ key: `pop_${number}`, volume });
};