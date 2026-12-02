export type Empty = null | undefined;

export interface Point {
    x: number,
    y: number
};

export interface Point3D extends Point {
    z: number
};

export interface Size {
    width: number,
    height: number
};

export interface Range {
    min: number,
    max: number
};

export interface Rectangle {
    x: number,
    y: number,
    width: number,
    height: number,
    rotation: number
};

export interface PromiseCallback {
    resolve: Function,
    reject: Function
};

export interface PromiseObject extends PromiseCallback {
    promise: Promise<any>
};

export interface ImageData {
    texture: string,
    frame?: string,
    scale?: Point,
    alpha?: number,
    rotation?: number,
    anchor?: Point,
    position?: Point
};

export interface AnimData {
    object: any,
    time?: number,
    wait?: number
};

export interface CountedType {
    count: number,
    type: string
};

export interface LastOpenLevel {
    level: number,
    mode: string
};

export interface TabButtonData {
    key: string;
    callback: () => void;
    icon: ImageData;
    isMark?: () => boolean;
    isAvailable?: () => boolean;
};

export interface BoosterButtonData {
    callback: () => void;
    icon: ImageData;
    storageKey: string;
    itemId: string;
    mechanicKey: string;
};

export interface Achive {
    icon?: string;
    target?: number;
    getTarget?: () => number;
    getProgress?: () => number;
    prize?: Array<CountedType>;
};

export interface AchiveInfo {
    key: string;
    title: string;
    description: string;
    target: number;
    progress: number;
    prize: Array<CountedType>;
    status: string;
    icon: string;
};

export interface Span {
    from: number,
    to: number
};