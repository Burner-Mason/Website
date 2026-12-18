// Burner Mason — store landing page grids builder.
(function () {
  "use strict";

  const grids = {
    "Glow Sets": document.getElementById("grid-glow-sets"),
    Lips: document.getElementById("grid-lips"),
    Hands: document.getElementById("grid-hands"),
  };

  function renderStore() {
    // Clear all grids.
    for (const key in grids) {
      if (grids[key]) grids[key].innerHTML = "";
    }

    // Populate buyable products into their respective group grids.
    window.BM_CATALOG.forEach(function (product) {
      if (product.comingSoon) return; // skip unbuyable teasers
      const container = grids[product.group];
      if (!container) return; // skip unmapped groups

      const card = document.createElement("div");
      card.className = "card";

      // Product Visual (uses photo if mapped, else theme-aware coming-soon block)
      const visual = document.createElement("div");
      visual.className = "product-visual";
      if (product.image) {
        visual.appendChild(window.bmProductImage(product, "card"));
      } else {
        visual.appendChild(window.bmComingSoon(product));
      }
      card.appendChild(visual);

      // Card Body
      const body = document.createElement("div");
      body.className = "card-body";

      const titleLine = document.createElement("div");
      titleLine.className = "card-title-line";
      const link = document.createElement("a");
      link.href = `product.html?sku=${product.sku}`;
      link.className = "card-title";
      link.textContent = product.name;
      const price = document.createElement("span");
      price.className = "price";
      price.textContent = (product.price / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
      });
      titleLine.append(link, price);

      const blurb = document.createElement("p");
      blurb.className = "card-blurb";
      blurb.textContent = product.blurb;

      body.append(titleLine, blurb);
      card.appendChild(body);
      container.appendChild(card);
    });
  }

  // Bind to DOM ready, or run immediately if already loaded.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderStore);
  } else {
    renderStore();
  }
})();