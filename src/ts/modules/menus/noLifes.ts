import { getNewPromiseObject } from "../../helpingFunctiouns";
import { lifesLogic } from "../lifesLogic";
import { BUY_LIFES_OFFER_WINDOW_NAME, menus } from "./menus";

export function noLifes(): Promise<any> {
    const { promise, resolve, reject } = getNewPromiseObject();

    menus.open(BUY_LIFES_OFFER_WINDOW_NAME, () => {
        if(lifesLogic.getLifesCount() > 0) {
            resolve();
        } else {
            reject();
        }
    });

    return promise;
};

export function checkLifes(): Promise<any> {
    if(lifesLogic.getLifesCount() > 0)return Promise.resolve();
    return noLifes();
};