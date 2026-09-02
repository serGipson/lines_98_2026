import UiContainer from "../../ui/adaptive/UiContainer";
import { menus } from "./menus";
import { MenusContainer } from "./MenusContainer";

export class Menu extends UiContainer {
    private __key: string = "";
    public isWindow: boolean = false;
    private manager: MenusContainer | null = null;

    constructor() {
        super();
    }

    public setManager(manager: MenusContainer): void {
        this.manager = manager;
    }

    public active(): void {
        
    }

    public unactive(): void {
        
    }

    public setKey(v: string): void {
        this.__key = String(v);
    }

    public getKey(): string {
        return this.__key;
    }

    protected create(): Promise<any> {
        this._close();
        return Promise.resolve();
    }

    public open(): Promise<any> {
        this.visible = true;
        this.resize();
        return Promise.resolve();
    }

    public closeItself(): Promise<any> {
        console.log("CLOSE ITSELF", this.getKey());
        return menus.close(this.getKey()) || Promise.reject(new Error("Manager is not set"));
    }

    public close(): Promise<any> {
        this._close();
        return Promise.resolve();
    }

    private _close(): void {
        this.visible = false;
    }

    public resize(): void {
        if(!this.visible)return;
    }
};