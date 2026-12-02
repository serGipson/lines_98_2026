import { Size } from "../../interfaces";
import UiContainer from "../ui/adaptive/UiContainer";
import { coverContainer } from "../coverContainer";
import { loaderContainer } from "../loaderContainer";
import { Menu } from "./Menu";

const MENUS_COVER_KEY: string = "menus_cover";

export class MenusContainer extends UiContainer {
    private menusList: any = {};
    private menus: any = {};
    private pool: Array<any> = [];
    private openedMenus: Array<string> = [];

    private emptyCallback: any = null;

    public setEmptyCallback(callback: any): void {
        this.emptyCallback = callback;
    }

    public addMenu(menuName: string, menu: Menu): void {
        this.menusList[menuName] = menu;
        menu.setManager(this);
    }

    public isCreated(key: string): boolean {
        return !!this.menus[key];
    }

    public createMenu(key: string): Promise<any> {
        if(this.isCreated(key))return Promise.resolve();
        const menu: any = this.menusList[key];
        this.menus[key] = menu;
        menu.setKey(key);
        this.showLoader();
        return menu.create()
            .then(() => {
                menu.setSize(this.getWidth(), this.getHeight());
                // v7 also called menu.updateTransform() here; in PixiJS 8 transforms update while rendering.
                this.addChild(menu);
                this.removeChild(menu);
                this.hideLoader();
            });
    }

    public get(name: string): any { 
        return this.menusList[name];
    }

    public addToPool(name: string): void {
        if(!name)return;
        const n: number = this.pool.indexOf(name);
        if(n !== -1) {
            this.pool.splice(n, 1);
        }
        this.pool.push(name);
    }

    public open(key: string, ...args: Array<any>): Promise<any> {
        const menu: any = this.get(key);
        if(!menu)return Promise.resolve();

        const alreadyOpened: boolean = this.hasInOpenedMenus(key);

        this.addToOpenedMenus(key);

        this.showCover();

        return this.createMenu(key)
            .then(() => (this.get(key)?.isWindow ? this.closeAllWindows(key) : this.closeAll(key)))
            .then(() => {
                this.addToOpenedMenus(key);
                this.upMenu(key);
                if(!alreadyOpened)return this._open(key, ...args);
            })
            .finally(() => {
                this.hideCover();
            });
    }

    private addToOpenedMenus(key: string): void {
        if(this.openedMenus.includes(key))return;
        this.openedMenus.push(key);
    }

    private removeFromOpenedMenus(key: string): void {
        const n: number = this.openedMenus.indexOf(key);
        if(n !== -1) {
            this.openedMenus.splice(n, 1);
        }
    }

    private hasInOpenedMenus(key: string): boolean {
        return this.openedMenus.includes(key);
    }

    protected upMenu(key: string): void {
        const menu: any = this.get(key);
        if(!menu)return;
        const oldMenu: any = this.getUpMenu();
        if(oldMenu === menu)return;
        oldMenu?.unactive();
        this.addChild(menu);
        this.addToPool(key);
        menu?.active?.();
    }

    private _open(key: string, ...args: Array<any>): Promise<any> {
        const menu: any = this.get(key);
        if(!menu)return Promise.resolve();
        //this.upMenu(key);
        menu.visible = true;
        return menu.open(...args)
            .then((e: any) => {
                return Promise.resolve(e);
            })
            .catch((e: any) => {
                menu.visible = false;
                if(menu.parent)menu.parent.removeChild(menu);
                this.checkUpMenu();
            });
    }

    public closeAll(except?: string): Promise<any> {
        return this.closeMenusByCondition((key: string) => {
            const menu: any = this.get(key);
            return key !== except && menu && menu.close && this.hasInOpenedMenus(menu.getKey());
        });
    }

    public closeAllWindows(except?: string): Promise<any> {
        return this.closeMenusByCondition((key: string) => {
            const menu: any = this.get(key);
            return key !== except && menu && menu.close && menu.isWindow && this.hasInOpenedMenus(menu.getKey());
        });
    }

    private closeMenusByCondition(condition: (key: string) => boolean): Promise<any> {
        const all: Array<string> = this.pool.reduce((iter: Array<any>, key: string) => {
            if(condition(key))iter.push(key);
            return iter;
        }, []);
        return this.closeMenus(all);
    }

    private closeMenus(menus: Array<string>): Promise<any> {
        if(!menus.length)return Promise.resolve();
        return Promise.all(menus.map(key => this.close(key)));
    }

    public close(key: string, ...args: Array<any>): any {
        return this._close(key, ...args)
            .then(() => this.checkUpMenu());
    }

    private _close(key: string, ...args: Array<any>): Promise<any> {
        const menu: any = this.get(key);
        if(!menu?.close || !this.hasInOpenedMenus(key))return Promise.resolve();
        this.removeFromOpenedMenus(key);

        this.showCover();

        return menu.close(...args)
            .then((e: any) => {
                menu.visible = false;
                if(menu.parent)menu.parent.removeChild(menu);
                return Promise.resolve(e);
            })
            .finally(() => {
                this.hideCover();
            });
    }

    public checkUpMenu(): void {
        const upMenu: any = this.getUpMenu();
        if(!upMenu) {
            this.emptyCallback?.();
            return;
        }
        upMenu.active?.();
    }

    public getUpMenuKey(): any {
        return this.pool.slice(0).reverse().find((key: string) => this.hasInOpenedMenus(key) && this.get(key)?.visible);
    }

    public getUpMenu(): any {
        return this.get(this.getUpMenuKey());
    }

    public isUpMenu(key: string): boolean {
        return this.getUpMenuKey() === key;
    }

    public isOpen(key: string): boolean {
        return this.hasInOpenedMenus(key);
    }

    private callForMenus(f: any):void {
        if(!f)return;
        Object.keys(this.menus).forEach((key: string) => {
            f(this.menus[key]);
        });
    }

    public clear(): void {
        this.closeAll();
    }

    public setSize(fullWidth: number, fullHeight: number): void {
        const size: Size = this.matchSize(fullWidth, fullHeight);
        super.setSize(size.width, size.height);
    }

    protected matchSize(fullWidth: number, fullHeight: number): Size {
        return {
            width: fullWidth,
            height: fullHeight
        };
    }

    public resize(): void {
        const width: number = this.getWidth(),
            height: number = this.getHeight();
        this.callForMenus((menu: any) => {
            if(menu.setSize)menu.setSize(width, height);
        });
    }

    private showCover(): void {
        coverContainer.showWithKey(MENUS_COVER_KEY);
    }

    private hideCover(): void {
        coverContainer.hideWithKey(MENUS_COVER_KEY);
    }

    private showLoader(): void {
        loaderContainer.show();
    }

    private hideLoader(): void {
        loaderContainer.hide();
    }
};