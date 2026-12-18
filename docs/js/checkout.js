// Burner Mason — on-site checkout.
// Two paths:
//   EXPRESS (top): Apple Pay / Google Pay lead. The wallet supplies the shipping
//     address; we compute live Shippo rates in the wallet sheet (deferred intent).
//   MANUAL (below): address form -> live rates -> card (Payment Element).

(function () {
  const RATES_URL = window.BM_CONFIG.RATES_URL.replace(/\/$/, "");
  const CHECKOUT_URL = window.BM_CONFIG.CHECKOUT_URL.replace(/\/$/, "");
  const JSON_H = { "Content-Type": "application/json" };
  const $ = (id) => document.getElementById(id);

  let stripe = null;
  const getStripe = () => (stripe = stripe || Stripe(window.BM_CONFIG.STRIPE_PUBLISHABLE_KEY));

  // manual (card) flow state
  let selectedRate = null;
  let elements = null;
  let paymentEl = null;
  let paying = false;
  // express (wallet) flow state
  let exElements = null;
  let exEl = null;
  let exRates = [];
  let exRateId = null;

  function appearance() {
    const root = document.documentElement.getAttribute("data-theme");
    const dark = root === "dark" || (!root && window.matchMedia("(prefers-color-scheme: dark)").matches);
    return { theme: dark ? "night" : "stripe" };
  }

  // ---- Order summary (trusted catalog data) ----
  function renderSummary() {
    const lines = BMCart.lines();
    if (!lines.length) {
      $("empty-state").hidden = false;
      $("address-form").hidden = true;
      $("summary-lines").innerHTML = "";
      $("summary-totals").innerHTML = "";
      return false;
    }
    $("summary-lines").innerHTML = lines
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
          return `<div class="line">
            <span class="name">${l.name}${l.qty > 1 ? ` ×${l.qty}` : ""}${breakdown}</span>
            <span class="lt">${bmMoney(l.lineTotal)}</span>
          </div>`;
        }
      )
      .join("");
    renderTotals();
    return true;
  }

  function renderTotals() {
    const subtotal = BMCart.subtotal();
    const ship = selectedRate ? selectedRate.amount : null;
    const rows = [`<div class="row"><span>Subtotal</span><span>${bmMoney(subtotal)}</span></div>`];
    rows.push(
      `<div class="row"><span>Shipping</span><span>${
        ship === null ? "—" : ship === 0 ? "Free" : bmMoney(ship)
      }</span></div>`
    );
    rows.push(`<div class="row grand"><span>Total</span><span>${bmMoney(subtotal + (ship || 0))}</span></div>`);
    $("summary-totals").innerHTML = rows.join("");
  }

  function msgInto(boxId, text, isError) {
    const box = $(boxId);
    box.innerHTML = "";
    if (!text) return;
    const d = document.createElement("div");
    d.className = "msg" + (isError ? " err" : "");
    d.textContent = text;
    box.appendChild(d);
  }
  const setMsg = (t, e) => msgInto("rates-msg", t, e);
  const payMsg = (t, e) => msgInto("payment-msg", t, e);
  const exMsg = (t, e) => msgInto("express-msg", t, e);

  function readAddress() {
    const get = (id) => $(id).value.trim();
    return {
      name: get("name"), email: get("email"), line1: get("line1"), line2: get("line2"),
      city: get("city"), state: get("state"), zip: get("zip"), country: $("country").value,
    };
  }

  async function fetchRates(address) {
    const res = await fetch(RATES_URL, { method: "POST", headers: JSON_H, body: JSON.stringify({ items: BMCart.payload(), address }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not fetch shipping rates.");
    return data.rates || [];
  }

  // =================== EXPRESS (wallet-first) ===================
  function lineItems() {
    return BMCart.lines().map((l) => ({ name: `${l.name}${l.qty > 1 ? ` ×${l.qty}` : ""}`, amount: l.lineTotal }));
  }

  // Debug timing helper.
  let startMs = Date.now();
  const logTime = (step) => {
    const el = $("express-debug");
    if (!el) return;
    const ms = Date.now() - startMs;
    el.textContent = `${el.textContent} [${step}: ${ms}ms]`.trim();
  };

  async function initExpress() {
    if (!renderSummary()) return;

    try {
      const stripeInstance = getStripe();
      logTime("Stripe init");

      // Setup the Express Checkout Element (Apple Pay, Google Pay).
      const sub = BMCart.subtotal();
      exElements = stripeInstance.elements({
        mode: "payment",
        amount: sub,
        currency: "usd",
        appearance: appearance(),
      });

      exEl = exElements.create("expressCheckout", {
        paymentMethods: { applePay: "always", googlePay: "always" },
      });

      exEl.on("ready", ({ availablePaymentMethods }) => {
        logTime("ECE ready");
        const hasWallets = availablePaymentMethods && (availablePaymentMethods.applePay || availablePaymentMethods.googlePay);
        if (hasWallets) {
          $("express-top").hidden = false;
        }
      });

      exEl.on("loaderror", (err) => {
        logTime("ECE loaderror");
        console.error("Express Checkout loaderror:", err);
      });

      // Handle the click (wallet opening)
      exEl.on("click", (event) => {
        const resolve = event.resolve;
        resolve(); // proceed to show the sheet
      });

      // Handle shipping address change inside the sheet
      exEl.on("shippingaddresschange", async (event) => {
        const resolve = event.resolve;
        const addr = event.shippingAddress;

        // Strip down to what Shippo needs for a rate check.
        const mockAddress = {
          name: "Patron",
          email: "patron@example.com",
          line1: "123 Main St",
          city: addr.city || "Seattle",
          state: addr.state || "WA",
          zip: addr.postalCode || "98101",
          country: addr.country,
        };

        // Enforce a tight client-side timeout so we fail fast and visibly
        // rather than letting Apple's native 30s sheet timeout freeze the UI.
        const ratePromise = fetchRates(mockAddress);
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Shipping service timed out. Please enter your address below.")), 12000)
        );

        try {
          exMsg("");
          exRates = await Promise.race([ratePromise, timeoutPromise]);
          if (!exRates.length) {
            throw new Error("No shipping options available for this address.");
          }

          // Map rates to Stripe's format.
          const options = exRates.map((r) => ({
            id: r.id,
            label: r.name,
            detail: r.duration || "Delivery",
            amount: r.amount,
          }));

          exRateId = options[0].id;
          const selected = exRates.find((r) => r.id === exRateId);
          const shipAmt = selected ? selected.amount : 0;

          resolve({
            shippingOptions: options,
            lineItems: [...lineItems(), { name: `Shipping: ${selected.name}`, amount: shipAmt }],
          });
        } catch (err) {
          console.error("shippingaddresschange error:", err);
          exMsg(err.message, true);
          resolve({ shippingOptions: [] }); // abort sheet / force manual entry
        }
      });

      // Handle shipping option selection inside the sheet
      exEl.on("shippingoptionchange", (event) => {
        const resolve = event.resolve;
        const opt = event.shippingOption;
        exRateId = opt.id;

        const selected = exRates.find((r) => r.id === exRateId);
        const shipAmt = selected ? selected.amount : opt.amount;

        resolve({
          lineItems: [...lineItems(), { name: `Shipping: ${opt.label}`, amount: shipAmt }],
        });
      });

      // Handle final wallet confirmation
      exEl.on("confirm", async (event) => {
        const stripeInstance = getStripe();
        exMsg("");

        try {
          const selected = exRates.find((r) => r.id === exRateId);
          const shipAmt = selected ? selected.amount : 0;
          const totalCents = BMCart.subtotal() + shipAmt;

          // Request a PaymentIntent from our backend.
          const res = await fetch(CHECKOUT_URL, {
            method: "POST",
            headers: JSON_H,
            body: JSON.stringify({
              items: BMCart.payload(),
              rateId: exRateId,
              // The wallet has the actual address, but the server needs it
              // to associate with the order. We extract it from the token.
              // Stripe's event.paymentMethod contains the billing/shipping info.
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Checkout failed.");

          // Confirm the payment with Stripe.
          const { error: confirmError } = await stripeInstance.confirmPayment({
            elements: exElements,
            clientSecret: data.clientSecret,
            confirmParams: { return_url: location.origin + "/success.html" },
            redirect: "if_required",
          });

          if (confirmError) throw confirmError;

          // If no redirect was needed, proceed.
          event.complete("success");
          BMCart.clear();
          window.location.href = "success.html";
        } catch (err) {
          console.error("confirm error:", err);
          exMsg(err.message, true);
          event.complete("fail");
        }
      });

      exEl.mount("#express-top-element");
    } catch (err) {
      console.error("Express checkout failed to load:", err);
    }
  }

  // =================== MANUAL (card-first) ===================
  // Address form triggers shipping rates check.
  const form = $("address-form");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (paying) return;

      setMsg("");
      const btn = $("rates-btn");
      const original = btn.textContent;
      btn.textContent = "Checking rates…";
      btn.disabled = true;

      try {
        const address = readAddress();
        // Validation check.
        if (!address.name || !address.email || !address.line1 || !address.city || !address.state || !address.zip) {
          throw new Error("Please fill out all required shipping fields.");
        }

        const rates = await fetchRates(address);
        renderRates(rates);
      } catch (err) {
        setMsg(err.message, true);
      } finally {
        btn.textContent = original;
        btn.disabled = false;
      }
    });
  }

  function renderRates(rates) {
    const list = $("rates-list");
    list.innerHTML = "";
    selectedRate = null;

    if (!rates.length) {
      $("rates-section").hidden = true;
      setMsg("No shipping options available for this address.", true);
      return;
    }

    list.innerHTML = rates
      .map(
        (r, idx) => `
      <label class="rate-option">
        <input type="radio" name="rate" value="${r.id}" ${idx === 0 ? "checked" : ""} />
        <span class="rate-info">
          <span class="rate-name">${r.name} — <span class="dur">${r.duration || "Delivery"}</span></span>
          <span class="rate-cost">${r.amount === 0 ? "Free" : bmMoney(r.amount)}</span>
        </span>
      </label>`
      )
      .join("");

    $("rates-section").hidden = false;
    $("pay-btn").disabled = false;

    // Set initial selected rate.
    const firstRadio = list.querySelector("input[type=radio]");
    if (firstRadio) {
      const rId = firstRadio.value;
      selectedRate = rates.find((r) => r.id === rId);
      renderTotals();
    }

    // Handle change.
    list.addEventListener("change", (e) => {
      const rId = e.target.value;
      selectedRate = rates.find((r) => r.id === rId);
      renderTotals();
    });
  }

  // Continue to card payment.
  const payBtn = $("pay-btn");
  if (payBtn) {
    payBtn.addEventListener("click", async () => {
      if (!selectedRate || paying) return;

      payMsg("");
      const original = payBtn.textContent;
      payBtn.textContent = "Loading payment form…";
      payBtn.disabled = true;

      try {
        const stripeInstance = getStripe();
        const address = readAddress();

        // Create a PaymentIntent.
        const res = await fetch(CHECKOUT_URL, {
          method: "POST",
          headers: JSON_H,
          body: JSON.stringify({
            items: BMCart.payload(),
            rateId: selectedRate.id,
            address,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Checkout failed.");

        // Mount Stripe Payment Element.
        elements = stripeInstance.elements({
          clientSecret: data.clientSecret,
          appearance: appearance(),
        });

        paymentEl = elements.create("payment");
        paymentEl.on("ready", () => {
          $("payment-section").hidden = false;
          $("submit-payment").disabled = false;
          // Smooth scroll to payment section
          $("payment-section").scrollIntoView({ behavior: "smooth" });
        });

        paymentEl.mount("#payment-element");
        payBtn.hidden = true; // hide the transition button
      } catch (err) {
        payMsg(err.message, true);
        payBtn.textContent = original;
        payBtn.disabled = false;
      }
    });
  }

  // Final payment confirmation.
  const submitBtn = $("submit-payment");
  if (submitBtn) {
    submitBtn.addEventListener("click", async () => {
      if (paying || !elements) return;

      paying = true;
      submitBtn.disabled = true;
      const original = submitBtn.textContent;
      submitBtn.textContent = "Processing payment…";
      payMsg("");

      try {
        const stripeInstance = getStripe();
        const address = readAddress();

        const { error } = await stripeInstance.confirmPayment({
          elements,
          confirmParams: {
            return_url: location.origin + "/success.html",
            payment_method_data: {
              billing_details: {
                name: address.name,
                email: address.email,
                address: {
                  line1: address.line1,
                  line2: address.line2,
                  city: address.city,
                  state: address.state,
                  postal_code: address.zip,
                  country: address.country,
                },
              },
            },
          },
        });

        if (error) {
          throw error;
        }
      } catch (err) {
        console.error("Payment confirmation failed:", err);
        payMsg(err.message, true);
        submitBtn.disabled = false;
        submitBtn.textContent = original;
        paying = false;
      }
    });
  }

  // Pre-warm the backend Cloud Run endpoints so a cold start doesn't
  // freeze the UI on manual rate fetch or Apple Pay sheet initialization.
  function prewarm() {
    fetch(RATES_URL, { method: "GET", mode: "no-cors" }).catch(() => {});
    fetch(CHECKOUT_URL, { method: "GET", mode: "no-cors" }).catch(() => {});
  }

  // Run initializers on load.
  prewarm();
  initExpress();
})();
