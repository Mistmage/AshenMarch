// Merchants: a merchant is effectively a query over units / items / relics,
// plus optional stock rules and special effects (discounts, boxes, etc.).
//
// Right now only the camp shop uses them: `activeMerchantFor(state)` returns
// the unit-merchant and item-merchant for the current shop tier. Each
// merchant defines its stock pool + any effect hooks the engine can apply.
//
// Adding a new merchant (e.g. a special vendor that sells demon/undead stock)
// = add a record here; the camp will pick it up by `id`.

export const MERCHANTS = {
  // Unit merchant
  wanderer: {
    id: 'wanderer',
    kind: 'units',
    name: 'Wandering Merchant',
    emoji: '🧳',
    desc: 'Sells mercenaries. Stock scales with the shop tier.',
    variants: {
      1: { stockTier: 1, effects: [] },
      2: { stockTier: 2, effects: [] },
      3: { stockTier: 3, effects: [] }
    }
  },
  // Item merchant
  apothecary: {
    id: 'apothecary',
    kind: 'items',
    name: 'Apothecary',
    emoji: '⚗️',
    desc: 'Sells provisions. Stock scales with the shop tier.',
    variants: {
      1: { stockTier: 1, effects: [] },
      2: { stockTier: 2, effects: [] },
      3: { stockTier: 3, effects: [] }
    }
  }
};

export const UNIT_MERCHANT = MERCHANTS.wanderer;
export const ITEM_MERCHANT = MERCHANTS.apothecary;

/**
 * Resolve which merchant serves the camp at a given shop tier.
 * Returns `{ merchant, variant }`. Future: a special merchant can override
 * the default by `id`.
 */
export function activeMerchantFor(state, kind) {
  const m = kind === 'items' ? ITEM_MERCHANT : UNIT_MERCHANT;
  const tier = state.tier ?? 1;
  const variant = m.variants[tier] || m.variants[3] || m.variants[1];
  return { merchant: m, variant };
}
