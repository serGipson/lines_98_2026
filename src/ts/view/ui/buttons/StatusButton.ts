import { ImageData } from "../../../interfaces";
import { IconButton } from "./IconButton";

interface StatusButtonData {
    imageOn: ImageData;
    imageOff: ImageData;
    callback: (v: boolean) => void;
    status: boolean;
};

export class StatusButton extends IconButton {
    private __status: boolean = false;
    private imageOn: ImageData;
    private imageOff: ImageData;

    constructor(data: StatusButtonData) {
        super();
        this.imageOn = data.imageOn;
        this.imageOff = data.imageOff;
        this.setStatus(data.status);
        this.setCallback(() => {
            this.setStatus(!this.getStatus());
            data.callback(this.getStatus());
        });
    }

    public setStatus(status: boolean): void {
        this.__status = status;
        this.updateImage();
    }

    public getStatus(): boolean {
        return this.__status;
    }

    private updateImage(): void {
        this.setIcon(this.getStatus() ? this.imageOn : this.imageOff);
    }
};