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

    private getTexts(): any {
        return loader.getResource("texts");
    }

    public get(key: string): string {
        return this.getTexts()?.[key] || "";
    }
};

export const localization = new Localization();