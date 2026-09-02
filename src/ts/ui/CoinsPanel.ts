import { coins } from "../modules/coins";
import { menus, SHOP_WINDOW_NAME } from "../modules/menus/menus";
import UiSprite from "./adaptive/UiSprite";
import EmptyButton from "./buttons/EmptyButton";
import { CounterPanel } from "./CounterPanel";

export class CoinsPanel extends CounterPanel {
    private plus: UiSprite = new UiSprite();
    private button: EmptyButton = new EmptyButton();

    private isShopAvailable: boolean = false;

    public update(): void {
        this.set(coins.get());
    }

    public shopIsAvailable(): void {
        if(this.isShopAvailable)return;
        this.isShopAvailable = true;
        this.text.position.x = 168;
        this.text.setWidth(85);
        this.addPlus();
        this.addButton();
    }

    public init(): void {
        super.init();
        this.icon.setTexture("ui", "coin");
    }

    protected addPlus(): void {
        const plus: UiSprite = this.plus;
        plus.setTexture("ui", "plus_coins");
        plus.setSize(42);
        plus.position.set(192, 0);
        plus.anchor.set(.5);
        this.wrap.addChild(plus);
    }

    protected addButton(): void {
        const width: number = 230,
            height: number = 80,
            button: EmptyButton = this.button;
        button.setSize(width, height);
        button.position.set(width * .5, height * .5);
        this.wrap.addChild(button);
        button.setCallback(() => {
            menus.open(SHOP_WINDOW_NAME);
        });
    }
};