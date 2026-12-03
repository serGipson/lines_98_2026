import { Size } from "../interfaces";

export interface ScreenPreset {
    name: string;
    /** Browser window size to emulate; null fits the editor's stage area. */
    size: Size | null;
}

export const SCREEN_PRESETS: ReadonlyArray<ScreenPreset> = [
    { name: "Fit the area", size: null },
    { name: "Small Android 360×640", size: { width: 360, height: 640 } },
    { name: "iPhone SE 375×667", size: { width: 375, height: 667 } },
    { name: "iPhone 15 393×852", size: { width: 393, height: 852 } },
    { name: "Android 412×915", size: { width: 412, height: 915 } },
    { name: "iPad 768×1024", size: { width: 768, height: 1024 } },
    { name: "Desktop 1280×720", size: { width: 1280, height: 720 } },
    { name: "Low window 1024×420", size: { width: 1024, height: 420 } }
];
