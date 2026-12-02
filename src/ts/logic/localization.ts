import adapter from "../../adapter";
import { ONLY_ONE_LOCALE_FLAG } from "../../adapterConstants";
import { flags } from "./flags";
import { loader } from "./loader";

interface Config {
    default_language: string;
    languages: {
        [key: string]: string;
    };
}

export class Localization {
    constructor() {
        
    }

    public asyncGetLang(): Promise<string> {
        return adapter.getLangAsync()
            .then(() => {
                return this.getLang();
            });
    }

    public getLang(): string {
        if(!!flags.get(ONLY_ONE_LOCALE_FLAG)) {
            return flags.get(ONLY_ONE_LOCALE_FLAG);
        }

        let lang = adapter.getLang();
        const config = this.getConfig();
        lang = config.languages[lang] || config.default_language;
        return lang;
    }

    private getConfig(): Config {
        return loader.getConfig();
    }

    private texts: Record<string, string> = {};

    /** Called by the loader once the texts of the current language are loaded. */
    public setTexts(texts: Record<string, string> | undefined): void {
        this.texts = texts || {};
    }

    private getTexts(): Record<string, string> {
        return this.texts;
    }

    public get(key: string): string {
        return this.getTexts()?.[key] || "";
    }
};

export const localization = new Localization();