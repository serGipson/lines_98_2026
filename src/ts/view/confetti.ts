import type { Container } from "pixi.js";
import { PI, SECOND } from "../constants";
import { PART_TYPE_RECT, particles } from "./particles";

const CONFETTI_COLORS: Array<number> = [0xff4d6d, 0xffd60a, 0x4cc9f0, 0x80ed99, 0xc77dff, 0xff9f1c];

/**
 * Pieces of colored paper shoot up from the element, spin and fall down.
 * Sizes follow the element's height on the screen, so it looks the same at any screen size.
 */
export function burstConfetti(from: Container): void {
    const bounds = from.getBounds(),
        unit: number = Math.max(bounds.height, 20);
    particles.anim({
        type: PART_TYPE_RECT,
        count: 70,
        x: { min: bounds.x, max: bounds.x + bounds.width },
        y: bounds.y + bounds.height * .5,
        color: CONFETTI_COLORS,
        size: { min: unit * .12, max: unit * .2 },
        size2: { min: unit * .06, max: unit * .1 },
        rotation: { min: 0, max: PI * 2 },
        speedRotation: { min: -12, max: 12 },
        // Up, spread to both sides.
        L: { min: -PI * .9, max: -PI * .1 },
        speed: { min: unit * 5, max: unit * 12 },
        gravity: unit * 10,
        slowdown: .9,
        time: { min: SECOND * 1.6, max: SECOND * 2.6 },
        end: { alpha: 0, wait: .7 }
    });
}
