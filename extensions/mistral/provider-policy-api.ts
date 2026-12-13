import type {
  ProviderModelRouteResolution,
  ProviderResolveModelRoutesContext,
} from "openclaw/plugin-sdk/provider-model-types";
import manifest from "./openclaw.plugin.json" with { type: "json" };

export const MISTRAL_SMALL_LATEST_ID = "mistral-small-latest";
export const MISTRAL_SMALL_4_ID = "mistral-small-2603";
export const MISTRAL_MEDIUM_3_5_ID = "mistral-medium-3-5";

// A reasoning row maps each thinking level to its `reasoning_effort`. Rows offer `adaptive`
// through `compat.adaptiveThinking`, and Mistral serves it as `high`.
const REASONING_EFFORT_MAPS: ReadonlyMap<string, Record<string, string>> = new Map(
  manifest.modelCatalog.providers.mistral.models.flatMap((row) => {
    if (!row.thinkingLevelMap) {
      return [];
    }
    const { max, ...levels } = row.thinkingLevelMap;
    return [[row.id, { ...levels, adaptive: "high", max }]];
  }),
);

export function resolveMistralReasoningEffortMap(
  modelId: string | undefined,
): Record<string, string> | undefined {
  return modelId === undefined ? undefined : REASONING_EFFORT_MAPS.get(modelId);
}

export function resolveModelRoutes(
  context: ProviderResolveModelRoutesContext,
): ProviderModelRouteResolution | null {
  const { baseUrl, api } = manifest.modelCatalog.providers.mistral;
  if (
    context.provider !== "mistral" ||
    context.capability ||
    context.routeIntent?.runtimeId === "acp-vibe" ||
    context.requestTransportOverrides === "present" ||
    [context.configuredModel, context.configuredProvider, ...(context.observedRoutes ?? [])].some(
      (route) =>
        (route?.api != null && route.api !== api) ||
        (route?.baseUrl != null &&
          (typeof route.baseUrl !== "string" ||
            route.baseUrl.trim().replace(/\/+$/, "") !== baseUrl)),
    )
  ) {
    return null;
  }
  return {
    kind: "routes",
    routes: [
      {
        api,
        baseUrl,
        authRequirement: "api-key",
        requestTransportOverrides: "none",
        runtimePolicy: { compatibleIds: ["openclaw", "acp-vibe"] },
      },
    ],
  };
}
