import { SECOND } from "../constants";
import { Point } from "../interfaces";
import UiContainer from "../ui/adaptive/UiContainer";
import { HandTip } from "../ui/HandTip";
import { NotificationData } from "../ui/NotificationMessage";
import { notifications } from "./notifications";

const HAND_INFO_NOTIFICATION_ID = "hand_info_notification";
const DEFAULT_DURATION = SECOND * 5;

export interface HandInfoData {
    point: Point;
    angle?: number;
    duration?: number;
    notification?: NotificationData;
}

export class HandInfo extends UiContainer {
    private hand: HandTip = new HandTip();
    private timer: number = 0;

    constructor() {
        super();
        this.addChild(this.hand);
        this.resize();
    }

    public show(data?: HandInfoData): void {
        this.stop();
        if(!data)return;
        super.show();

        this.anim(data);
        this.showNotification(data);
        this.startTimer(data.duration || DEFAULT_DURATION);
    }

    private anim(data: HandInfoData): void {
        this.hand.init();
        this.hand.show();
        this.hand.point(data.point, data.angle);
    }

    private showNotification(data: HandInfoData): void {
        if(!data.notification)return;
        notifications.add({
            id: HAND_INFO_NOTIFICATION_ID,
            duration: data.duration || DEFAULT_DURATION,
            ...data.notification
        });
    }

    private startTimer(duration: number): void {
        this.timer = setTimeout(() => {
            this.hide();
        }, duration);
    }

    public hide(): void {
        this.stop();
        super.hide();
    }

    private stop(): void {
        if(this.timer)clearTimeout(this.timer);
        this.timer = 0;

        this.hand.hide();
        notifications.remove(HAND_INFO_NOTIFICATION_ID);
    }

    public resize(): void {
        this.hand.setSize(this.getWidth() * .1);
    }
};

export const handInfo = new HandInfo();