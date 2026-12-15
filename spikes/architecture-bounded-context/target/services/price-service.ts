// SSOT: Target Price Service operations over Price Domain Logic.
// Separate from the Domain Object model; takes and returns only Domain Objects.

import type { Price, Prices, PublishDate } from "../domains/price.ts";

/** Cutover moment applied as validTo on superseded Prices and validFrom on newly produced Prices. */
export interface EffectiveAt {}

/** Pure transformation applied to each Price in a bulk update (produces a new immutable Price). */
export interface PriceMutator {
  apply(price: Price): Price;
}

export interface PriceService {
  /**
   * Applies mutator to every Price in prices and returns a Prices collection of equal cardinality:
   * - each superseded Price receives validTo = when
   * - each new Price receives validFrom = when and visibleFrom = publish
   */
  bulkUpdate(
    prices: Prices,
    mutator: PriceMutator,
    when: EffectiveAt,
    publish: PublishDate,
  ): Prices;
}
