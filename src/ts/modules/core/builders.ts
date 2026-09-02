import { pixiBuilder } from "../pixiBuilder";
import { Bubble } from "./Bubble";
import { VisualBubble } from "./VisualBubble";
import { Word } from "./Word";

export const BUBBLE_BUILDER_KEY: string = "bubble_builder_key";
export const WORD_BUILDER_KEY: string = "word_builder_key";
export const VISUAL_BUBBLE_BUILDER_KEY: string = "visual_bubble_builder_key";

pixiBuilder.initClass(BUBBLE_BUILDER_KEY, {
    cl: Bubble,
    generator: () => {
        return new Bubble();
    }
});

pixiBuilder.initClass(WORD_BUILDER_KEY, {
    cl: Word,
    generator: () => {
        return new Word();
    }
});

pixiBuilder.initClass(VISUAL_BUBBLE_BUILDER_KEY, {
    cl: VisualBubble,
    generator: () => {
        return new VisualBubble();
    }
});