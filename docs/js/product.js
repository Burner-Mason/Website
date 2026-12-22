// Burner Mason — product detail page. Renders from ?sku= against the catalog.
// All catalog text is injected via textContent (never innerHTML) — safe by default.

(function () {
  const params = new URLSearchParams(location.search);
  const sku = params.get("sku");
  const product = (window.BM_CATALOG || []).find((p) => p.sku === sku);

  const detail = document.getElementById("product-detail");
  const notfound = document.getElementById("product-notfound");
  const reviewsSec = document.getElementById("verified-reviews");
  const visual = document.querySelector(".product-visual");
  const specBox = document.getElementById("p-spec-box");

  if (!product) {
    if (detail) detail.hidden = true;
    if (notfound) notfound.hidden = false;
    if (reviewsSec) reviewsSec.hidden = true;
    document.title = "Not found — Burner Mason";
    return;
  }

  const initials = (name) => name.replace(/^Hand .*—\s*/, "").trim()[0] || name[0];
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  document.title = `${product.name} — Burner Mason`;

  // Hero: product photo if mapped, else a "coming soon" placeholder, else the mark.
  if (product.sku === "balm-summer" && visual) {
    visual.classList.add("has-gallery");
    visual.innerHTML = `
      <div class="gallery-stage" data-testid="product-image-gallery" id="pdp-gallery">
        <div class="gallery-main">
          <img
            id="gallery-primary-img"
            src="assets/product-balm-studio.svg"
            alt="Summer Balm 0.15 oz coral candelilla wax tube resting on a warm travertine stone pedestal with botanical sage leaves"
            loading="eager"
          />
          <div class="gallery-scale-badge">
            <div>
              <strong id="gallery-badge-title">01 · Studio Hero View</strong>
              <div id="gallery-badge-spec" style="color:var(--ink-soft); font-size:12px;">0.15 oz (4.25g) · High-Melt Candelilla Formula</div>
            </div>
            <span class="pastel-tag peach">True-to-Scale</span>
          </div>
        </div>

        <div class="gallery-thumbs" role="group" aria-label="Product photography views and scale references">
          <button type="button" class="thumb-btn active" data-gallery-index="0" aria-pressed="true">
            <img src="assets/product-balm-studio.svg" alt="Studio hero angle of Summer Balm 0.15 oz tube on stone pedestal" />
            <span>01 · Studio Shot</span>
          </button>
          <button type="button" class="thumb-btn" data-gallery-index="1" aria-pressed="false">
            <img
              src="assets/product-balm-in-hand.svg"
              alt="In-hand lifestyle scale photo comparing the 67mm tall Summer Balm tube to a woman's palm"
              data-testid="lifestyle-photo"
            />
            <span>02 · In-Hand Scale</span>
          </button>
          <button type="button" class="thumb-btn" transform="rotate(0)" data-gallery-index="2" aria-pressed="false">
            <img src="assets/product-balm-texture.svg" alt="Macro texture swatch showing silky candelilla wax, raw shea butter, and organic coconut oil" />
            <span>03 · Texture Swatch</span>
          </button>
          <button type="button" class="thumb-btn" data-gallery-index="3" aria-pressed="false">
            <img src="assets/product-balm-pocket.svg" alt="Pocket and linen tote lifestyle view showing Summer Balm beside the 2.0 oz Hand Salve tin" />
            <span>04 · Pocket & Tote</span>
          </button>
        </div>
      </div>
    `;

    // 1. Product Image Gallery Switcher
    const galleryItems = [
      {
        src: "assets/product-balm-studio.svg",
        alt: "Summer Balm 0.15 oz coral candelilla wax tube resting on a warm travertine stone pedestal with botanical sage leaves",
        badgeTitle: "01 · Studio Hero View",
        badgeSpec: "0.15 oz (4.25g) · High-Melt Candelilla Formula"
      },
      {
        src: "assets/product-balm-in-hand.svg",
        alt: "In-hand scale reference showing the 67mm tall by 16mm diameter Summer Balm tube held comfortably in a palm",
        badgeTitle: "02 · In-Hand Scale Reference",
        badgeSpec: "67 mm × 16 mm · True-to-Scale Palm Comparison"
      },
      {
        src: "assets/product-balm-texture.svg",
        alt: "Close-up texture swatch of Summer Balm showing silky organic coconut oil, candelilla wax, and raw shea butter ribbon",
        badgeTitle: "03 · Texture & Formula Swatch",
        badgeSpec: "118°F Melt Point · Zero Waxy Drag or Stickiness"
      },
      {
        src: "assets/product-balm-pocket.svg",
        alt: "Lifestyle scale photo showing the 0.15 oz Summer Balm tube tucked beside a 2.0 oz Hand Salve tin inside a linen tote pocket",
        badgeTitle: "04 · Pocket & Tote Lifestyle",
        badgeSpec: "Fits Any Denim Coin Pocket or Crossbody Mini Bag"
      }
    ];

    const mainImg = visual.querySelector("#gallery-primary-img");
    const badgeTitle = visual.querySelector("#gallery-badge-title");
    const badgeSpec = visual.querySelector("#gallery-badge-spec");
    const thumbBtns = visual.querySelectorAll("[data-gallery-index]");

    thumbBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const idx = parseInt(btn.getAttribute("data-gallery-index"), 10);
        const item = galleryItems[idx];
        if (!item || !mainImg) return;
        mainImg.src = item.src;
        mainImg.alt = item.alt;
        if (badgeTitle) badgeTitle.textContent = item.badgeTitle;
        if (badgeSpec) badgeSpec.textContent = item.badgeSpec;
        thumbBtns.forEach(function (b) {
          b.classList.remove("active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
      });
    });

    if (specBox) {
      specBox.style.display = "grid";
    }

  } else if (product.image && visual) {
    visual.classList.add("has-photo");
    visual.innerHTML = "";
    visual.appendChild(window.bmProductImage(product, "hero", true));
    if (specBox) {
      specBox.style.display = "none";
    }
  } else if (product.comingSoon && visual) {
    visual.classList.add("is-soon");
    visual.innerHTML = "";
    visual.appendChild(window.bmComingSoon(product, true));
    if (specBox) {
      specBox.style.display = "none";
    }
  } else {
    set("p-mark", initials(product.name));
    if (specBox) {
      specBox.style.display = "none";
    }
  }

  set(
    "p-group",
    product.group === "Lips"
      ? "For lips"
      : product.group === "Glow Sets"
      ? "Glow Set Bundle"
      : "For hands"
  );
  set("p-name", product.name);
  set("p-price", bmMoney(product.price));
  set("p-desc", product.desc);
  set("p-detail", product.detail || "");

  // ui.js handles the clicks (add-to-cart and buy-now) via these data attributes.
  const addBtn = document.getElementById("p-add");
  if (addBtn) addBtn.setAttribute("data-add", product.sku);
  const buyBtn = document.getElementById("p-buy");
  if (buyBtn) buyBtn.setAttribute("data-buy", product.sku);

  // Reviews tag filter pills interaction
  const filterBtns = document.querySelectorAll("[data-review-filter]");
  const reviewCards = document.querySelectorAll("[data-review-tag]");
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const tag = btn.getAttribute("data-review-filter");
      filterBtns.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      reviewCards.forEach(function (card) {
        const cardTag = card.getAttribute("data-review-tag");
        if (tag === "all" || cardTag === tag) {
          card.style.display = "flex";
        } else {
          card.style.display = "none";
        }
      });
    });
  });
})();