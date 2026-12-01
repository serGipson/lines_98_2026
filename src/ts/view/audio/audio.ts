import { music } from "./music";
import { sound } from "./sound";

export function initAudio(): void {
    sound.updateVolume();
    music.updateVolume();
    music.play("loop");
};