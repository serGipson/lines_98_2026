import { Adapter } from "./adapterInterfaces";

export const PLATFORM = process.env.PLATFORM || "";
const adapterName = `${PLATFORM}Adapter.js`;
const adapterParams: any = process.env.ADAPTER_PARAMS || {};
const ctx = (require as any).context("./ts/adapters", false, /Adapter\.js$/);
const AdapterClass = ctx(`./${adapterName}`).default;
const adapter: Adapter = new AdapterClass(adapterParams);

export default adapter;