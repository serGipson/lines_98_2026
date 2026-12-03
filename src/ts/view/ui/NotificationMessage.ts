import { Container, Graphics, Texture } from "pixi.js";
import { SECOND } from "../../constants";
import { pixiBuilder } from "../pixiBuilder";
import UiContainer from "../adaptive/UiContainer";
import UiSprite from "../adaptive/UiSprite";
import UiText from "../adaptive/UiText";
import { getNewPromiseObject, setPromisesTimer } from "../../helpingFunctiouns";
import { ImageData, PromiseObject } from "../../interfaces";
import UiFloatedText from "../adaptive/UiFloatedText";
import { animHideScale, animShowScale } from "../../animation";
import { sound, SoundUnitData } from "../audio/sound";

const NOTIFICATION_DEFAULT_DURATION: number = SECOND * 3;

const NOTIFICATION_MESSAGE_WIDTH: number = 600;
const NOTIFICATION_MESSAGE_MINIMUM_HEIGHT: number = 140;

interface NotificationData {
    title: string;
    text?: string;
    duration?: number;
    image?: ImageData;
    id?: string;
    sound?: SoundUnitData;
};

class NotificationMessage extends UiContainer {
    private wrap: Container = new Container();
    private back: Graphics = new Graphics();
    private text: NotificationText = new NotificationText();
    private image: UiSprite = new UiSprite();

    private id: string = "";
    private promiseObject: PromiseObject | null = null;
    private active: boolean = false;

    constructor() {
        super();
        this.image.anchor.set(.5);
        this.wrap.addChild(this.back, this.text, this.image);
        this.addChild(this.wrap);
        this.setSize(NOTIFICATION_MESSAGE_WIDTH, NOTIFICATION_MESSAGE_MINIMUM_HEIGHT);
    }

    public spawn(data: NotificationData): Promise<void> {
        this.active = true;
        
        this.setData(data);

        this.playSound(data.sound);

        this.newPromiseObject();

        this.anim(data.duration)
            .then(() => this.closePromise());

        return this.promiseObject!.promise;
    }

    private playSound(data?: SoundUnitData): void {
        sound.play(data || { key: "notification" });
    }

    private async anim(duration: number = NOTIFICATION_DEFAULT_DURATION): Promise<void> {
        await this.animShow();
        await setPromisesTimer(duration);

        if(!this.active)return;
        this.active = false;

        await this.animHide();
    }

    private newPromiseObject(): void {
        this.promiseObject = getNewPromiseObject();
    }

    private closePromise(): void {
        if(!this.promiseObject)return;
        const resolve: any = this.promiseObject.resolve;
        this.promiseObject = null;
        resolve();
    }

    private setData(data: NotificationData): void {
        this.id = data.id || "";
        this.text.set(data.title, data.text);
        this.setImage(data.image);
        this.arrange();
    }

    public remove(): void {
        console.log("remove", this.id, this.active);
        if(!this.active)return;
        this.active = false;

        this.animHide()
            .then(() => this.closePromise());
    }

    public getId(): string {
        return this.id;
    }

    public animShow(): Promise<void> {
        this.show();
        return animShowScale({
            object: this.wrap
        });
    }

    public animHide(): Promise<void> {
        return animHideScale({
            object: this.wrap
        });
    }

    public resize(): void {
        this.redrawBack();
        this.arrange();
    }

    public arrange(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            minHeight: number = NOTIFICATION_MESSAGE_MINIMUM_HEIGHT,
            padding: number = minHeight * .17,
            imageSize: number = minHeight - padding * 2,
            x0: number = fullWidth * -.5;

        this.image.setSize(imageSize);
        this.image.position.set(x0 + minHeight * .5, fullHeight * .5);

        if(this.hasImage()) {
            this.text.left();
            this.text.position.set(x0 + padding * 2 + imageSize, padding);
            this.text.setSize(fullWidth - padding * 3 - fullHeight, fullHeight - padding * 2);
        } else {
            this.text.center();
            this.text.position.set(x0 + padding, padding);
            this.text.setSize(fullWidth - padding * 2, fullHeight - padding * 2);
        }

        this.wrap.position.set(fullWidth * .5, 0);
    }

    private setImage(data?: ImageData): void {
        if(!data) {
            this.clearImage();
            return;
        }

        this.image.setTexture(data.texture, data.frame);
    }

    private clearImage(): void {
        this.image.texture = Texture.EMPTY;
    }

    private hasImage(): boolean {
        return this.image.texture !== Texture.EMPTY;
    }

    private redrawBack(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.back.clear();
        // alignment: 1 = stroke inside the shape (v7 used 0 for the same thing).
        this.back.roundRect(0, 0, fullWidth, fullHeight, NOTIFICATION_MESSAGE_MINIMUM_HEIGHT * .5 - .1)
            .fill({ color: 0x0039BB, alpha: 1 })
            .stroke({ width: 2, color: 0xffffff, alpha: 1, alignment: 1 });
        this.back.position.set(fullWidth * -.5, 0);
    }
};

class NotificationText extends UiContainer {
    private title: UiText = new UiText();
    private description: UiFloatedText = new UiFloatedText();

    private __centered: boolean = false;

    constructor() {
        super();
        this.title.setMaxFontSize(40);
        this.description.setStyle({fontSize: 18});
        this.addChild(this.title, this.description);
    }

    public center(): void {
        this.__centered = true;
        this.arrange();
    }

    public left(): void {
        this.__centered = false;
        this.arrange();
    }

    public isCentered(): boolean {
        return this.__centered;
    }

    public set(title: string, description: string = ""): void {
        this.title.setText(title);
        this.description.setText(description);
        this.arrange();
    }

    public arrange(): void {
        if(!this.title)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            x: number = this.isCentered() ? fullWidth * .5 : 0;

        if(this.isCentered()) {
            this.title.setStyle({align: "center"});
            this.title.setAnchor(.5);
            this.description.setAnchor(.5, .5);
        } else {
            this.title.setStyle({align: "left"});
            this.title.setAnchor(0, .5);
            this.description.setAnchor(0, .5);
        }

        this.description.position.set(x, fullHeight * .7);

        if(this.hasDescription()) {
            this.title.position.set(x, fullHeight * .16);
            this.title.setSize(fullWidth, fullHeight * .32);

            this.description.setSize(fullWidth, fullHeight * .6);
        } else {
            this.title.position.set(x, fullHeight * .5);
            this.title.setSize(fullWidth, fullHeight);
        }
    }

    public hasDescription(): boolean {
        return this.description.getText().trim() !== "";
    }

    public resize(): void {
        this.arrange();
    }
};

const NOTIFICATION_MESSAGE_BUILDER_KEY: string = "notification_message";

pixiBuilder.initClass(NOTIFICATION_MESSAGE_BUILDER_KEY, { cl: NotificationMessage });

export { NOTIFICATION_MESSAGE_BUILDER_KEY, NotificationMessage, NotificationData, NOTIFICATION_MESSAGE_WIDTH };