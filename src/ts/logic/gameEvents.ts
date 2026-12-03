import { CountedType } from "../interfaces";
import { events } from "./events";

/*
 * What the game logic tells the view. Logic only announces what happened;
 * the view decides how to show it (see view/screens/screenRequests.ts).
 */

/** The player got goods (a purchase, an exchange, an achievement prize). */
export const GOODS_RECEIVED_EVENT: string = "goodsReceived";

export interface GoodsReceivedEvent {
    goods: Array<CountedType>;
    /** Sound to play instead of the default one. */
    sound?: { key: string; volume: number };
    /** Offer to double the goods for a rewarded ad. */
    canDouble?: boolean;
};

/** A new game mechanic became available. `onClose` must be called once the player has seen it. */
export const MECHANIC_UNLOCKED_EVENT: string = "mechanicUnlocked";

export interface MechanicUnlockedEvent {
    mechanic: string;
    onClose: () => void;
};

export function emitGoodsReceived(data: GoodsReceivedEvent): void {
    events.emit(GOODS_RECEIVED_EVENT, data);
}

export function emitMechanicUnlocked(data: MechanicUnlockedEvent): void {
    events.emit(MECHANIC_UNLOCKED_EVENT, data);
}
