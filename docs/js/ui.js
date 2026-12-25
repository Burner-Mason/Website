// Burner Mason — shared UI behavior (header cart button + cart drawer).
// Included on every page that has the cart drawer markup (index, about, product).
// Safe to include on pages without the drawer — it no-ops if the nodes are absent.

(function () {
  const drawer = document.getElementById("drawer");
  const countEl = document.getElementById("cart-count");
  const savedCountEl = document.getElementById("saved-count");

  // Keep the header count in sync even on pages without a drawer.
  function syncCount() {
    if (countEl) countEl.textContent = BMCart.count();
  }

  function syncSavedCount() {
    if (savedCountEl && window.BMSaved) {
      savedCountEl.textContent = BMSaved.count();
    }
  }

  function syncSavedHearts() {
    if (!window.BMSaved) return;
    const btns = document.querySelectorAll('[data-testid="save-product-btn"]');
    btns.forEach((btn) => {
      const sku = btn.getAttribute("data-sku");
      if (sku) {
        const saved = BMSaved.has(sku);
        if (btn.classList.contains("card-save-btn")) {
          btn.textContent = saved ? "♥" : "♡";
        } else {
          btn.textContent = saved ? "Saved to Favorites ♥" : "Save to Favorites ♡";
        }
        if (saved) {
          btn.classList.add("saved");
        } else {
          btn.classList.remove("saved");
        }
      }
    });
  }

  // Register saved items count updates
  document.addEventListener("bm:saved-changed", () => {
    syncSavedCount();
    syncSavedHearts();
  });
  syncSavedCount();
  syncSavedHearts();

  // ---- Add-to-cart (global delegation) ----
  // Product cards are wrapped in links, so prevent navigation when the Add
  // button itself is clicked. We never auto-open the cart — patrons browse and
  // open it on their own. Just a quiet "Added" confirmation.
  function flashAdded(btn) {
    if (btn.dataset.flashing) return;
    const original = btn.dataset.label || btn.textContent;
    btn.dataset.label = original;
    btn.dataset.flashing = "1";
    btn.textContent = "Added";
    setTimeout(() => {
      btn.textContent = original;
      delete btn.dataset.flashing;
    }, 1100);
  }

  document.addEventListener("click", (e) => {
    // Buy now: add the item and jump straight to checkout (fast path).
    const buy = e.target.closest("[data-buy]");
    if (buy) {
      e.preventDefault();
      BMCart.add(buy.dataset.buy, 1);
      window.location.href = "checkout.html";
      return;
    }
    const add = e.target.closest("[data-add]");
    if (!add) return;
    e.preventDefault(); // don't follow a surrounding product link
    BMCart.add(add.dataset.add, 1);
    flashAdded(add);
  });

  // ---- Cart drawer (only if present on this page) ----
  if (drawer) {
    const backdrop = document.getElementById("drawer-backdrop");
    const itemsEl = document.getElementById("cart-items");
    const footerEl = document.getElementById("cart-footer");
    const openBtn = document.getElementById("open-cart");
    const closeBtn = document.getElementById("close-cart");
    let promptOpen = false;

    const open = () => {
      drawer.classList.add("open");
      backdrop.classList.add("open");
      drawer.setAttribute("aria-hidden", "false");
    };
    const close = () => {
      drawer.classList.remove("open");
      backdrop.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
    };

    if (openBtn) openBtn.addEventListener("click", open);
    if (closeBtn) closeBtn.addEventListener("click", close);
    if (backdrop) backdrop.addEventListener("click", close);
    document.addEventListener("keydown", (e) => e.key === "Escape" && close());

    let progressContainer = drawer.querySelector('[data-testid="shipping-progress-container"]');
    if (!progressContainer) {
      progressContainer = document.createElement("div");
      progressContainer.setAttribute("data-testid", "shipping-progress-container");
      progressContainer.className = "shipping-progress";
      progressContainer.style.padding = "16px 24px";
      progressContainer.style.background = "var(--cream-2)";
      progressContainer.style.borderBottom = "1px solid var(--line)";
      progressContainer.style.fontSize = "14px";
      progressContainer.innerHTML = `<span data-testid="shipping-progress-text"></span>`;
      drawer.insertBefore(progressContainer, itemsEl);
    }

    function renderCart() {
      const lines = BMCart.lines();
      syncCount();

      const progressContainer = drawer.querySelector('[data-testid="shipping-progress-container"]');
      if (!lines.length) {
        promptOpen = false;
        drawer.classList.add("empty-cart");
        itemsEl.innerHTML = `<p class="empty" data-testid="cart-empty-message">Your cart is empty.</p>`;
        footerEl.innerHTML = "";
        if (progressContainer) {
          progressContainer.style.display = "none";
        }
        return;
      }

      drawer.classList.remove("empty-cart");

      let html = `<button class="btn quiet-empty" data-testid="empty-cart-btn" type="button">Empty cart</button>`;
      if (promptOpen) {
        html += `
      <div class="confirmation-prompt" data-testid="empty-cart-prompt">
        <p>Remove everything from your cart?</p>
        <div class="prompt-actions">
          <button class="btn" data-testid="empty-cart-yes" type="button">Yes, empty it</button>
          <button class="btn btn-secondary" data-testid="empty-cart-cancel" type="button">Keep my items</button>
        </div>
      </div>`;
      }

      html += lines
        .map(
          (l) => {
            let breakdown = "";
            if (l.constituents && l.constituents.length) {
              const names = l.constituents.map(cSku => {
                const item = (window.BM_CATALOG || []).find(p => p.sku === cSku);
                return item ? item.name : cSku;
              });
              breakdown = `<div class="constituent-breakdown" style="font-size: 0.85em; opacity: 0.8; margin-top: 4px;">Includes: ${names.join(", ")}</div>`;
            }
            return `
        <div class="line" data-testid="cart-item">
          <span class="name">${l.name}${breakdown}</span>
          <span class="lt">${bmMoney(l.lineTotal)}</span>
          <div class="qty">
            <button data-dec="${l.sku}" aria-label="Decrease">−</button>
            <span>${l.qty}</span>
            <button data-inc="${l.sku}" aria-label="Increase">+</button>
          </div>
          <button class="rm" data-rm="${l.sku}">Remove</button>
        </div>`;
          }
        )
        .join("");

      itemsEl.innerHTML = html;

      const subtotal = BMCart.subtotal();
      const threshold = window.BM_CONFIG.FREE_SHIPPING_THRESHOLD;
      const met = subtotal >= threshold;
      const remaining = threshold - subtotal;

      if (progressContainer) {
        progressContainer.style.display = "";
        const progressText = progressContainer.querySelector('[data-testid="shipping-progress-text"]');
        if (progressText) {
          if (met) {
            progressText.textContent = "You've got free shipping";
          } else {
            progressText.textContent = `You're ${bmMoney(remaining)} away from free shipping`;
          }
        }
      }

      footerEl.innerHTML = `
        <div class="subtotal">
          <span>Subtotal</span>
          <span class="amt">${bmMoney(subtotal)}</span>
        </div>
        <p class="ship-hint ${met ? "met" : ""}">
          ${met ? "You've got free shipping." : `Add ${bmMoney(remaining)} more for free shipping.`}
        </p>
        <a class="btn block" href="checkout.html">Checkout</a>`;
    }

    itemsEl.addEventListener("click", (e) => {
      const inc = e.target.closest("[data-inc]");
      const dec = e.target.closest("[data-dec]");
      const rm = e.target.closest("[data-rm]");
      if (inc) BMCart.add(inc.dataset.inc, 1);
      if (dec) BMCart.add(dec.dataset.dec, -1);
      if (rm) BMCart.remove(rm.dataset.rm);

      const emptyBtn = e.target.closest('[data-testid="empty-cart-btn"]');
      const cancelBtn = e.target.closest('[data-testid="empty-cart-cancel"]');
      const yesBtn = e.target.closest('[data-testid="empty-cart-yes"]');
      if (emptyBtn) {
        // Open the empty cart confirmation prompt
        promptOpen = true;
        renderCart();
      }
      if (cancelBtn) {
        // Close prompt and keep current items
        promptOpen = false;
        renderCart();
      }
      if (yesBtn) {
        // Empty the cart, close the prompt, and clear local storage
        promptOpen = false;
        BMCart.clear();
      }
    });

    document.addEventListener("bm:cart-changed", renderCart);
    renderCart();
  } else {
    // No drawer on this page — still keep the count badge current.
    document.addEventListener("bm:cart-changed", syncCount);
    syncCount();
  }

  // ---- Homepage Gallery switcher ----
  const mainGalleryImg = document.getElementById("main-gallery-img");
  const homepageThumbs = document.querySelectorAll(".gallery-thumbs .thumb-btn");
  if (mainGalleryImg && homepageThumbs.length) {
    homepageThumbs.forEach(btn => {
      btn.addEventListener("click", () => {
        const newImgSrc = btn.getAttribute("data-img");
        const newImgAlt = btn.getAttribute("data-alt");
        if (newImgSrc && mainGalleryImg) {
          mainGalleryImg.setAttribute("src", newImgSrc);
          mainGalleryImg.setAttribute("alt", newImgAlt || "");
        }
        homepageThumbs.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });
  }
})();
