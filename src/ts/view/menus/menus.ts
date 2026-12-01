import { Menu } from "./Menu";
import { MenusContainer } from "./MenusContainer";
import { MAIN_MENUS_CONTAINER_NAME, MENUS_CONTAINERS_MASK, MENUS_CONTAINERS_STACK } from "./menusList";

class Menus {
    constructor() {

    }

    private containers: Record<string, MenusContainer> = {};

    public addContainer(containerName: string): void {
        const container: MenusContainer = new MenusContainer();
        this.containers[containerName] = container;
    }

    public addMenu(containerName: string, menuName: string, menu: Menu): void {
        if(!this.getContainer(containerName))this.addContainer(containerName);
        this.containers[containerName].addMenu(menuName, menu);
    }

    public getContainer(containerName: string): MenusContainer {
        return this.containers[containerName];
    }

    public getAllContainers(): Record<string, MenusContainer> {
        return { ...this.containers };
    }

    public open(menuName: string, ...args: Array<any>): Promise<any> {
        return this.getContainerByMenuName(menuName).open(menuName, ...args);
    }

    public close(menuName: string, ...args: Array<any>): Promise<any> {
        return this.getContainerByMenuName(menuName).close(menuName, ...args)
            .finally(() => {
                this.getTopMenu()?.active();
            });
    }

    public get(menuName: string): any {
        return this.getContainerByMenuName(menuName).get(menuName);
    }

    public createMenu(menuName: string): Promise<any> {
        return this.getContainerByMenuName(menuName).createMenu(menuName);
    }

    public isOpen(menuName: string): boolean {
        return this.getContainerByMenuName(menuName).isOpen(menuName);
    }

    public getTopMenu(): Menu | undefined {
        const stack: Array<string> = MENUS_CONTAINERS_STACK.slice(0).reverse(),
            topContainerName: string = stack.find((containerName: string) => {
                return !!this.getContainer(containerName).getUpMenu();
            }) || "";
        if(!topContainerName)return undefined;
        return this.getContainer(topContainerName)?.getUpMenu();
    }

    public getTopMenuName(): string {
        return this.getTopMenu()?.getKey() || "";
    }

    public closeTopMenu(): Promise<any> {
        return this.close(this.getTopMenuName());
    }

    private getContainerByMenuName(menuName: string): MenusContainer {
        const containerName: string = Object.keys(MENUS_CONTAINERS_MASK).find((containerName: string) => {
            return Object.keys(MENUS_CONTAINERS_MASK[containerName]).includes(menuName);
        }) || MAIN_MENUS_CONTAINER_NAME;
        return this.getContainer(containerName);
    }
};

const menus: Menus = new Menus();

Object.keys(MENUS_CONTAINERS_MASK).forEach((containerName: string) => {
    menus.addContainer(containerName);
    Object.keys(MENUS_CONTAINERS_MASK[containerName]).forEach((menuName: string) => {
        menus.addMenu(containerName, menuName, new MENUS_CONTAINERS_MASK[containerName][menuName]());
    });
});

export { menus };