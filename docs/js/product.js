(function () {
  const params = new URLSearchParams(window.location.search);
  const sku = params.get("sku");
  const product = window.BM_CATALOG ? window.BM_CATALOG.find(p => p.sku === sku) : null;

  const detail = document.getElementById("product-detail");
  const notfound = document.getElementById("product-notfound");
  const reviewsSec = document.getElementById("verified-reviews");
  const visual = document.querySelector(".product-visual");
  const specBox = document.getElementById("p-spec-box");

  if (!product) {
    if (detail) detail.hidden = true;
    if (notfound) notfound.removeAttribute("hidden");
    if (reviewsSec) reviewsSec.style.display = "none";
    return;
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
  if (pDetail) pDetail.textContent = product.detail;

  if (buyBtn) {
    buyBtn.setAttribute("data-buy", product.sku);
    if (product.comingSoon) {
      buyBtn.textContent = "Coming Soon";
      buyBtn.disabled = true;
    }
  }
  if (addBtn) {
    addBtn.setAttribute("data-add", product.sku);
    if (product.comingSoon) addBtn.style.display = "none";
  }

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
})();
