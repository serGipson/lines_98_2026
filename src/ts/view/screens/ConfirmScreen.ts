import { Text } from "pixi.js";
import { localization } from "../../logic/localization";
import { POPUPS_LAYER, Screen } from "../../ui/screens";
import { findTextureByPath } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import confirmScreenUi from "../layouts/confirmScreen.json";

export interface ConfirmScreenProps {
    /** Localization keys; the layout's texts stay where one isn't given. */
    titleKey?: string;
    messageKey?: string;
    confirmKey?: string;
    /** Icon on the confirm button, e.g. "ui/refresh". */
    confirmIcon?: string;
}

/** Yes / no question; resolves true when the player confirms (see layouts/confirmScreen.json). */
export class ConfirmScreen extends Screen<ConfirmScreenProps, boolean> {
    public static readonly layer: string = POPUPS_LAYER;
    protected readonly name: string = "confirmScreen";
    protected readonly data: UiNodeData = confirmScreenUi as UiNodeData;

    /** The layout's own texts, so a question without some key doesn't keep the last one's. */
    private defaults: { title: string; message: string; confirm: string } = { title: "", message: "", confirm: "" };

    protected onCreate(): void {
        this.defaults = {
            title: this.ui.get<Text>("title").text,
            message: this.ui.get<Text>("message").text,
            confirm: this.ui.get<UiButton>("confirmButton").getText()
        };
        this.ui.get<UiButton>("cancelButton").setCallback(() => this.close(false));
        this.ui.get<UiButton>("confirmButton").setCallback(() => this.close(true));
    }

    protected onOpen(props: ConfirmScreenProps): void {
        const message: Text = this.ui.get<Text>("message"),
            confirmButton: UiButton = this.ui.get<UiButton>("confirmButton");
        this.ui.get<Text>("title").text = props.titleKey ? localization.get(props.titleKey) : this.defaults.title;
        message.text = props.messageKey ? localization.get(props.messageKey) : this.defaults.message;
        message.visible = message.text.length > 0;
        message.layout = { display: message.visible ? "flex" : "none" };
        confirmButton.setText(props.confirmKey ? localization.get(props.confirmKey) : this.defaults.confirm);
        confirmButton.setIcon(props.confirmIcon ? findTextureByPath(props.confirmIcon) : null);
    }
}
