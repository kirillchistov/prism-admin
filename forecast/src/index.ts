export {
  CHANNELS,
  channelByKey,
  channelsFor,
  MAX_HORIZON_WEEKS,
  MEDICAL_AD_WARNING,
  MIN_READABLE_WEEKS,
} from "./channels.ts";
export { buildLocalForecast, callsFromSpend, channelKeysFor } from "./scenarios.ts";
export type {
  CallRange,
  ChannelDefinition,
  ChannelKey,
  CurrentChannelFact,
  Evidence,
  LocalBrief,
  LocalCategory,
  LocalForecast,
  LocalScenario,
  ScenarioId,
  ScenarioLine,
} from "./types.ts";
