// Burner Mason — product catalog (display data).
// Prices and price IDs are public and safe to ship to the browser.
// The BACKEND keeps its own authoritative copy (server/catalog.js) and never
// trusts prices sent from here — this list is purely for rendering.
//
// Copy approach (informed by DTC practitioners with real track records):
//   - `blurb`  : 2-4 word hook for the card (the fast scan).
//   - `desc`   : the one-sentence "why" — what it does + how it benefits you,
//                in plain language (the "grandma test").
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
    name: "Summer Balm",
    group: "Lips",
    price: 600,
    priceId: "price_1TkZ0mRVq1nddwvLzNZU3PXN",
    blurb: "Melt-proof pocket buddy.",
    desc: "A higher-melt lip balm that uses candelilla wax to survive hot cars and back pockets without turning to absolute soup.",
    detail:
      "Made with organic coconut oil, candelilla wax, and shea butter. We tested it in real summer heat to keep your lips juicy, protected, and super soft, even when the sun is blazing.",
  },
  {
    sku: "balm-original",
    image: "img-9864",
    name: "Balm",
    group: "Lips",
    price: 600,
    priceId: "price_1TkZ0IRVq1nddwvLF7XLva0e",
    blurb: "Your daily lip bff.",
    desc: "A simple, unscented everyday balm packed with avocado oil and cocoa butter that feels like a hug for your lips.",
    detail:
      "Crafted from beeswax, jojoba oil, and Vitamin E. Perfect for daily hydration, leaving your lips soft and protected from dry air without any weird, heavy waxy vibes.",
  },
  {
    sku: "balm-winter",
    comingSoon: true,
    name: "Winter Balm",
    group: "Lips",
    price: 600,
    priceId: "price_1TkZ0aRVq1nddwvLiILFkCL2",
    blurb: "Cold-proof lip shield.",
    desc: "A softer, ultra-moisturizing blend of sweet almond oil and shea butter that glides on easily, even when the cold starts biting.",
    detail:
      "We loaded this up with extra almond oil and hydrating mango butter so it stays silky and spreadable in freezing weather. No tugging or dragging — just instant relief for chapped, windswept lips.",
  },
  {
    sku: "lip-oil",
    image: "img-9865",
    name: "Lip Oil",
    group: "Lips",
    price: 1200,
    priceId: "price_1TkZ0wRVq1nddwvLt5vTL4jx",
    blurb: "Juicy shine, zero stick.",
    desc: "A super lightweight oil infused with nourishing rosehip and jojoba oils that gives you that glassy, high-shine finish without the annoying, sticky glue feel.",
    detail:
      "Made with rosehip, jojoba, and Vitamin E to naturally plump and lock in moisture. Wear it solo or over your favorite balm for a glossy, reflective look that actually treats your lips.",
  },
  {
    sku: "sanitizer",
    image: "img-9847",
    name: "Hand Sanitizer",
    group: "Hands",
    price: 800,
    priceId: "price_1TkZ1ARVq1nddwvLR96BoZdW",
    blurb: "Germ-free, soft hands.",
    desc: "Packed with 70% ethyl alcohol to banish germs, plus soothing aloe and glycerin to make sure your hands stay soft, hydrated, and absolutely not crusty.",
    detail:
      "Most sanitizers dry you out, but this one uses pure aloe vera juice and light vegetable glycerin to replenish moisture. It kills germs instantly while keeping your skin barrier happy, healthy, and soft.",
  },
  {
    sku: "salve-day",
    image: "img-9857",
    name: "Hand Salve — Day",
    group: "Hands",
    price: 1400,
    priceId: "price_1TkZ1LRVq1nddwvLYTyXxJsY",
    blurb: "Fast-absorbing hand hug.",
    desc: "A lightweight day salve made with grapeseed oil and aloe that sinks in seconds, leaving your working hands totally protected but never greasy.",
    detail:
      "Formulated with grapeseed oil and chamomile extract to soothe dry skin fast. It creates a breathable, non-slick moisture barrier, so you can type, scroll, or work without smudging your screens.",
  },
  {
    sku: "salve-night",
    image: "img-9856",
    name: "Hand Salve — Night",
    group: "Hands",
    price: 1600,
    priceId: "price_1TkZ1URVq1nddwvLLogvNBGL",
    blurb: "Overnight skin therapy.",
    desc: "An ultra-rich overnight salve packed with heavy-lifting cocoa butter and lavender oil to deeply repair dry, tired hands while you sleep.",
    detail:
      "A deeply moisturizing blend of thick shea butter, avocado oil, and lavender. This rich salve works its magic overnight to restore chapped, calloused skin, so you wake up to baby-soft hands.",
  },
  {
    sku: "daily-glow-kit",
    image: "img-9852",
    name: "The Daily Glow Kit",
    group: "Glow Sets",
    price: 2800,
    priceId: "price_1TkZ20RVq1nddwvLglowkit1",
    blurb: "Your daily glow-up.",
    desc: "Your daily trio of Balm, Lip Oil, and Hand Salve — Day to keep your lips juicy, hands soft, and skin glowing.",
    detail:
      "A curated set featuring our essential Balm, glossy Lip Oil, and fast-absorbing Hand Salve — Day. Infused with plant-based ingredients like jojoba oil and aloe to keep you hydrated and glowing from sunrise to sunset.",
    constituents: ["balm-original", "lip-oil", "salve-day"],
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
  wrap.className = "soon" + (big ? " soon-big" : "");
  const mark = document.createElement("span");
  mark.className = "soon-mark";
  mark.textContent = "✨";
  const label = document.createElement("span");
  label.className = "soon-label";
  label.textContent = "Images coming soon";
  wrap.append(mark, label);
  return wrap;
};
