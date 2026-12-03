import { events } from "../../logic/events";
import { GOODS_RECEIVED_EVENT, GoodsReceivedEvent, MECHANIC_UNLOCKED_EVENT, MechanicUnlockedEvent } from "../../logic/gameEvents";
import { screens } from "../../ui/screens";
import { ReceiveScreen } from "../screens/ReceiveScreen";
import { menus } from "./menus";
import { OPEN_NEW_MECHANIC_WINDOW_NAME } from "./menusList";

let listening: boolean = false;

/** Opens the windows that game logic asks for through events. Call once at startup. */
export function listenForMenuRequests(): void {
    if(listening)return;
    listening = true;

    events.on(GOODS_RECEIVED_EVENT, (data: GoodsReceivedEvent) => {
        screens.open(ReceiveScreen, data);
    });

    events.on(MECHANIC_UNLOCKED_EVENT, (data: MechanicUnlockedEvent) => {
        menus.open(OPEN_NEW_MECHANIC_WINDOW_NAME, data.mechanic, data.onClose);
    });
}
