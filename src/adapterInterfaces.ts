export interface Adapter {
    init: () => Promise<void>;
    loading: (value: number) => void;
    gameReady: () => void;
    isSoundEnabled: () => boolean;
    isPaused: () => boolean;
    getLang: () => string;
    getLangAsync: () => Promise<string>;
    happytime: () => void;
    gameplayStart: () => void;
    gameplayStop: () => void;
    getServerTime: () => Promise<number>;
    domainlock: (url?: string) => void;
    getGameCode: () => string;
    getFlag: (flag: string) => any;

    on: (event: string, callback: () => void) => void;
    off: (event: string, callback: () => void) => void;

    player: Player,
    storage: Storage,
    advertising: Advertising,
    leaderboard: Leaderboard,
    leaderboards: Leaderboards,
    purchase: Purchase,
    session: Session,

    joinGroup: SubModule,
    inviteFriends: SubModule,
    makePost: SubModule,
    subscribeToEvents: SubModule,
    makeReview: SubModule,
    setShortcut: SubModule,
    addToFavorites: SubModule,
    makeStories: SubModule,
    share: SubModule,
    recommend: SubModule,
    setRecord: SubModule,

    analytics?: any,

    options?: any
};

export interface Player {
    isAuthAvailable: () => boolean;
    isAuth: () => boolean;
    auth: () => Promise<void>;
    getId: () => string;
    getName: () => string;
    getAvatar: () => string;
};

export interface Storage {
    get: (keys: string[]) => Promise<Array<any>>;
    set: (data: any) => Promise<void>;
    getLocalStorage: () => Storage;
};

export interface Advertising {
    showPreroll: () => Promise<void>;
    showRewarded: () => Promise<void>;
    isRewardedAvailableNow: () => boolean;
    showInterstitial: () => Promise<void>;
    showBanner: () => Promise<void>;
    hideBanner: () => Promise<void>;

    isAdaptiveBannerAvailable: () => boolean;
    setAdaptiveBannersAreas: (areas: Array<Area>) => void;
    showAllAdaptiveBanners: () => void;
    hideAllAdaptiveBanners: () => void;
    setAdaptiveBannersVisibility: (array: Array<boolean>) => void;
};

export interface Area {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Leaderboard {
    isAvailable: () => boolean;
    getScore: () => Promise<number>;
    setScore: (score: number) => Promise<void>;
    addScore: (v: number) => Promise<void>;
    setExtraData: (data: any) => Promise<void>;
    getEntries: (top_limit?: number, nearby_limit?: number) => Promise<Array<Entry>>;
    getEntry: () => Promise<Entry>;
};

export interface Leaderboards {
    isAvailable: () => boolean;
    getScore: (leaderboard_id: string | undefined) => Promise<number>;
    setScore: (leaderboard_id: string | undefined, score: number) => Promise<void>;
    addScore: (leaderboard_id: string | undefined, v: number) => Promise<void>;
    setExtraData: (leaderboard_id: string | undefined, data: any) => Promise<void>;
    getEntries: (leaderboard_id: string | undefined, top_limit?: number, nearby_limit?: number) => Promise<Array<Entry>>;
    getEntry: (leaderboard_id: string | undefined) => Promise<Entry>;
};

export interface Entry {
    score: number,
    rank: number,
    id: string,
    avatar: string,
    title: string,
    extra_data?: any
}

export interface Purchase {
    isAvailable: () => boolean;
    getCurrency: (v?: number) => string;
    getCatalog: () => Promise<Array<CatalogItem>>;
    buy: (id: string) => Promise<PurchaseData>;
    getPurchases: () => Promise<Array<PurchaseData>>;
    consumePurchase: (purchaseToken: string) => Promise<void>;
};

export interface CatalogItem {
    id: string,
    price: number,
    title?: string,
    description?: string,
    photo_url?: string
};

export interface PurchaseData {
    productID: string,
    purchaseToken: string
};

export interface Session {
    open: () => Promise<void>;
    showPopup: () => void;
};

export interface SubModule {
    isAvailable: () => boolean;
    act: (options: any) => Promise<void>;
    getStatus: () => boolean;
    shouldAct: () => boolean;
};