// Burner Mason — product detail page. Renders from ?sku= against the catalog.
// All catalog text is injected via textContent (never innerHTML) — safe by default.

(function () {
  const params = new URLSearchParams(location.search);
  const sku = params.get("sku");
  const product = (window.BM_CATALOG || []).find((p) => p.sku === sku);

  const detail = document.getElementById("product-detail");
  const notfound = document.getElementById("product-notfound");
  const reviewsSec = document.getElementById("verified-reviews");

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
  const visual = document.querySelector(".product-visual");
  if (product.sku === "balm-summer" && visual) {
    visual.classList.add("has-gallery");
    visual.innerHTML = `
      <div class="gallery-stage" data-testid="product-image-gallery" id="pdp-gallery">
        <div class="gallery-main-container">
          <img src="assets/product-balm-studio.svg" alt="Summer Balm - Studio" class="gallery-main" id="gallery-main" data-testid="lifestyle-photo" />
        </div>
        <div class="gallery-thumbs" id="gallery-thumbs">
          <button class="thumb-btn active" data-image="assets/product-balm-studio.svg" aria-label="View Studio Image">
            <img src="assets/product-balm-studio.svg" alt="Summer Balm Studio Thumbnail" />
          </button>
          <button class="thumb-btn" data-image="assets/product-balm-in-hand.svg" aria-label="View In-Hand Image">
            <img src="assets/product-balm-in-hand.svg" alt="Summer Balm In-Hand Thumbnail" />
          </button>
          <button class="thumb-btn" data-image="assets/product-balm-texture.svg" aria-label="View Texture Image">
            <img src="assets/product-balm-texture.svg" alt="Summer Balm Texture Thumbnail" />
          </button>
          <button class="thumb-btn" data-image="assets/product-balm-pocket.svg" aria-label="View Pocket Image">
            <img src="assets/product-balm-pocket.svg" alt="Summer Balm Pocket Thumbnail" />
          </button>
        </div>
      </div>
    `;

    // Thumb switcher logic
    const mainImg = document.getElementById("gallery-main");
    const thumbs = document.querySelectorAll(".thumb-btn");
    thumbs.forEach(btn => {
      btn.addEventListener("click", function() {
        const newSrc = btn.getAttribute("data-image");
        if (mainImg && newSrc) {
          mainImg.setAttribute("src", newSrc);
          // update alt
          if (newSrc.includes("studio")) mainImg.setAttribute("alt", "Summer Balm - Studio");
          else if (newSrc.includes("in-hand")) mainImg.setAttribute("alt", "Summer Balm - In-Hand");
          else if (newSrc.includes("texture")) mainImg.setAttribute("alt", "Summer Balm - Texture");
          else if (newSrc.includes("pocket")) mainImg.setAttribute("alt", "Summer Balm - Pocket");
        }
        thumbs.forEach(t => t.classList.remove("active"));
        btn.classList.add("active");
      });
    });
  } else if (product.image && visual) {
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

  const specBox = document.getElementById("p-spec-box");
  if (specBox) {
    if (product.sku === "balm-summer") {
      specBox.style.display = "block";
    } else {
      specBox.style.display = "none";
    }
  }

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
