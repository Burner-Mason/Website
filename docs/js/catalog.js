// Burner Mason — product catalog (display data).
// Prices and price IDs are public and safe to ship to the browser.
// The BACKEND keeps its own authoritative copy (server/catalog.js) and never
// trusts prices sent from here — this list is purely for rendering.
//
// Copy approach (informed by DTC practitioners with real track records):
//   - `blurb`  : 2-4 word hook for the card (the fast scan).
//   - `desc`   : the one-sentence \"why\" — what it does + how it benefits you,
//                in plain language (the \"grandma test\").
//   - `detail` : a couple of honest, specific sentences (the story / how it's
//                made) for the product page. Benefits over ingredient lists.
//   - `image`  : the product photo ID (see assets/products/). To re-assign a
//                photo to a product, just change this one string — the card
//                and hero derivatives (-card / -hero, .webp + .jpg) are built
//                from it automatically. Available photo IDs:
//                  img-9847 = spray bottle (Hand Sanitizer)
//                  img-9856 = open tin, teal product
//                  img-9857 = open tin, peach/orange product
//                  img-9852 = closed silver tin
//                  img-9842 = clear tube, coral product (textured background)
//                  img-9845 = clear tube, coral product (plain background)
//                  img-9864 = clear tube, yellow product (Balm)
//                  img-9865 = blue lip oil bottle (Lip Oil)

window.BM_CATALOG = [
  {
    sku: "balm-summer",
    image: "img-9842",
    images: ["img-9842", "img-9845"],
    name: "Summer Balm",
    group: "Lips",
    price: 600,
    priceId: "price_1TkZ0mRVq1nddwvLzNZU3PXN",
    blurb: "Won't melt in your bag.",
    desc: "A handmade, 100% natural lip balm formulated to hold its shape in summer heat, keeping your lips beautifully nourished without melting in your pocket.",
    detail:
      "Handcrafted in small batches with nourishing organic beeswax, plant oils, and clean botanical extracts. Engineered specifically to withstand the warm season while delivering rich, non-sticky hydration.",
  },
  {
    sku: "balm-original",
    image: "img-9864",
    images: ["img-9864", "img-9842"],
    name: "Balm",
    group: "Lips",
    price: 600,
    priceId: "price_1TkZ0IRVq1nddwvLF7XLva0e",
    blurb: "Your everyday ride-or-die.",
    desc: "A purely natural, unscented everyday lip balm handcrafted with gentle plant-based ingredients for clean, all-season hydration.",
    detail:
      "Our signature small-batch formula. Made with zero synthetic additives, only pure beeswax and organic cold-pressed oils. Simple, honest, and incredibly soft for daily clean beauty care.",
  },
  {
    sku: "balm-winter",
    image: "img-9852",
    images: ["img-9852", "img-9857"],
    name: "Winter Balm",
    group: "Lips",
    price: 600,
    priceId: "price_1TkZ0aRVq1nddwvLiILFkCL2",
    blurb: "Won't quit in the cold.",
    desc: "A rich, organic winter lip balm crafted to stay buttery-soft in freezing temperatures, protecting chapped lips with pure, clean botanicals.",
    detail:
      "Handmade with ultra-nourishing natural butter and oils. We perfected this clean beauty blend in Cascadia's winters, ensuring a smooth, effortless glide that locks in deep moisture when the cold strikes.",
  },
  {
    sku: "lip-oil",
    image: "img-9865",
    images: ["img-9865", "img-9845"],
    name: "Lip Oil",
    group: "Lips",
    price: 1200,
    priceId: "price_1TkZ0wRVq1nddwvLt5vTL4jx",
    blurb: "Glossy, never sticky.",
    desc: "A natural, high-shine lip oil handmade with pure botanical seed oils to condition and glaze your lips with a clean, non-sticky glossy finish.",
    detail:
      "Packed with premium organic cold-pressed oils. This clean beauty lip oil delivers essential nutrients and a glassy luster without any synthetic silicones or stickiness, leaving your lips naturally plump and hydrated.",
  },
  {
    sku: "sanitizer",
    image: "img-9847",
    images: ["img-9847", "img-9856"],
    name: "Hand Sanitizer",
    group: "Hands",
    price: 800,
    priceId: "price_1TkZ1ARVq1nddwvLR96BoZdW",
    blurb: "Clean hands, zero crackle.",
    desc: "A clean beauty hand sanitizer combining active, pure plant-derived alcohol with organic essential oils to sanitize while keeping hands beautifully soft.",
    detail:
      "Handcrafted with premium natural ingredients and nourishing plant lipids. It effectively purifies without stripping your skin's moisture, ensuring your hands feel hydrated, clean, and lightly scented with real botanicals.",
  },
  {
    sku: "salve-day",
    image: "img-9857",
    images: ["img-9857", "img-9852"],
    name: "Hand Salve — Day",
    group: "Hands",
    price: 1400,
    priceId: "price_1TkZ1LRVq1nddwvLYTyXxJsY",
    blurb: "Soaks in, no grease.",
    desc: "A fast-absorbing, 100% natural daytime hand salve handcrafted to deeply nourish and protect working hands with zero greasy residue.",
    detail:
      "Formulated in small batches with premium plant-based butter and wild-harvested herbs. It sinks in quickly to form a clean, breathable moisture shield, letting you get back to work with soft, healthy hands.",
  },
  {
    sku: "salve-night",
    image: "img-9856",
    images: ["img-9856", "img-9852"],
    name: "Hand Salve — Night",
    group: "Hands",
    price: 1600,
    priceId: "price_1TkZ1URVq1nddwvLLogvNBGL",
    blurb: "Wake up to softer hands.",
    desc: "An ultra-rich, organic overnight hand salve handmade with restorative natural butter to deeply repair and replenish dry skin while you sleep.",
    detail:
      "The ultimate clean beauty night treatment. Made with dense, unrefined organic shea butter and botanical oils that slowly melt into the skin overnight, ensuring you wake up to incredibly soft, fully recovered hands.",
  },
];

// Build a <picture> for a product photo. `size` is "card" or "hero".
// Serves WebP with a JPG fallback; lazy-loads by default (eager for hero).
window.bmProductImage = function (product, size, eager) {
  const pic = document.createElement("picture");
  if (!product || !product.image) return pic; // graceful no-op if unmapped
  const base = `assets/products/${product.image}-${size}`;
  const src = document.createElement("source");
  src.type = "image/webp";
  src.srcset = `${base}.webp`;
  const img = document.createElement("img");
  img.src = `${base}.jpg`;
  img.alt = product.name;
  img.loading = eager ? "eager" : "lazy";
  img.decoding = "async";
  pic.append(src, img);
  return pic;
};

// Placeholder for products that are buyable but not yet photographed.
// `big` = product-hero size. Theme-aware, no raster asset needed.
window.bmComingSoon = function (product, big) {
  const wrap = document.createElement("span");
  wrap.className = "soon" + (big ? " soon-big" : "\n");
  const mark = document.createElement("span");
  mark.className = "soon-mark";
  mark.textContent = "✨";
  const label = document.createElement("span");
  label.className = "soon-label";
  label.textContent = "Images coming soon";
  wrap.append(mark, label);
  return wrap;
};
