// Burner Mason — product detail page. Renders from ?sku= against the catalog.
// All catalog text is injected via textContent (never innerHTML) — safe by default.

(function () {
  const params = new URLSearchParams(location.search);
  const sku = params.get("sku");
  const product = (window.BM_CATALOG || []).find((p) => p.sku === sku);

  const detail = document.getElementById("product-detail");
  const notfound = document.getElementById("product-notfound");

  if (!product) {
    if (detail) detail.hidden = true;
    if (notfound) notfound.hidden = false;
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
  const thumbnailsContainer = document.getElementById("product-thumbnails");

  if (product.image && visual) {
    visual.classList.add("has-photo");
    visual.innerHTML = "";
    
    // Set up main image container
    const mainImgContainer = document.createElement("div");
    mainImgContainer.className = "main-image-container";
    mainImgContainer.appendChild(window.bmProductImage(product, "hero", true));
    visual.appendChild(mainImgContainer);

    // Build thumbnail gallery switcher
    const images = product.images || [product.image];
    if (images.length > 1 && thumbnailsContainer) {
      thumbnailsContainer.innerHTML = "";
      images.forEach((imgId, idx) => {
        const thumb = document.createElement("button");
        thumb.type = "button";
        thumb.className = "thumb-btn" + (idx === 0 ? " active" : "");
        thumb.setAttribute("aria-label", `View image ${idx + 1}`);
        
        const thumbPic = window.bmProductImage({ ...product, image: imgId }, "card", false);
        thumb.appendChild(thumbPic);
        
        thumb.addEventListener("click", () => {
          mainImgContainer.innerHTML = "";
          mainImgContainer.appendChild(window.bmProductImage({ ...product, image: imgId }, "hero", true));
          
          thumbnailsContainer.querySelectorAll(".thumb-btn").forEach(btn => btn.classList.remove("active"));
          thumb.classList.add("active");
        });
        
        thumbnailsContainer.appendChild(thumb);
      });
    }
  } else if (product.comingSoon && visual) {
    visual.classList.add("is-soon");
    visual.innerHTML = "";
    visual.appendChild(window.bmComingSoon(product, true));
  } else {
    set("p-mark", initials(product.name));
  }
  set("p-group", product.group === "Lips" ? "For lips" : "For hands");
  set("p-name", product.name);
  set("p-price", bmMoney(product.price));
  set("p-desc", product.desc);
  set("p-detail", product.detail || "");

  // ui.js handles the clicks (add-to-cart and buy-now) via these data attributes.
  const addBtn = document.getElementById("p-add");
  if (addBtn) {
    addBtn.setAttribute("data-add", product.sku);
    addBtn.textContent = `Add to Cart — ${bmMoney(product.price)}`;
  }
  const buyBtn = document.getElementById("p-buy");
  if (buyBtn) buyBtn.setAttribute("data-buy", product.sku);
})();
// Trigger checks with updated active ERD.
