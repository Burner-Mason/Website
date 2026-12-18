// Burner Mason — shopping cart drawer UI.
(function () {
  "use strict";

  const elements = {
    cartCount: document.getElementById("cart-count"),
    cartItems: document.getElementById("cart-items"),
    cartFooter: document.getElementById("cart-footer"),
    drawer: document.getElementById("drawer"),
    backdrop: document.getElementById("drawer-backdrop"),
    openBtn: document.getElementById("open-cart"),
    closeBtn: document.getElementById("close-cart"),
  };

  // State helper: lookup display details from local catalog
  function lookupProduct(sku) {
    return window.BM_CATALOG.find((p) => p.sku === sku);
  }

  function getFormattedConstituents(product) {
    if (!product || !product.constituents || !product.constituents.length) return "";
    const names = product.constituents.map(sku => {
      const subProd = lookupProduct(sku);
      return subProd ? subProd.name : sku;
    });
    return "Includes: " + names.join(", ");
  }

  function renderCart() {
    const state = window.BM_CART.getState();
    const skus = Object.keys(state);

    // 1. Update global header badge.
    // Sum total items in cart.
    const count = skus.reduce((sum, k) => sum + state[k], 0);
    if (elements.cartCount) elements.cartCount.textContent = count;

    if (!elements.cartItems || !elements.cartFooter) return;

    // Empty state
    if (skus.length === 0) {
      elements.cartItems.innerHTML = `<div class="empty"><h3>Your cart is empty</h3><p>Balms, oils, and salves waiting for a good home.</p></div>`;
      elements.cartFooter.innerHTML = "";
      return;
    }

    // 2. Render items list
    elements.cartItems.innerHTML = "";
    let subtotal = 0;

    skus.forEach(function (sku) {
      const qty = state[sku];
      const product = lookupProduct(sku);
      if (!product) return; // skip missing catalog entries

      subtotal += product.price * qty;

      const item = document.createElement("div");
      item.className = "item";

      // Item image
      const thumb = document.createElement("div");
      thumb.className = "item-thumb";
      if (product.image) {
        thumb.appendChild(window.bmProductImage(product, "card"));
      } else {
        thumb.appendChild(window.bmComingSoon(product));
      }
      item.appendChild(thumb);

      // Item details
      const details = document.createElement("div");
      details.className = "item-details";

      const titleLine = document.createElement("div");
      titleLine.className = "item-title-line";
      const title = document.createElement("span");
      title.className = "item-title";
      title.textContent = product.name;
      const price = document.createElement("span");
      price.className = "price";
      price.textContent = ((product.price * qty) / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
      });
      titleLine.append(title, price);
      details.appendChild(titleLine);

      // Add constituents list if it's a bundle
      const constituentText = getFormattedConstituents(product);
      if (constituentText) {
        const desc = document.createElement("p");
        desc.className = "item-desc";
        desc.textContent = constituentText;
        details.appendChild(desc);
      }

      // Quantity controls
      const qtyLine = document.createElement("div");
      qtyLine.className = "item-qty-line";
      const label = document.createElement("span");
      label.className = "qty-label";
      label.textContent = "Quantity";

      const picker = document.createElement("div");
      picker.className = "qty-picker";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "dec";
      decBtn.textContent = "−";
      decBtn.setAttribute("data-dec", sku);
      decBtn.ariaLabel = `Decrease quantity of ${product.name}`;

      const num = document.createElement("span");
      num.className = "num";
      num.textContent = qty;

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "inc";
      incBtn.textContent = "+";
      incBtn.setAttribute("data-inc", sku);
      incBtn.ariaLabel = `Increase quantity of ${product.name}`;

      picker.append(decBtn, num, incBtn);
      qtyLine.append(label, picker);
      details.appendChild(qtyLine);

      item.appendChild(details);
      elements.cartItems.appendChild(item);
    });

    // 3. Render Footer (Subtotal, Shipping message, Checkout buttons)
    elements.cartFooter.innerHTML = "";

    const subLine = document.createElement("div");
    subLine.className = "subtotal-line";
    const subLabel = document.createElement("span");
    subLabel.textContent = "Subtotal";
    const subVal = document.createElement("span");
    subVal.className = "price";
    subVal.textContent = (subtotal / 100).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });
    subLine.append(subLabel, subVal);

    const shipLine = document.createElement("p");
    shipLine.className = "shipping-note";
    const threshold = window.BM_CONFIG.FREE_SHIPPING_THRESHOLD;
    if (subtotal >= threshold) {
      shipLine.innerHTML = "🎉 <strong>You've earned free shipping!</strong>";
    } else {
      const remaining = (threshold - subtotal) / 100;
      shipLine.innerHTML = `You're <strong>$${remaining.toFixed(2)}</strong> away from free shipping.`;
    }

    const checkoutBtn = document.createElement("a");
    checkoutBtn.href = "checkout.html";
    checkoutBtn.className = "btn block";
    checkoutBtn.textContent = "Continue to checkout";

    elements.cartFooter.append(subLine, shipLine, checkoutBtn);
  }

  // Drawer animation/visibility managers
  function openCart() {
    if (!elements.drawer || !elements.backdrop) return;
    elements.drawer.setAttribute("aria-hidden", "false");
    elements.drawer.classList.add("open");
    elements.backdrop.classList.add("open");
  }

  function closeCart() {
    if (!elements.drawer || !elements.backdrop) return;
    elements.drawer.setAttribute("aria-hidden", "true");
    elements.drawer.classList.remove("open");
    elements.backdrop.classList.remove("open");
  }

  // Action listeners
  function bindUI() {
    if (elements.openBtn) elements.openBtn.addEventListener("click", openCart);
    if (elements.closeBtn) elements.closeBtn.addEventListener("click", closeCart);
    if (elements.backdrop) elements.backdrop.addEventListener("click", closeCart);

    // Global intercept for dec/inc button clicks inside the drawer
    if (elements.cartItems) {
      elements.cartItems.addEventListener("click", function (e) {
        const incSku = e.target.getAttribute("data-inc");
        if (incSku) {
          window.BM_CART.increment(incSku);
          return;
        }
        const decSku = e.target.getAttribute("data-dec");
        if (decSku) {
          window.BM_CART.decrement(decSku);
          return;
        }
      });
    }

    // Intercept "Add to cart" / "Buy it now" on store or detail pages
    document.body.addEventListener("click", function (e) {
      const addSku = e.target.getAttribute("data-add");
      if (addSku) {
        window.BM_CART.increment(addSku);
        openCart();
        return;
      }
      const buySku = e.target.getAttribute("data-buy");
      if (buySku) {
        window.BM_CART.increment(buySku);
        window.location.href = "checkout.html";
        return;
      }
    });

    // Re-render drawer UI whenever cart state updates
    window.BM_CART.subscribe(renderCart);
    renderCart(); // first paint
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindUI);
  } else {
    bindUI();
  }
})();