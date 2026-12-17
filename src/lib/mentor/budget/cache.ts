const validReceipts = new WeakSet<object>();
export function consumeCacheReceipt(receipt: object | undefined): boolean {
  if (!receipt || !validReceipts.has(receipt)) return false;
  validReceipts.delete(receipt);
  return true;
}

/** Cache-owned receipts; callers cannot turn arbitrary estimates into recorded cache hits. */
export function createMeteredCache<T>() {
  const values = new Map<string, T>();
  return {
    set(key: string, value: T) { values.set(key, value); },
    get(key: string) {
      const value = values.get(key);
      if (value === undefined) return undefined;
      const receipt = {};
      validReceipts.add(receipt);
      return { value: structuredClone(value), receipt };
    },
  };
}
