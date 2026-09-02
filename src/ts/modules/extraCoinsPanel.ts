import { CoinsPanel } from "../ui/CoinsPanel";

export class ExtraCoinsPanel extends CoinsPanel {
    constructor() {
        super();
    }

    public show(): void {
        super.show();
        this.update();
    }

    protected addPlus(): void {
    }

    protected addButton(): void {
    }
};

export const extraCoinsPanel: ExtraCoinsPanel = new ExtraCoinsPanel();