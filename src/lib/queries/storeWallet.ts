/** Coins only: the API may still send retired ticket fields for old clients, and they are dropped here. */
export interface StoreWallet {
  coins: number;
  /** Coins still owed after a refund. Not cached. */
  coinDebt?: number;
}

/** Every wallet a response carries goes through here before it reaches the cache. */
export function toStoreWallet(response: { coins: number; coinDebt?: number | null }): StoreWallet {
  return {
    coins: response.coins,
    ...(typeof response.coinDebt === "number" ? { coinDebt: response.coinDebt } : {}),
  };
}
