import type { Container } from "pixi.js";
import { PI, SECOND } from "../constants";
import type { FrameName } from "../../res/resources";
import { PART_TYPE_IMAGE, particles } from "./particles";

/** Pieces of the spritesheet "confetti" (origins/images/confetti); every burst uses all of them. */
const CONFETTI_FRAMES: Array<FrameName<"confetti">> = ["p1", "p2", "p3", "p4", "p5", "p6"];
const PIECES_PER_FRAME: number = 12;

/**
 * Pieces of colored paper shoot up from the element, spin and fall down.
 * Sizes follow the element's height on the screen, so it looks the same at any screen size.
 */
export function burstConfetti(from: Container): void {
    const bounds = from.getBounds(),
        unit: number = Math.max(bounds.height, 20),
        length = { min: unit * .16, max: unit * .26 };
    // One frame per call: the particles take the frame as it is, not one of a list.
    CONFETTI_FRAMES.forEach((frame) => particles.anim({
        type: PART_TYPE_IMAGE,
        texture: "confetti",
        frame,
        count: PIECES_PER_FRAME,
        x: { min: bounds.x, max: bounds.x + bounds.width },
        y: bounds.y + bounds.height * .5,
        // The piece fits size x size2 keeping its proportions: equal ranges give it this length.
        size: length,
        size2: length,
        rotation: { min: 0, max: PI * 2 },
        speedRotation: { min: -12, max: 12 },
        // Up, spread to both sides.
        L: { min: -PI * .9, max: -PI * .1 },
        speed: { min: unit * 5, max: unit * 12 },
        gravity: unit * 10,
        slowdown: .9,
        time: { min: SECOND * 1.6, max: SECOND * 2.6 },
        end: { alpha: 0, wait: .7 }
    }));
}
