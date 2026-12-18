// Burner Mason — homepage product grids.
// Cart + drawer behavior lives in ui.js (shared across pages).

(function () {
  const grids = {
    "Glow Sets": document.getElementById("grid-glow-sets"),
    Lips: document.getElementById("grid-lips"),
    Hands: document.getElementById("grid-hands"),
  };

  const urlParams = new URLSearchParams(window.location.search);
  const stateParam = urlParams.get("state");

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

  function renderSkeletonLoaders() {
    Object.keys(grids).forEach(key => {
      const g = grids[key];
      if (g) {
        g.innerHTML = "";
        for (let i = 0; i < 3; i++) {
          const skel = document.createElement("div");
          skel.className = "card animate-pulse";
          skel.style.backgroundColor = "var(--cream-200)";
          skel.style.border = "1px solid var(--cream-300)";
          skel.style.minHeight = "280px";
          skel.innerHTML = `
            <div style="background: var(--cream-300); height: 160px; border-radius: var(--radius); margin-bottom: 16px;"></div>
            <div style="background: var(--cream-300); height: 24px; border-radius: var(--radius); width: 60%; margin-bottom: 12px;"></div>
            <div style="background: var(--cream-300); height: 16px; border-radius: var(--radius); width: 85%; margin-bottom: 20px;"></div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <div style="background: var(--cream-300); height: 24px; border-radius: var(--radius); width: 25%;"></div>
              <div style="background: var(--cream-300); height: 32px; border-radius: var(--radius); width: 30%;"></div>
            </div>
          `;
          g.appendChild(skel);
        }
      }
    });
  }

  function renderEmptyState() {
    // Hide main grids/sections and show centered clean empty card
    const glowSetsSec = document.getElementById("glow-sets");
    const lipsSec = document.getElementById("lips");
    const handsSec = document.getElementById("hands");
    if (glowSetsSec) glowSetsSec.style.display = "none";
    if (lipsSec) lipsSec.style.display = "none";
    if (handsSec) handsSec.style.display = "none";

    const mainEl = document.querySelector("main");
    if (mainEl) {
      // Check if empty-state element already exists
      let emptyDiv = document.getElementById("empty-state-container");
      if (!emptyDiv) {
        emptyDiv = document.createElement("div");
        emptyDiv.id = "empty-state-container";
        emptyDiv.className = "wrap";
        emptyDiv.style.padding = "80px 24px";
        emptyDiv.innerHTML = `
          <div class="empty-state-card" style="background: var(--cream-100); border: 1px solid var(--cream-200); border-radius: var(--radius); padding: 48px 32px; text-align: center; max-width: 480px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; justify-content: center;">
            <div class="icon" style="font-size: 48px; color: var(--sage-500); margin-bottom: 16px;">🌿🗄️</div>
            <h3 style="font-size: 24px; margin: 0 0 8px; font-family: 'Playfair Display', serif; color: var(--sage-700);">${window.BM_CATALOG && window.BM_CATALOG.length === 0 ? "No products found" : "No products found"}</h3>
            <p style="color: var(--sage-600); font-size: 15px; margin: 0 0 20px;">Our catalog seems to be empty right now or no products match your filter.</p>
            <button class="btn reset-category" onclick="window.location.href='index.html'" style="background: var(--sage-600); border-color: var(--sage-600); color: var(--cream-50);">Reset category filter</button>
          </div>
        `;
        mainEl.prepend(emptyDiv);
      }
    }
  }

  if (stateParam === "loading") {
    renderSkeletonLoaders();
  } else if (stateParam === "empty" || !window.BM_CATALOG || window.BM_CATALOG.length === 0) {
    renderEmptyState();
  } else {
    (window.BM_CATALOG || []).forEach((p) => {
      const g = grids[p.group];
      if (g) g.appendChild(productCard(p));
    });
  }
})();
