// Burner Mason — homepage product grids.
// Includes Warm Organic Wellness loading skeleton states and empty states.
// Cart + drawer behavior lives in ui.js (shared across pages).

(function () {
  const grids = {
    "Glow Sets": document.getElementById("grid-glow-sets"),
    Lips: document.getElementById("grid-lips"),
    Hands: document.getElementById("grid-hands"),
  };

  // Typographic "mark" used as a fallback when a product has no photo.
  const initials = (name) => name.replace(/^Hand .*—\s*/, "").trim()[0] || name[0];

  function productCard(p) {
    const el = document.createElement("article");
    el.className = "card";
    const href = `product.html?sku=${encodeURIComponent(p.sku)}`;

    // Media: a product photo when we have one, else the typographic mark.
    const link = document.createElement("a");
    link.className = "card-link";
    link.href = href;
    const media = document.createElement("span");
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
      mark.textContent = initials(p.name);
      media.appendChild(mark);
    }
    // Card data is from our own catalog (trusted), so templating is safe here.
    link.innerHTML = `<h3>${p.name}</h3><p class="blurb">${p.blurb}</p>`;
    link.prepend(media);

    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<span class="price">${bmMoney(p.price)}</span>
      <button class="btn" data-add="${p.sku}">Add</button>`;

    el.append(link, row);
    return el;
  }

  // Skeletons for Loading State
  function renderSkeletons() {
    Object.keys(grids).forEach(key => {
      const g = grids[key];
      if (!g) return;
      g.innerHTML = "";
      for (let i = 0; i < 3; i++) {
        const skeleton = document.createElement("article");
        skeleton.className = "card animate-pulse";
        skeleton.innerHTML = `
          <div style="background: var(--cream-200); aspect-ratio: 1/1; border-radius: var(--radius); margin-bottom: 18px;"></div>
          <div style="background: var(--cream-200); height: 24px; width: 60%; margin-bottom: 12px; border-radius: 4px;"></div>
          <div style="background: var(--cream-200); height: 16px; width: 90%; margin-bottom: 18px; border-radius: 4px;"></div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: auto;">
            <div style="background: var(--cream-200); height: 24px; width: 30%; border-radius: 4px;"></div>
            <div style="background: var(--cream-200); height: 36px; width: 25%; border-radius: var(--radius);"></div>
          </div>
        `;
        g.appendChild(skeleton);
      }
    });
  }

  // Render Empty State
  function renderEmpty() {
    Object.keys(grids).forEach(key => {
      const g = grids[key];
      if (!g) return;
      g.innerHTML = "";
    });

    const glowSection = document.getElementById("glow-sets");
    if (glowSection) {
      const container = glowSection.querySelector(".wrap");
      const emptyDiv = document.createElement("div");
      emptyDiv.className = "empty-state-card";
      emptyDiv.innerHTML = `
        <span class="icon">🌿</span>
        <h3>No products found</h3>
        <p>We are currently gathering fresh botanical harvests. Please check back shortly for our hand-poured selections.</p>
        <button class="btn ghost" onclick="location.reload()">Reset Catalog</button>
      `;
      container.appendChild(emptyDiv);
    }
  }

  // Simulated Initialization matching WOW requirements (Default -> Loading -> Populate)
  const catalog = window.BM_CATALOG || [];
  
  if (catalog.length === 0) {
    renderEmpty();
  } else {
    const urlParams = typeof window !== "undefined" && window.location ? new URLSearchParams(window.location.search) : null;
    const stateParam = urlParams ? urlParams.get("state") : null;

    if (stateParam === "empty") {
      renderEmpty();
    } else if (stateParam === "loading") {
      renderSkeletons();
    } else {
      // Standard path: show loaders, then populate
      renderSkeletons();
      
      setTimeout(() => {
        // Clear skeletons
        Object.keys(grids).forEach(key => {
          const g = grids[key];
          if (g) g.innerHTML = "";
        });

        // Populate actual cards
        catalog.forEach((p) => {
          const g = grids[p.group];
          if (g) g.appendChild(productCard(p));
        });
      }, 400); // short delay for visual transition
    }
  }
})();
