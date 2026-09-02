export const MODE = process.env.NODE_ENV;
export const IS_DEV = MODE === 'development';
export const IS_PROD = !IS_DEV;

const BASE_PLATFORM = "Base";
const YANDEX_PLATFORM = "Yandex";
const OK_PLATFORM = "Ok";
const VK_PLATFORM = "Vk";
const PLAYGAMA_PLATFORM = "Playgama";
const GAMEDISTRIBUTION_PLATFORM = "GameDistribution";
const CRAZYGAMESBASIC_PLATFORM = "CrazyGamesBasic";
const CRAZYGAMES_PLATFORM = "CrazyGames";
const YANDEXTEST_PLATFORM = "YandexTest";
const ANDROID_PLATFORM = "Android";
const YOUTUBE_PLATFORM = "Youtube";

export const PLATFORM = process.env.PLATFORM || BASE_PLATFORM;

export const SPECIAL_INDEX_TEMPLATE_PLATFORMS = [YOUTUBE_PLATFORM];


export const DEFINES = {};
export const COPY_PLUGIN_PATTERNS = [];

export const LOCALE_IMAGES = ["src/assets/images/logo_${locale}.png"];
export const LOCALE_JSON = ["src/assets/json/localizations/${locale}/"];