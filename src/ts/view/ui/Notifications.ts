import { animObj, Ease, packAnimToPromise, Tween } from "../../animation";
import { SECOND } from "../../constants";
import { removeFromArray } from "../../helpingFunctiouns";
import { Point } from "../../interfaces";
import { pixiBuilder } from "../pixiBuilder";
import UiContainer from "../adaptive/UiContainer";
import { NOTIFICATION_MESSAGE_BUILDER_KEY, NOTIFICATION_MESSAGE_WIDTH, NotificationData, NotificationMessage } from "./NotificationMessage";

const MAX_NOTIFICATIONS: number = 3;

export class Notifications extends UiContainer {
    private notificationsPool: NotificationData[] = [];
    private messages: Array<NotificationMessage> = [];

    constructor() {
        super();
    }

    public add(data: NotificationData): void {
        if(this.have(data.id))return;
        this.notificationsPool.push(data);
        this.update();
    }

    public have(id?: string): boolean {
        if(!id)return false;
        if(this.notificationsPool.some((data) => data.id === id))return true;
        if(this.messages.some((message) => message.getId() === id))return true;
        return false;
    }

    public remove(id: string): void {
        if(!id)return;
        this.notificationsPool = this.notificationsPool.filter((data) => data.id !== id);
        this.messages.forEach((message) => {
            if(message.getId() === id)message.remove();
        });
    }

    public update(): void {
        if(!this.notificationsPool.length || this.messages.length >= MAX_NOTIFICATIONS)return;
        this.spawnNext();
        this.update();
    }

    private spawnNext(): void {
        const data: NotificationData | undefined = this.notificationsPool.shift();
        if(!data)return;
        this.spawnMessage(data);
    }

    private spawnMessage(data: NotificationData): void {
        const message: NotificationMessage = pixiBuilder.get(NOTIFICATION_MESSAGE_BUILDER_KEY);
        this.addMessage(message);
        message.spawn(data)
            .then(() => {
                this.removeMessage(message);
            });
    }

    private addMessage(message: NotificationMessage): void {
        this.addChild(message);
        this.messages.push(message);
        this.arrange();
    }

    private removeMessage(message: NotificationMessage): void {
        message.removeFromParent();
        removeFromArray(message, this.messages);
        this.arrange();
    }

    public clear(): void {
        this.clearNotificationsPool();
        this.clearMessages();
    }

    public clearNotificationsPool(): void {
        this.notificationsPool.length = 0;
    }

    public clearMessages(): void {
        while(this.messages.length) {
            this.removeMessage(this.messages[0]);
        }
    }

    public resize(): void {
        const width: number = NOTIFICATION_MESSAGE_WIDTH,
            fullWidth: number = this.getWidth(),
            scale: number = fullWidth / width;

        this.scale.set(scale);
    }

    public arrange(): void {
        let y: number = 0;

        this.messages.slice().reverse().forEach((message) => {
            move(message, {x: 0, y: y});
            y += message.getHeight();
        });
    }
};

function move(object: UiContainer, p: Point): Promise<void> {
    const anim: any = Tween.get(object.position, animObj)
        .to(p, SECOND * .5, Ease.quadOut);

    return packAnimToPromise(anim);
};