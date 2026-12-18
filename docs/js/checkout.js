// Burner Mason — order review and checkout redirect flow.
(function () {
  "use strict";

  const elements = {
    summaryItems: document.getElementById("summary-items"),
    summaryFooter: document.getElementById("summary-footer"),
    checkoutBtn: document.getElementById("checkout-btn"),
    emailInput: document.getElementById("checkout-email"),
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

  function renderSummary() {
    const state = window.BM_CART.getState();
    const skus = Object.keys(state);

    if (!elements.summaryItems || !elements.summaryFooter) return;

    if (skus.length === 0) {
      elements.summaryItems.innerHTML = `<p class="empty-msg">Your cart is empty. <a href="index.html">Back to shop</a></p>`;
      elements.summaryFooter.innerHTML = "";
      if (elements.checkoutBtn) elements.checkoutBtn.disabled = true;
      return;
    }

    if (elements.checkoutBtn) elements.checkoutBtn.disabled = false;

    // Render items list
    elements.summaryItems.innerHTML = "";
    let subtotal = 0;

    skus.forEach(function (sku) {
      const qty = state[sku];
      const product = lookupProduct(sku);
      if (!product) return;

      subtotal += product.price * qty;

      const item = document.createElement("div");
      item.className = "summary-item";

      const titleLine = document.createElement("div");
      titleLine.className = "summary-item-line";

      const title = document.createElement("span");
      title.className = "summary-item-title";
      title.textContent = `${product.name} × ${qty}`;

      const price = document.createElement("span");
      price.className = "price";
      price.textContent = ((product.price * qty) / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
      });

      titleLine.append(title, price);
      item.appendChild(titleLine);

      // Add constituents list if it's a bundle
      const constituentText = getFormattedConstituents(product);
      if (constituentText) {
        const desc = document.createElement("p");
        desc.className = "item-desc";
        desc.style.margin = "4px 0 0 0";
        desc.style.fontSize = "13px";
        desc.style.color = "var(--rose-gold)";
        desc.textContent = constituentText;
        item.appendChild(desc);
      }

      elements.summaryItems.appendChild(item);
    });

    // Render subtotal line
    elements.summaryFooter.innerHTML = "";
    const subLine = document.createElement("div");
    subLine.className = "summary-subtotal-line";
    const subLabel = document.createElement("span");
    subLabel.textContent = "Subtotal";
    const subVal = document.createElement("span");
    subVal.className = "price";
    subVal.textContent = (subtotal / 100).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });
    subLine.append(subLabel, subVal);
    elements.summaryFooter.appendChild(subLine);
  }

  function handleCheckout(e) {
    e.preventDefault();

    const state = window.BM_CART.getState();
    const skus = Object.keys(state);
    if (skus.length === 0) return;

    if (!elements.emailInput) return;
    const email = elements.emailInput.value.trim();
    if (!email) {
      alert("Please enter a valid email address first.");
      return;
    }

    // Build the checkout session line items
    const lineItems = skus.map(function (sku) {
      const product = lookupProduct(sku);
      return {
        price: product.priceId,
        quantity: state[sku],
      };
    });

    // Disable checkout button and display loading state
    if (elements.checkoutBtn) {
      elements.checkoutBtn.disabled = true;
      elements.checkoutBtn.textContent = "Redirecting to payment…";
    }

    fetch(window.BM_CONFIG.CHECKOUT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email,
        items: lineItems,
      }),
    })
      .then(function (res) {
        if (!res.ok) {
          throw new Error(`Server returned status: ${res.status}`);
        }
        return res.json();
      })
      .then(function (data) {
        if (data && data.url) {
          window.location.href = data.url;
        } else {
          throw new Error("Missing checkout URL in server response.");
        }
      })
      .catch(function (err) {
        console.error("Checkout redirection failed:", err);
        alert(
          "We ran into a small problem preparing your order. Please try again in a moment, or contact us at help@burnermason.com if it keeps happening.",
        );
        if (elements.checkoutBtn) {
          elements.checkoutBtn.disabled = false;
          elements.checkoutBtn.textContent = "Continue to payment";
        }
      });
  }

  function bindUI() {
    const form = document.getElementById("checkout-form");
    if (form) form.addEventListener("submit", handleCheckout);

    window.BM_CART.subscribe(renderSummary);
    renderSummary();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindUI);
  } else {
    bindUI();
  }
})();