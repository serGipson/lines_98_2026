// Build-time constants injected by vite.config.ts (`define`).

declare const process: {
    env: {
        NODE_ENV: "development" | "production";
        MODE: "development" | "production";
        PLATFORM: string;
        ONLY_ONE_LOCALE: string | undefined;
        /** The game's code for this platform, made in vite.config.ts (createGameCode). */
        GAME_CODE: string;
        ADAPTER_PARAMS: any;
    };
};

/** Changes on every build; used to cache-bust json/config.json. */
declare const __BUILD_HASH__: string;

/** Version info for the console (see src/buildInfo.ts). */
declare const __BUILD_INFO__: import("./buildInfo").BuildInfo;

/** The current platform's adapter class (src/adapters/<PLATFORM>Adapter.js). */
declare module "virtual:platform-adapter" {
    const AdapterClass: new (params: any) => import("./adapterInterfaces").Adapter;
    export default AdapterClass;
}
