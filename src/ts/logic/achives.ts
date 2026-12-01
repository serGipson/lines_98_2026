import adapter from "../../adapter";
import { MAIN_LEADERBOARD_ID } from "../constants";
import { uniqueArray } from "../helpingFunctiouns";
import { Achive, AchiveInfo, CountedType } from "../interfaces";
import { COINS_CURRENCY_TYPE } from "../view/ui/TypedCurrencyCounter";
import { ACHIVES_LIST } from "./achivesList";
import { coverContainer } from "../view/coverContainer";
import { loader } from "./loader";
import { localization } from "./localization";
import { menus } from "../view/menus/menus";
import { RECEIVE_WINDOW_NAME } from "../view/menus/menusList";
import { notifications } from "../view/notifications";
import { storage } from "./storages/storage";
import { ACHIVES_STORAGE_KEY, REACHED_ACHIVES_STORAGE_KEY, SHOWN_ACHIVES_STORAGE_KEY } from "./storages/storageItems";
import { receiveGoods } from "./exchanger/exchangerFunctions";

export const ACHIVE_STATUS_NOT_COMPLETED: string = "not_completed";
export const ACHIVE_STATUS_COMPLETED: string = "completed";
export const ACHIVE_STATUS_CLAIMED: string = "claimed";

export class Achives {
    private sortedAchives: Array<string> = [];

    public constructor(readonly achivesList: Record<string, Achive>) {
        loader.loadResourcesPackage("first").then(() => {
            this.sortAchives();
            this.update();
        });
    }

    public isAchive(achiveKey: string): boolean {
        return this.achivesList[achiveKey] !== undefined;
    }

    public update(): void {
        this.getNotShownAchivesKeys().forEach((achiveKey: string) => {
            this.addShownAchiveKey(achiveKey);
            this.showAchive(achiveKey);
        });
    }

    private showAchive(achiveKey: string): void {
        if(!this.isAchive(achiveKey))return;
        const achiveInfo: AchiveInfo = this.getAchiveInfo(achiveKey);
        notifications.add({
            title: achiveInfo.title,
            text: achiveInfo.description,
            image: {
                texture: "achives",
                frame: achiveInfo.icon || "star"
            }
        });
    }

    private addShownAchiveKey(achiveKey: string): void {
        if(!this.isAchive(achiveKey))return;
        if(this.getShownAchivesKeys().includes(achiveKey))return;
        storage.add(SHOWN_ACHIVES_STORAGE_KEY, achiveKey);
        storage.localSave();
    }

    private getShownAchivesKeys(): Array<string> {
        return uniqueArray(storage.get(SHOWN_ACHIVES_STORAGE_KEY));
    }

    public getNotShownAchivesKeys(): Array<string> {
        const shownAchivesKeys: Array<string> = this.getShownAchivesKeys();
        return this.getNotReceivedAchivesKeys().filter((achiveKey: string) => !shownAchivesKeys.includes(achiveKey));
    }

    public getPrize(achiveKey: string): Array<CountedType> {
        return this.getAchive(achiveKey)?.prize || [
            {
                type: COINS_CURRENCY_TYPE,
                count: 100
            }
        ];
    }

    public getAllAchivesKeys(): Array<string> {
        return Object.keys(this.achivesList);
    }

    public getAchivesCount(): number {
        return this.getAllAchivesKeys().length;
    }

    public getSortedAchivesKeys(): Array<string> {
        if(this.sortedAchives.length === 0)this.sortAchives();
        return this.sortedAchives.slice();
    }

    public sortAchives(): void {
        const completed: Array<string> = this.getNotReceivedAchivesKeys(),
            received: Array<string> = this.getReceivedAchivesKeys(),
            progress: Array<string> = this.getAllAchivesKeys()
                .filter((achiveKey: string) => !completed.includes(achiveKey) && !received.includes(achiveKey))
                .sort((a: string, b: string) => this.getProgress(b) / this.getTarget(b) - this.getProgress(a) / this.getTarget(a));

        this.sortedAchives = [...completed, ...progress, ...received];
    }

    public getNotReceivedAchivesKeys(): Array<string> {
        return Object.keys(this.achivesList).filter((achiveKey: string) => !this.isReceived(achiveKey) && this.isReached(achiveKey));
    }

    public hasNotReceivedAchives(): boolean {
        return this.getNotReceivedAchivesKeys().length > 0;
    }

    public reach(achiveKey: string): boolean {
        if(!this.isAchive(achiveKey))return false;
        if(this.isReached(achiveKey))return false;
        this.addToReachedList(achiveKey);
        this.sortAchives();
        this.update();
        return true;
    }

    public async receive(achiveKey: string): Promise<void> {
        if(!this.isAchive(achiveKey))return;
        if(this.isReceived(achiveKey) || !this.isReached(achiveKey))return;
        this.removeFromReachedList(achiveKey);

        adapter.happytime();

        coverContainer.show();

        const prize: Array<CountedType> = await this.receivePrize(achiveKey);

        coverContainer.hide();

        menus.open(RECEIVE_WINDOW_NAME, {
            goods: prize
        });
        storage.set(ACHIVES_STORAGE_KEY, uniqueArray([...storage.get(ACHIVES_STORAGE_KEY), achiveKey]));
        storage.localSave();

        adapter.leaderboards.setExtraData(MAIN_LEADERBOARD_ID, {
            achives: this.getReceivedAchivesCount()
        });

        this.sortAchives();
        this.update();
    }

    private async receivePrize(achiveKey: string): Promise<Array<CountedType>> {
        const prize: Array<CountedType> = this.getPrize(achiveKey);
        await receiveGoods(prize);
        return prize;
    }

    public isReached(achiveKey: string): boolean {
        if(this.isReceived(achiveKey))return true;
        return this.isInReachedList(achiveKey) || this.isReachedByTarget(achiveKey);
    }

    public getReceivedAchivesKeys(): Array<string> {
        return uniqueArray(storage.get(ACHIVES_STORAGE_KEY));
    }

    public getReceivedAchivesCount(): number {
        return this.getReceivedAchivesKeys().length;
    }

    public isReceived(achiveKey: string): boolean {
        return this.getReceivedAchivesKeys().includes(achiveKey);
    }

    public getProgress(achiveKey: string): number {
        if(this.isReceived(achiveKey) || this.isInReachedList(achiveKey))return this.getAchive(achiveKey)?.target || 1;
        return this.getAchive(achiveKey)?.getProgress?.() || 0;
    }

    public getTarget(achiveKey: string): number {
        return this.getAchive(achiveKey)?.getTarget?.() || this.getAchive(achiveKey)?.target || 1;
    }

    public getAchive(achiveKey: string): Achive | undefined {
        return this.achivesList[achiveKey];
    }

    public getAchiveInfo(achiveKey: string): AchiveInfo {
        return {
            key: achiveKey,
            title: localization.get("achive_[" + achiveKey + "]_title"),
            description: localization.get("achive_[" + achiveKey + "]_description"),
            target: this.getTarget(achiveKey),
            progress: this.getProgress(achiveKey),
            prize: this.getPrize(achiveKey),
            status: this.isReceived(achiveKey) ? ACHIVE_STATUS_CLAIMED : this.isReached(achiveKey) ? ACHIVE_STATUS_COMPLETED : ACHIVE_STATUS_NOT_COMPLETED,
            icon: this.getAchive(achiveKey)?.icon || "star"
        };
    }

    private isInReachedList(achiveKey: string): boolean {
        return storage.get(REACHED_ACHIVES_STORAGE_KEY).includes(achiveKey);
    }

    private isReachedByTarget(achiveKey: string): boolean {
        return this.getTarget(achiveKey) <= this.getProgress(achiveKey);
    }

    private addToReachedList(achiveKey: string): boolean {
        if(this.isInReachedList(achiveKey))return false;
        storage.add(REACHED_ACHIVES_STORAGE_KEY, achiveKey);
        storage.localSave();
        return true;
    }

    private removeFromReachedList(achiveKey: string): void {
        storage.set(REACHED_ACHIVES_STORAGE_KEY, storage.get(REACHED_ACHIVES_STORAGE_KEY).filter((key: string) => key !== achiveKey));
    }
};

export const achives: Achives = new Achives(ACHIVES_LIST);