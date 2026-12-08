import { authorizedVideoAssetSchema, type AuthorizedVideoAsset } from "./schema";

/** In-memory authorized media registry. Production would use durable storage. */
export function createVideoAssetRegistry(seed: readonly AuthorizedVideoAsset[] = []) {
  const assets = new Map<string, AuthorizedVideoAsset>();
  for (const asset of seed) {
    const parsed = authorizedVideoAssetSchema.parse(asset);
    assets.set(parsed.id, parsed);
  }

  return {
    register(asset: AuthorizedVideoAsset) {
      const parsed = authorizedVideoAssetSchema.parse(asset);
      if (!parsed.permissionRecordId.trim()) {
        throw new Error("Permission record is required before registration");
      }
      assets.set(parsed.id, parsed);
      return structuredClone(parsed);
    },
    get(id: string) {
      const asset = assets.get(id);
      return asset ? structuredClone(asset) : undefined;
    },
    list() {
      return [...assets.values()].map(asset => structuredClone(asset));
    },
    require(id: string) {
      const asset = assets.get(id);
      if (!asset) throw new Error(`Unknown or unauthorized video asset: ${id}`);
      return structuredClone(asset);
    },
  };
}

export type VideoAssetRegistry = ReturnType<typeof createVideoAssetRegistry>;
