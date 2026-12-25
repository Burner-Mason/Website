(function () {
  const params = new URLSearchParams(window.location.search);
  const sku = params.get("sku");
  const product = window.BM_CATALOG ? window.BM_CATALOG.find(p => p.sku === sku) : null;

  const detail = document.getElementById("product-detail");
  const notfound = document.getElementById("product-notfound");
  const reviewsSec = document.getElementById("verified-reviews");
  const visual = document.querySelector(".product-visual");
  const pdpLifestyleGallery = document.getElementById("pdp-lifestyle-gallery");
  const specBox = document.getElementById("p-spec-box");

  if (!product) {
    document.title = "Product — Burner Mason";
    if (detail) detail.hidden = true;
    if (notfound) notfound.removeAttribute("hidden");
    if (reviewsSec) reviewsSec.style.display = "none";
    return;
  }

  document.title = product.name + " — Burner Mason";

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && product.desc) {
    metaDesc.setAttribute("content", product.desc);
  }

  // Render text content
  const group = document.getElementById("p-group");
  const name = document.getElementById("p-name");
  const price = document.getElementById("p-price");
  const desc = document.getElementById("p-desc");
  const pDetail = document.getElementById("p-detail");
  const buyBtn = document.getElementById("p-buy");
  const addBtn = document.getElementById("p-add");

  if (group) group.textContent = product.group;
  if (name) name.textContent = product.name;
  if (price) price.textContent = typeof window.bmMoney === "function" ? window.bmMoney(product.price) : `$${(product.price / 100).toFixed(2)}`;
  if (desc) desc.textContent = product.desc;
  if (pDetail) pDetail.textContent = product.detail || "";

  // Dynamic ingredients mapping and box population
  const ingredientsBox = document.getElementById("p-ingredients-box");
  const ingredientsText = document.getElementById("p-ingredients-text");

  const ingredientsMap = {
    "balm-summer": "Made with organic coconut oil, candelilla wax, and shea butter.",
    "balm-original": "Crafted from beeswax, jojoba oil, and Vitamin E.",
    "balm-winter": "We loaded this up with extra almond oil and hydrating mango butter so it stays silky and spreadable in freezing weather.",
    "lip-oil": "Made with rosehip, jojoba, and Vitamin E to naturally plump and lock in moisture.",
    "sanitizer": "Most sanitizers dry you out, but this one uses pure aloe vera juice and light vegetable glycerin to replenish moisture.",
    "salve-day": "Formulated with grapeseed oil and chamomile extract to soothe dry skin fast.",
    "salve-night": "A deeply moisturizing blend of thick shea butter, avocado oil, and lavender.",
    "daily-glow-kit": "A curated set featuring our essential Balm, glossy Lip Oil, and fast-absorbing Hand Salve — Day."
  };

  if (ingredientsBox && ingredientsText) {
    const text = ingredientsMap[product.sku];
    if (text) {
      ingredientsText.textContent = text;
      ingredientsBox.style.display = "block";
    } else {
      ingredientsBox.style.display = "none";
    }
  }

  if (buyBtn) {
    buyBtn.setAttribute("data-buy", product.sku);
    if (product.comingSoon) {
      buyBtn.textContent = "Coming Soon";
      buyBtn.disabled = true;
    }
  }
  if (addBtn) {
    addBtn.setAttribute("data-add", product.sku);
    if (product.comingSoon) {
      addBtn.disabled = true;
      addBtn.style.display = "none";
    }
  }

  if (product.sku === "balm-summer" && visual) {
    visual.classList.add("has-gallery");
    const targetElement = pdpLifestyleGallery || visual;
    targetElement.innerHTML = `
      <div class="gallery-stage" id="pdp-gallery">
        <div class="gallery-main-container gallery-main">
          <img src="assets/product-balm-studio.svg" alt="Summer Balm 0.15 oz coral candelilla wax tube resting on a warm travertine stone pedestal with botanical sage leaves" id="gallery-main" />
          <div class="gallery-scale-badge">
            <div>
              <strong id="gallery-badge-title">01 · Studio Hero View</strong>
              <div id="gallery-badge-spec" style="color:var(--ink-soft); font-size:12px;">0.15 oz (4.25g) · High-Melt Candelilla Formula</div>
            </div>
            <span class="pastel-tag peach">True-to-Scale</span>
          </div>
        </div>
        <div class="gallery-thumbs" id="gallery-thumbs" role="group" aria-label="Product photography views and scale references">
          <button class="thumb-btn active" data-gallery-index="0" aria-pressed="true" aria-label="View Studio Image">
            <img src="assets/product-balm-studio.svg" alt="Studio hero angle of Summer Balm 0.15 oz tube on stone pedestal" />
            <span>01 · Studio Shot</span>
          </button>
          <button class="thumb-btn" data-gallery-index="1" aria-pressed="false" aria-label="View In-Hand Image">
            <img src="assets/product-balm-in-hand.svg" alt="In-hand lifestyle scale photo comparing the 67mm tall Summer Balm tube to a woman's palm" data-testid="lifestyle-photo" />
            <span>02 · In-Hand Scale</span>
          </button>
          <button class="thumb-btn" data-gallery-index="2" aria-pressed="false" aria-label="View Texture Image">
            <img src="assets/product-balm-texture.svg" alt="Macro texture swatch showing silky candelilla wax, raw shea butter, and coconut oil" />
            <span>03 · Texture Swatch</span>
          </button>
          <button class="thumb-btn" data-gallery-index="3" aria-pressed="false" aria-label="View Pocket Image">
            <img src="assets/product-balm-pocket.svg" alt="Pocket and linen tote lifestyle view showing Summer Balm beside the 2.0 oz Hand Salve tin" />
            <span>04 · Pocket &amp; Tote</span>
          </button>
          <button class="thumb-btn" data-gallery-index="4" aria-pressed="false" aria-label="View Scale Diagram Image">
            <img src="assets/summer-balm-scale.svg" alt="Summer Balm 0.15 oz tube shown at true 67 mm height by 16 mm diameter scale beside an unrefined candelilla and shea butter texture swatch" />
            <span>05 · Scale Diagram</span>
          </button>
        </div>
      </div>
    `;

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
      },
      {
        src: "assets/summer-balm-scale.svg",
        alt: "Summer Balm 0.15 oz tube shown at true 67 mm height by 16 mm diameter scale beside an unrefined candelilla and shea butter texture swatch",
        badgeTitle: "05 · Scale Diagram",
        badgeSpec: "67 mm Height × Ø 16 mm Barrel · Melt-tested to 118°F"
      }
    ];

    // Thumb switcher logic
    const mainImg = document.getElementById("gallery-main");
    const badgeTitle = document.getElementById("gallery-badge-title");
    const badgeSpec = document.getElementById("gallery-badge-spec");
    const thumbs = document.querySelectorAll(".thumb-btn");

    thumbs.forEach(btn => {
      btn.addEventListener("click", function() {
        const idx = parseInt(btn.getAttribute("data-gallery-index"), 10);
        const item = galleryItems[idx];
        if (mainImg && item) {
          mainImg.setAttribute("src", item.src);
          mainImg.setAttribute("alt", item.alt);
          if (badgeTitle) badgeTitle.textContent = item.badgeTitle;
          if (badgeSpec) badgeSpec.textContent = item.badgeSpec;
        }
        thumbs.forEach(t => {
          t.classList.remove("active");
          t.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
      });
    });
  } else {
    // Original photo/coming soon logic for non-Summer-Balm items
    const initials = (name) => name.replace(/^Hand .*—\s*/, "").trim()[0] || name[0];
    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    if (product.image && visual) {
      visual.classList.add("has-photo");
      visual.innerHTML = "";
      visual.appendChild(window.bmProductImage(product, "hero", true));
    } else if (product.comingSoon && visual) {
      visual.classList.add("is-soon");
      visual.innerHTML = "";
      visual.appendChild(window.bmComingSoon(product, true));
    } else {
      set("p-mark", initials(product.name));
    }
  }

  // Append round heart save button to the product visual block
  if (visual && product) {
    const pdpSaveBtn = document.createElement("button");
    pdpSaveBtn.className = "card-save-btn";
    pdpSaveBtn.setAttribute("data-testid", "save-product-btn");
    pdpSaveBtn.setAttribute("data-sku", product.sku);
    pdpSaveBtn.setAttribute("aria-label", "Save product");
    
    // Style adjustments for PDP visual layout
    pdpSaveBtn.style.top = "16px";
    pdpSaveBtn.style.right = "16px";
    pdpSaveBtn.style.width = "44px";
    pdpSaveBtn.style.height = "44px";
    pdpSaveBtn.style.fontSize = "20px";
    
    const isSaved = window.BMSaved && window.BMSaved.has(product.sku);
    pdpSaveBtn.textContent = isSaved ? "♥" : "♡";
    if (isSaved) {
      pdpSaveBtn.classList.add("saved");
    }
    
    pdpSaveBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (window.BMSaved) {
        window.BMSaved.toggle(product.sku);
      }
    });
    
    visual.appendChild(pdpSaveBtn);
  }

  // Show specs for Summer Balm, hide otherwise
  if (specBox) {
    if (product.sku === "balm-summer") {
      specBox.style.display = "block";
    } else {
      specBox.style.display = "none";
    }
  }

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

  // --- Recently Viewed Products Implementation ---
  (function initRecentlyViewed() {
    const container = document.getElementById("recently-viewed-section");
    const itemsContainer = document.getElementById("recently-viewed-items");
    if (!container || !itemsContainer) return;

    const storageKey = "bm_recently_viewed_v1";

    // Helper to create a recently viewed product card
    function createRecentlyViewedCard(p) {
      const el = document.createElement("div");
      el.className = "product-card border-rose-beige";
      el.setAttribute("data-testid", "recently-viewed-item");

      const link = document.createElement("a");
      link.href = `product.html?sku=${p.sku}`;
      link.className = "card-link";

      const media = document.createElement("div");
      media.className = "card-media";
      if (p.image) {
        media.appendChild(window.bmProductImage(p, "card", false));
      } else if (p.comingSoon) {
        media.classList.add("is-soon");
        media.appendChild(window.bmComingSoon(p, false));
      } else {
        media.classList.add("is-mark");
        const mark = document.createElement("span");
        mark.className = "mark";
        const initials = (name) => name.replace(/^Hand .*—\s*/, "").trim()[0] || name[0];
        mark.textContent = initials(p.name);
        media.appendChild(mark);
      }

      link.innerHTML = `<h3>${p.name}</h3><p class="blurb">${p.blurb || ""}</p>`;
      link.prepend(media);

      const row = document.createElement("div");
      row.className = "row";
      const formattedPrice = typeof window.bmMoney === "function" ? window.bmMoney(p.price) : `$${(p.price / 100).toFixed(2)}`;
      row.innerHTML = `<span class="price">${formattedPrice}</span>
        <button class="btn" data-testid="add-to-cart" data-add="${p.sku}">Add to Cart</button>`;

      if (p.comingSoon) {
        const badge = document.createElement("span");
        badge.className = "coming-soon-badge";
        badge.setAttribute("data-testid", "coming-soon-badge");
        badge.textContent = "Coming Soon";
        media.appendChild(badge);

        const btn = row.querySelector('[data-testid="add-to-cart"]');
        if (btn) {
          btn.disabled = true;
          btn.textContent = "Coming Soon";
        }
      }

      el.append(link, row);
      return el;
    }

    // 1. Read history first
    let history = [];
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        history = JSON.parse(stored);
      }
    } catch (e) {
      console.error("Failed to parse recently viewed history", e);
    }
    if (!Array.isArray(history)) {
      history = [];
    }

    // Filter out the current product's SKU (if any) so the current product is never displayed in its own list
    const displayList = history.filter(itemSku => itemSku !== sku);

    // Take up to 4 items
    const itemsToDisplay = displayList.slice(0, 4);

    if (itemsToDisplay.length === 0) {
      // Hide the recently viewed section if empty
      container.style.display = "none";
    } else {
      // Show the recently viewed section
      container.style.display = "block";
      // Clear container and render each item
      itemsContainer.innerHTML = "";
      itemsToDisplay.forEach(itemSku => {
        const p = window.BM_CATALOG ? window.BM_CATALOG.find(prod => prod.sku === itemSku) : null;
        if (p) {
          itemsContainer.appendChild(createRecentlyViewedCard(p));
        }
      });
    }

    // 2. Update localStorage history with the current product SKU
    if (product && product.sku) {
      // Remove current SKU if already in list to deduplicate
      history = history.filter(itemSku => itemSku !== product.sku);
      // Prepend current SKU
      history.unshift(product.sku);
      // Slice history to keep at most 5 items (as per ERD)
      history = history.slice(0, 5);
      // Write back to localStorage
      try {
        localStorage.setItem(storageKey, JSON.stringify(history));
      } catch (e) {
        console.error("Failed to save recently viewed history", e);
      }
    }
  })();
})();