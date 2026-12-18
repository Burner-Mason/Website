// Burner Mason — product catalog authority.
// This file runs both in client browsers and in Node (backend functions).

(function (exports) {
  // Products are listed here with their attributes.
  // Images are built in ui.js using the bmProductImage / bmComingSoon helpers.
  const catalog = [
    {
      sku: "daily-glow-kit",
      name: "The Daily Glow Kit",
      group: "Glow Sets",
      price: 2800,
      priceId: "price_1OPWkwK09PWhC0Y8Y0glow01", // Stripe price ID for checkout
      blurb: "Your complete daily ritual for lips and hands.",
      desc: "Our daily essentials in one curated set. Keeps your lips hydrated with a high-shine oil, protects against harsh weather with our original winter-tested balm, and restores hardworking hands with our non-greasy daytime salve.",
      detail: "Contains: 1x Winter Balm (Original), 1x Lip Glow Oil, 1x Hand Salve (Day). Combined for the ultimate daily hydration ritual.",
      constituents: ["balm-original", "lip-oil", "salve-day"],
    },
    {
      sku: "balm-original",
      name: "Winter Balm (Original)",
      group: "Lips",
      price: 900,
      priceId: "price_1OPWkwK09PWhC0Y8Y0balm01",
      blurb: "The balm that started it all. Hardworking protection that won't go stiff.",
      desc: "Built from wild beeswax, jojoba, and avocado oils. We tested this formula through freezing Washington walks to make sure it holds up. No shine, no fragrance, just a thin, tough shield that stays put.",
      detail: "0.15 oz / 4.2g · Ingredients: Simmondsia Chinensis (Jojoba) Seed Oil, Persea Gratissima (Avocado) Oil, Cera Alba (Beeswax), Butyrospermum Parkii (Shea) Butter, Tocopherol (Vitamin E).",
    },
    {
      sku: "lip-oil",
      name: "Lip Glow Oil",
      group: "Lips",
      price: 1200,
      priceId: "price_1OPWkwK09PWhC0Y8Y0lipoil",
      blurb: "High gloss, zero stick. Avocado and camellia oils for deep hydration.",
      desc: "A rich, cushiony oil that gives a heavy glass shine without feeling tacky. Formulated with cold-pressed camellia seed oil to sink in and restore moisture, plus avocado oil to lock it down.",
      detail: "0.20 fl oz / 6ml · Ingredients: Camellia Oleifera (Camellia) Seed Oil, Persea Gratissima (Avocado) Oil, Ricinus Communis (Castor) Seed Oil, Limnanthes Alba (Meadowfoam) Seed Oil, Tocopherol (Vitamin E).",
    },
    {
      sku: "salve-day",
      name: "Hand Salve (Day)",
      group: "Hands",
      price: 1400,
      priceId: "price_1OPWkwK09PWhC0Y8Y0salvday",
      blurb: "Fast-absorbing barrier cream. Protects hands without leaving them greasy.",
      desc: "Formulated specifically for use during the day. Mango butter and grape seed oil form a light, protective layer that sinks in within seconds, so you can get back to work without smudging your screens.",
      detail: "2.0 oz / 57g · Ingredients: Aqua (Water), Vitis Vinifera (Grape) Seed Oil, Mangifera Indica (Mango) Seed Butter, Cetearyl Olivate, Sorbitan Olivate, Glycerin, Phenoxyethanol, Ethylhexylglycerin.",
    },
    {
      sku: "salve-night",
      name: "Hand Salve (Night)",
      group: "Hands",
      price: 1600,
      priceId: "price_1OPWkwK09PWhC0Y8Y0salvngt",
      blurb: "Deep recovery balm. Shea butter and rosehip oil to repair overnight.",
      desc: "A heavy, restorative salve built to heal raw, cracked, or dry hands while you sleep. Packed with organic shea butter and cold-pressed rosehip oil to rebuild the moisture barrier before morning.",
      detail: "2.0 oz / 57g · Ingredients: Butyrospermum Parkii (Shea) Butter, Rosa Canina (Rosehip) Seed Oil, Jojoba Esters, Cera Alba (Beeswax), Tocopherol (Vitamin E), Anthemis Nobilis (Chamomile) Flower Oil.",
    },
    {
      sku: "sanitizer-mist",
      name: "Sanitizer Mist",
      group: "Hands",
      comingSoon: true,
      blurb: "Coming soon: Soft hands, no tight skin. 70% alcohol mist with aloe and glycerin.",
      desc: "We wanted a sanitizer that didn't feel like paint stripper. This fine mist meets FDA guidelines with 70% USP ethyl alcohol, but keeps your hands soft with aloe vera leaf juice and vegetable glycerin.",
      detail: "1.7 fl oz / 50ml · Ingredients: Ethyl Alcohol (70% v/v), Aqua (Water), Aloe Barbadensis Leaf Juice, Glycerin, Tocopheryl Acetate (Vitamin E).",
    },
  ];

  exports.BM_CATALOG = catalog;
})(typeof exports === "undefined" ? window : exports);
