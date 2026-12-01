import { Adapter } from "./adapterInterfaces";
// Resolved at build time to src/ts/adapters/<PLATFORM>Adapter.js (see vite.config.ts).
import AdapterClass from "virtual:platform-adapter";

export const PLATFORM = process.env.PLATFORM || "";
const adapterParams: any = process.env.ADAPTER_PARAMS || {};
const adapter: Adapter = new AdapterClass(adapterParams);

export default adapter;