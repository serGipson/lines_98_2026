import { Container, Sprite } from "pixi.js";
import adapter from "../../../adapter";
import type { SoundName } from "../../../res/resources";
import { SECOND } from "../../constants";
import { CountedType } from "../../interfaces";
import { ads } from "../../logic/ads";
import { COINS_CURRENCY_TYPE, REWARD_CURRENCY_TYPE } from "../../logic/currencies";
import { GoodsReceivedEvent } from "../../logic/gameEvents";
import { storage } from "../../logic/storages/storage";
import { buildUi, UiTree } from "../../ui/buildUi";
import { BACKDROP_ID, Screen, WINDOWS_LAYER } from "../../ui/screens";
import { easeBackIn, easeBackOut, tween, wait } from "../../ui/tween";
import { findTextureByPath } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import UiText from "../adaptive/UiText";
import { sound } from "../audio/sound";
import goodsItemUi from "../layouts/goodsItem.json";
import receiveScreenUi from "../layouts/receiveScreen.json";
import { particles } from "../particles";

const POP_SOUNDS: Array<SoundName> = ["pop_1", "pop_2", "pop_3", "pop_4"];

/** Icon of a kind of goods; kinds without one show only the count. */
const GOODS_ICONS: Record<string, string> = {
    [COINS_CURRENCY_TYPE]: "ui/coin",
    [REWARD_CURRENCY_TYPE]: "ui/rewarded"
};

interface GoodsItem {
    good: CountedType;
    tree: UiTree;
}

/** Shows what the player got; "x2" doubles it for a rewarded ad (see layouts/receiveScreen.json). */
export class ReceiveScreen extends Screen<GoodsReceivedEvent> {
    public static readonly layer: string = WINDOWS_LAYER;
    protected readonly name: string = "receiveScreen";
    protected readonly data: UiNodeData = receiveScreenUi as UiNodeData;

    private items: Array<GoodsItem> = [];
    private canDouble: boolean = false;

    private get goods(): Container {
        return this.ui.get("goods");
    }

    private get takeButton(): UiButton {
        return this.ui.get<UiButton>("takeButton");
    }

    private get doubleButton(): UiButton {
        return this.ui.get<UiButton>("doubleButton");
    }

    protected onCreate(): void {
        this.takeButton.setCallback(() => this.close());
        this.doubleButton.setCallback(() => this.double());
    }

    protected onOpen(props: GoodsReceivedEvent): void {
        this.canDouble = !!props.canDouble && adapter.advertising.isRewardedAvailableNow();
        this.doubleButton.visible = this.canDouble;
        // Hidden from the layout too, so the take button stays in the middle.
        this.doubleButton.layout = { display: this.canDouble ? "flex" : "none" };
        this.takeButton.setEnabled(true);
        this.doubleButton.setEnabled(true);
        this.createItems(props.goods);
        sound.play(props.sound ? { key: props.sound.key as SoundName, volume: props.sound.volume } : { key: "progress" });
    }

    protected onClosed(): void {
        this.clearItems();
    }

    protected async animateIn(): Promise<void> {
        const backdrop: Container = this.ui.get(BACKDROP_ID),
            buttons: Array<UiButton> = this.visibleButtons();

        backdrop.alpha = 0;
        this.items.forEach((item) => item.tree.root.scale.set(0));
        buttons.forEach((button) => button.scale.set(0));

        await Promise.all([
            tween(backdrop, { alpha: 1 }, { duration: 400 }),
            ...this.items.map((item, index) => this.popItem(item, index))
        ]);
        await Promise.all(buttons.map((button) => tween(button.scale, { x: 1, y: 1 }, { duration: 400, ease: easeBackOut })));
    }

    protected async animateOut(): Promise<void> {
        await Promise.all([
            tween(this.ui.get(BACKDROP_ID), { alpha: 0 }, { duration: 300 }),
            ...this.visibleButtons().map((button) => tween(button.scale, { x: 0, y: 0 }, { duration: 300, ease: easeBackIn })),
            ...this.items.map((item) => tween(item.tree.root.scale, { x: 0, y: 0 }, { duration: 300, ease: easeBackIn }))
        ]);
    }

    private visibleButtons(): Array<UiButton> {
        return [this.takeButton, this.doubleButton].filter((button) => button.visible);
    }

    private async popItem(item: GoodsItem, index: number): Promise<void> {
        await wait(Math.pow(index, .75) * 250);
        sound.play({ key: POP_SOUNDS[index % POP_SOUNDS.length] });
        this.burst(item);
        await tween(item.tree.root.scale, { x: 1, y: 1 }, { duration: 400, ease: easeBackOut });
    }

    /** Sparks from the middle of the item. */
    private burst(item: GoodsItem): void {
        const box = item.tree.root.layout?.computedLayout;
        if(!box)return;
        const color: number = item.good.type === COINS_CURRENCY_TYPE ? 0x00ff00 : 0xffff00,
            // Through world coordinates: particles' own lookup ignores layout positions.
            center = particles.toLocal(this.goods.toGlobal({ x: box.left + box.width * .5, y: box.top + box.height * .5 }));
        particles.anim({
            x: center.x,
            y: center.y,
            isLocal: true,
            time: { min: SECOND, max: SECOND * 1.5 },
            count: 20,
            alpha: 1,
            color: [color, 0xffffff],
            size: { min: 7, max: 12 },
            speed: { min: 300, max: 500 },
            radius: { min: 0, max: 20 },
            gravity: 200,
            slowdown: 2,
            end: { alpha: 1, size: 0 }
        });
    }

    private createItems(goods: Array<CountedType>): void {
        this.clearItems();
        this.items = goods.map((good: CountedType) => {
            const tree: UiTree = buildUi(goodsItemUi as UiNodeData, { name: "goodsItem" });
            this.showGood(tree, good);
            this.goods.addChild(tree.root);
            return { good: { ...good }, tree };
        });
    }

    private showGood(tree: UiTree, good: CountedType): void {
        const icon: Sprite = tree.get<Sprite>("icon"),
            iconPath: string | undefined = GOODS_ICONS[good.type];
        icon.visible = !!iconPath;
        icon.layout = { display: iconPath ? "flex" : "none" };
        if(iconPath)icon.texture = findTextureByPath(iconPath);
        // A rewarded ad is shown by its icon alone.
        tree.get<UiText>("count").setText(good.type === REWARD_CURRENCY_TYPE ? "" : String(good.count));
    }

    private clearItems(): void {
        this.items.splice(0).forEach((item) => item.tree.destroy());
    }

    private async double(): Promise<void> {
        this.takeButton.setEnabled(false);
        this.doubleButton.setEnabled(false);
        try {
            await ads.showReward();
            sound.play({ key: "collect", volume: 1 });
            this.items.forEach((item) => {
                if(!storage.has(item.good.type))return;
                storage.add(item.good.type, item.good.count);
                item.good.count *= 2;
                this.showGood(item.tree, item.good);
            });
            storage.save();
        } catch(error) {
            sound.play({ key: "wrong", volume: .5 });
        }
        await tween(this.doubleButton.scale, { x: 0, y: 0 }, { duration: 300, ease: easeBackIn });
        this.doubleButton.visible = false;
        this.doubleButton.layout = { display: "none" };
        this.takeButton.setEnabled(true);
    }
}
