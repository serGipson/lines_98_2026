import { events } from "../../logic/events";
import { GOODS_RECEIVED_EVENT, GoodsReceivedEvent, MECHANIC_UNLOCKED_EVENT, MechanicUnlockedEvent } from "../../logic/gameEvents";
import { screens } from "../../ui/screens";
import { MechanicScreen } from "./MechanicScreen";
import { ReceiveScreen } from "./ReceiveScreen";

let listening: boolean = false;

/** Opens the screens that game logic asks for through events. Call once at startup. */
export function listenForScreenRequests(): void {
    if(listening)return;
    listening = true;

    events.on(GOODS_RECEIVED_EVENT, (data: GoodsReceivedEvent) => {
        screens.open(ReceiveScreen, data);
    });

    events.on(MECHANIC_UNLOCKED_EVENT, (data: MechanicUnlockedEvent) => {
        screens.open(MechanicScreen, { mechanic: data.mechanic }).then(data.onClose);
    });
}
