import { SECOND } from "./constants";
import { flags } from "./modules/flags";

export function domainLock(): void {
    const domain: string = window.location.href,
        key: string = keyToString(flags.get("key") || []);

    console.log({
        domain,
        key
    });

    if(!key || domain.includes(key))return;
    
    setTimeout(() => {
        window.location.href = keyToString(flags.get("url") || []);
    }, SECOND * (Math.random() * 10 + 10));
};

function keyToString(key: Array<number>): string {
    return key.map((item: number) => String.fromCharCode(item)).join("");
};