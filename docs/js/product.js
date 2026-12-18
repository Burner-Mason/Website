// Burner Mason — product detail page builder.
(function () {
  "use strict";

  function getQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
  }

  function set(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function renderProduct() {
    const sku = getQueryParam("sku");
    if (!sku) {
      document.getElementById("product-detail").hidden = true;
      document.getElementById("product-notfound").hidden = false;
      return;
    }

    const product = window.BM_CATALOG.find((p) => p.sku === sku);
    if (!product || product.comingSoon) {
      document.getElementById("product-detail").hidden = true;
      document.getElementById("product-notfound").hidden = false;
      return;
    }

    // Set page metadata
    document.title = `${product.name} — Burner Mason`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", product.desc);

    // Populate visual (photo or coming-soon block)
    const visual = document.querySelector(".product-visual");
    if (visual) {
      visual.innerHTML = "";
      if (product.image) {
        visual.appendChild(window.bmProductImage(product, "hero", true));
      } else {
        visual.appendChild(window.bmComingSoon(product, true));
      }
    }

    // Populate copy
    let groupLabel = "For hands";
    if (product.group === "Lips") {
      groupLabel = "For lips";
    } else if (product.group === "Glow Sets") {
      groupLabel = "Glow Set Bundle";
    }
    set("p-group", groupLabel);
    set("p-name", product.name);
    set(
      "p-price",
      (product.price / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
      }),
    );
    set("p-desc", product.desc);
    set("p-detail", product.detail);

    // Setup action buttons
    const buyBtn = document.getElementById("p-buy");
    if (buyBtn) buyBtn.setAttribute("data-buy", product.sku);

    const addBtn = document.getElementById("p-add");
    if (addBtn) addBtn.setAttribute("data-add", product.sku);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderProduct);
  } else {
    renderProduct();
  }
})();