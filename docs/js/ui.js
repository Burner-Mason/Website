// Burner Mason — Global UI controller (Theme toggle + Cart Drawer).
// Coordinates state sync between local storage and DOM.

(function () {
  // --- 1. Money Formatter ---
  window.bmMoney = function (cents) {
    return "$" + (cents / 100).toFixed(2);
  };

  // --- 2. Theme Toggle ---
  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("bm_theme", next);
    });
  }

  // --- 3. Product Visual Helpers (No images as of launch) ---
  window.bmProductImage = function (p, context, isBig) {
    const img = document.createElement("img");
    img.src = p.image;
    img.alt = p.name;
    return img;
  };

  window.bmComingSoon = function (p, isBig) {
    const el = document.createElement("span");
    el.className = "soon-badge";
    el.textContent = "Soon";
    return el;
  };

  // --- 4. Cart Drawer Rendering ---
  const drawer = document.getElementById("drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  const openBtn = document.getElementById("open-cart");
  const closeBtn = document.getElementById("close-cart");

  window.bmCartOpen = function () {
    drawer.setAttribute("aria-hidden", "false");
    backdrop.classList.add("is-visible");
    document.body.style.overflow = "hidden"; // Prevent background scroll
    bmCartRender();
  };

  window.bmCartClose = function () {
    drawer.setAttribute("aria-hidden", "true");
    backdrop.classList.remove("is-visible");
    document.body.style.overflow = "";
  };

  if (openBtn) openBtn.addEventListener("click", window.bmCartOpen);
  if (closeBtn) closeBtn.addEventListener("click", window.bmCartClose);
  if (backdrop) backdrop.addEventListener("click", window.bmCartClose);

  // Sync cart counter badge on header
  function syncBadge() {
    const count = window.bmCartCount();
    const badges = document.querySelectorAll(".cart-count");
    badges.forEach((b) => (b.textContent = count));
  }

  function bmCartRender() {
    const list = document.getElementById("cart-items");
    const footer = document.getElementById("cart-footer");
    if (!list || !footer) return;

    const cart = window.bmCartLoad();
    syncBadge();

    if (!cart.length) {
      list.innerHTML = `<div class="empty">Your cart is empty.</div>`;
      footer.innerHTML = "";
      return;
    }

    list.innerHTML = "";
    let subtotal = 0;

    cart.forEach((item) => {
      const el = document.createElement("div");
      el.className = "item";

      const meta = document.createElement("div");
      meta.className = "item-meta";
      const name = document.createElement("span");
      name.className = "name";
      name.textContent = item.name;
      meta.appendChild(name);

      // If item has constituents, render them as a sub-list
      if (item.constituents && item.constituents.length) {
        const sub = document.createElement("span");
        sub.className = "constituents-list";
        // Map SKUs back to names
        const names = item.constituents
          .map((sku) => {
            const p = window.BM_CATALOG.find((x) => x.sku === sku);
            return p ? p.name.replace(/\s*\(Original\)/, "").replace(/\s*\(Day\)/, "") : sku;
          })
          .filter(Boolean);
        sub.textContent = `Includes: ${names.join(", ")}`;
        meta.appendChild(sub);
      }

      const price = document.createElement("span");
      price.className = "price";
      price.textContent = bmMoney(item.price);
      meta.appendChild(price);

      const row = document.createElement("div");
      row.className = "qty-row";

      const left = document.createElement("div");
      left.className = "qty";
      left.innerHTML = `
        <button class="qty-btn dec" data-sku="${item.sku}">–</button>
        <span class="qty-val">${item.qty}</span>
        <button class="qty-btn inc" data-sku="${item.sku}">+</button>
      `;

      const right = document.createElement("div");
      right.className = "row-total";
      right.textContent = bmMoney(item.price * item.qty);

      row.append(left, right);
      el.append(meta, row);
      list.appendChild(el);

      subtotal += item.price * item.qty;
    });

    const shipping = subtotal >= 3500 ? 0 : 500;
    const shippingText = shipping === 0 ? "Free" : bmMoney(shipping);

    footer.innerHTML = `
      <div class="footer-row">
        <span>Subtotal</span>
        <span>${bmMoney(subtotal)}</span>
      </div>
      <div class="footer-row text-secondary">
        <span>Shipping</span>
        <span>${shippingText}</span>
      </div>
      <div class="footer-row total">
        <span>Total</span>
        <span>${bmMoney(subtotal + shipping)}</span>
      </div>
      <p class="shipping-disclaimer text-secondary">
        ${shipping > 0 ? `Add <strong>${bmMoney(3500 - subtotal)}</strong> more for free shipping.` : "Your order ships free!"}
      </p>
      <button class="btn block checkout-btn" id="checkout-btn">Proceed to checkout</button>
    `;

    document.getElementById("checkout-btn").addEventListener("click", () => {
      location.href = "checkout.html";
    });
  }

  // --- 5. Global Cart Action Handler (delegation) ---
  document.addEventListener("click", (ev) => {
    const addSku = ev.target.getAttribute("data-add");
    if (addSku) {
      window.bmCartAdd(addSku);
      window.bmCartOpen();
      return;
    }

    if (ev.target.classList.contains("qty-btn")) {
      const sku = ev.target.getAttribute("data-sku");
      if (ev.target.classList.contains("inc")) {
        window.bmCartAdd(sku);
      } else {
        window.bmCartDec(sku);
      }
      bmCartRender();
    }
  });

  // Initial header sync
  syncBadge();
})();
