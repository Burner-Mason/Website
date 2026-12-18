// Burner Mason — secure Stripe checkout client.
// Displays order totals and mounts Stripe Express Checkout Element.

(function () {
  const stripe = Stripe(window.BM_CONFIG.STRIPE_PUBLISHABLE_KEY);

  const cart = window.bmCartLoad();
  if (!cart.length) {
    location.href = "index.html";
    return;
  }

  // Render order summary
  function renderSummary() {
    const list = document.getElementById("summary-items");
    list.innerHTML = "";

    let subtotal = 0;
    cart.forEach((item) => {
      const row = document.createElement("div");
      row.className = "summary-item";

      const left = document.createElement("div");
      left.className = "item-meta";
      const name = document.createElement("span");
      name.className = "name";
      name.textContent = `${item.name} × ${item.qty}`;
      left.appendChild(name);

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
        left.appendChild(sub);
      }

      const right = document.createElement("div");
      right.className = "price";
      right.textContent = bmMoney(item.price * item.qty);

      row.append(left, right);
      list.appendChild(row);
      subtotal += item.price * item.qty;
    });

    const shipping = subtotal >= 3500 ? 0 : 500;
    document.getElementById("subtotal").textContent = bmMoney(subtotal);
    document.getElementById("shipping").textContent = shipping === 0 ? "Free" : bmMoney(shipping);
    document.getElementById("total").textContent = bmMoney(subtotal + shipping);
  }

  renderSummary();

  // Express Checkout Element integration
  const elements = stripe.elements({
    mode: "payment",
    amount: cart.reduce((sum, item) => sum + item.price * item.qty, 0) >= 3500
      ? cart.reduce((sum, item) => sum + item.price * item.qty, 0)
      : cart.reduce((sum, item) => sum + item.price * item.qty, 0) + 500,
    currency: "usd",
  });

  const ece = elements.create("expressCheckout", {
    paymentMethods: {
      applePay: "always",
      googlePay: "always",
    },
  });

  ece.on("ready", (ev) => {
    if (!ev.availablePaymentMethods) {
      document.getElementById("ece-error").textContent = "No express payment methods available in this browser.";
      document.getElementById("ece-error").hidden = false;
    }
  });

  ece.on("confirm", async (ev) => {
    // Fictional Stripe backend routing. Send cart and address.
    const res = await fetch(`${window.BM_CONFIG.API_URL}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cart: cart.map((it) => ({ sku: it.sku, qty: it.qty })),
        shippingAddress: ev.billingDetails?.address,
      }),
    });
    const data = await res.json();
    if (data.error) {
      document.getElementById("ece-error").textContent = data.error;
      document.getElementById("ece-error").hidden = false;
    } else {
      ev.complete("success");
      // Simulate confirmation redirect
      window.bmCartClear();
      alert("Order placed successfully! Check your email for confirmation.");
      location.href = "index.html";
    }
  });

  ece.mount("#express-checkout-element");
})();
