import { Container, Sprite, Text, Texture } from "pixi.js";
import { SECOND } from "../constants";
import { ImageData } from "../interfaces";
import { loader } from "../logic/loader";
import { buildUi, UiTree } from "../ui/buildUi";
import { easeBackIn, easeBackOut, easeOutCubic, tween, tweens, wait } from "../ui/tween";
import type { UiNodeData } from "../ui/uiData";
import { sound, SoundUnitData } from "./audio/sound";
import notificationUi from "./layouts/notification.json";

export interface NotificationData {
    title: string;
    text?: string;
    /** Milliseconds it stays on screen; 3 seconds by default. */
    duration?: number;
    image?: ImageData;
    /** A notification with an id is shown only once at a time and can be removed by it. */
    id?: string;
    /** Instead of the standard "notification" sound. */
    sound?: SoundUnitData;
}

const DEFAULT_DURATION: number = SECOND * 3;
const MAX_ON_SCREEN: number = 3;
/** Size a message is laid out at (layouts/notification.json); the column scales to its width. */
const MESSAGE_WIDTH: number = 600;
const MESSAGE_HEIGHT: number = 140;

/** One message on screen. */
class NotificationMessage {
    public readonly tree: UiTree = buildUi(notificationUi as UiNodeData, { name: "notification" });
    public readonly id: string;
    private active: boolean = true;
    private closed: () => void = () => undefined;

    constructor(private readonly data: NotificationData) {
        this.id = data.id ?? "";
        this.tree.setSize(MESSAGE_WIDTH, MESSAGE_HEIGHT);
        this.fill();
    }

    public get view(): Container {
        return this.tree.root;
    }

    /** Shows it, waits and hides it; resolves when it is gone. */
    public run(): Promise<void> {
        const done: Promise<void> = new Promise((resolve) => this.closed = resolve);
        sound.play(this.data.sound ?? { key: "notification" });
        this.animate();
        return done;
    }

    /** Hides it before its time. */
    public remove(): void {
        if(!this.active)return;
        this.active = false;
        this.hide();
    }

    private async animate(): Promise<void> {
        const panel: Container = this.tree.get("panel");
        panel.scale.set(0);
        await tween(panel.scale, { x: 1, y: 1 }, { duration: 400, ease: easeBackOut });
        if(!this.active)return;
        await wait(this.data.duration ?? DEFAULT_DURATION);
        if(!this.active)return;
        this.active = false;
        await this.hide();
    }

    /** Takes it off at once (the tree is destroyed). */
    public dispose(): void {
        this.active = false;
        tweens.stop(this.tree.get("panel").scale);
        this.tree.destroy();
    }

    private async hide(): Promise<void> {
        const panel: Container = this.tree.get("panel");
        await tween(panel.scale, { x: 0, y: 0 }, { duration: 300, ease: easeBackIn });
        if(!this.tree.isDestroyed())this.closed();
    }

    private fill(): void {
        const { title, text = "", image } = this.data,
            texture: Texture = image ? loader.findTexture(image.texture, image.frame) : Texture.EMPTY,
            hasIcon: boolean = texture !== Texture.EMPTY,
            hasText: boolean = text.trim() !== "",
            // With an icon the texts go to its right, without one they are centered.
            align: "left" | "center" = hasIcon ? "left" : "center";

        const icon: Sprite = this.tree.get<Sprite>("icon");
        icon.texture = texture;
        icon.visible = hasIcon;
        icon.layout = { display: hasIcon ? "flex" : "none" };

        const titleLabel: Text = this.tree.get<Text>("title"),
            description: Text = this.tree.get<Text>("description");
        titleLabel.text = title;
        titleLabel.style.align = align;
        titleLabel.layout = { objectPosition: align };
        description.text = text;
        description.style.align = align;
        description.visible = hasText;
        description.layout = { display: hasText ? "flex" : "none", objectPosition: align };
    }
}

/** Messages at the top of the screen, up to three at once; the newest is on top. */
export class Notifications {
    public readonly view: Container = new Container({ label: "notifications", eventMode: "none" });
    private waiting: Array<NotificationData> = [];
    private messages: Array<NotificationMessage> = [];

    public add(data: NotificationData): void {
        if(this.have(data.id))return;
        this.waiting.push(data);
        this.update();
    }

    public have(id?: string): boolean {
        if(!id)return false;
        return this.waiting.some((data) => data.id === id) || this.messages.some((message) => message.id === id);
    }

    public remove(id: string): void {
        if(!id)return;
        this.waiting = this.waiting.filter((data) => data.id !== id);
        this.messages.filter((message) => message.id === id).forEach((message) => message.remove());
    }

    public clear(): void {
        this.waiting.length = 0;
        this.messages.slice().forEach((message) => this.removeMessage(message));
    }

    /** Width of the column on screen; messages keep their proportions. */
    public setSize(width: number): void {
        this.view.scale.set(width / MESSAGE_WIDTH);
    }

    private update(): void {
        while(this.waiting.length && this.messages.length < MAX_ON_SCREEN) {
            this.spawn(this.waiting.shift()!);
        }
    }

    private async spawn(data: NotificationData): Promise<void> {
        const message: NotificationMessage = new NotificationMessage(data);
        this.view.addChild(message.view);
        this.messages.push(message);
        this.arrange(message);
        await message.run();
        this.removeMessage(message);
        this.update();
    }

    private removeMessage(message: NotificationMessage): void {
        const index: number = this.messages.indexOf(message);
        if(index < 0)return;
        this.messages.splice(index, 1);
        tweens.stop(message.view.position);
        message.dispose();
        this.arrange();
    }

    /** The newest at the top, older ones slide down; `added` appears in its place at once. */
    private arrange(added?: NotificationMessage): void {
        this.messages.slice().reverse().forEach((message, index) => {
            const y: number = index * MESSAGE_HEIGHT;
            if(message === added)message.view.position.set(0, y);
            else tween(message.view.position, { y }, { duration: 500, ease: easeOutCubic });
        });
    }
}

export const notifications: Notifications = new Notifications();
