export const BUTTON_BACK_COLOR_KEY: string = "buttonBack";
export const BUTTON_LINE_COLOR: string = "buttonLight";
export const BUTTON_SHADOW_COLOR: string = "buttonShadow";

export const WHITE: string = "white";
export const BLACK: string = "black";
export const BLUE: string = "blue";
export const TEXT_COLOR: string = "text";
export const RED: string = "red";
export const GREEN: string = "green";
export const GOLD: string = "gold";

export const TEXT_STROKE_COLOR: string = "textStroke";

export class Colors {
    private colors: any = {
        [WHITE]: "ffffff",
        [BLACK]: "000000",
        [BLUE]: "2A92E7",
        [TEXT_COLOR]: "0D5436",
        [GREEN]: "3DE58B",
        [GOLD]: "FFD700",
        [RED]: "FF0000",
        [TEXT_STROKE_COLOR]: "0A4F6E"
    };

    constructor() {

    }

    public get(key: string): number {
        let color: string = this.colors[key] || (">" + BLACK);
        if(color[0] === ">") {
            return this.get(color.slice(1));
        } else {
            return Number("0x" + (color || "000000")) || 0;
        }
    }
};

export const colors = new Colors();