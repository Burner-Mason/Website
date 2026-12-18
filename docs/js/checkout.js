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
          const product = window.BM_CATALOG.find((p) => p.sku === l.sku);
          let extra = "";
          if (product && product.constituents && product.constituents.length) {
            const names = product.constituents.map(sku => {
              const subProd = window.BM_CATALOG.find((p) => p.sku === sku);
              return subProd ? subProd.name : sku;
            });
            extra = `<div class="item-desc" style="margin: 4px 0 0 0; font-size: 13px; color: var(--rose-gold);">Includes: ${names.join(", ")}</div>`;
          }
          return `<div class="line">
            <span class="name">
              ${l.name}${l.qty > 1 ? ` ×${l.qty}` : ""}
              ${extra}
            </span>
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

  function initExpress() {
    exElements = getStripe().elements({ mode: "payment", amount: BMCart.subtotal(), currency: "usd", appearance: appearance() });
    exEl = exElements.create("expressCheckout", {
      paymentMethods: { applePay: "always", googlePay: "always" },
      shippingAddressRequired: true,
      emailRequired: true,
      phoneNumberRequired: true,
      allowedShippingCountries: ["US"],
      shippingRates: [{ id: "pending", displayName: "Calculated next", amount: 0 }],
      lineItems: lineItems(),
    });
    exEl.on("ready", (ev) => {
      const has = ev && ev.availablePaymentMethods && Object.keys(ev.availablePaymentMethods).length > 0;
      $("express-top").hidden = !has;
    });
    exEl.on("loaderror", (ev) => exDebug("wallet load error: " + ((ev && ev.error && ev.error.message) || "unknown")));
    exEl.on("shippingaddresschange", onExShippingAddress);
    exEl.on("shippingratechange", onExShippingRate);
    exEl.on("cancel", () => exElements.update({ amount: BMCart.subtotal() }));
    exEl.on("confirm", onExConfirm);
    exEl.mount("#express-top-element");
  }

  // The Apple Pay / Google Pay sheet is a NATIVE modal — we can't read a phone's
  // console — so surface each step's timing on the page. Also: Apple aborts a
  // shipping update that isn't answered within ~30s, so we cap our own wait well
  // under that and fail fast (with a visible reason) instead of freezing the sheet.
  const now = () => (window.performance && performance.now ? performance.now() : Date.now());
  function exDebug(msg) {
    try {
      const el = $("express-debug");
      if (el) el.textContent = msg;
      if (window.console) console.log("[wallet] " + msg);
    } catch (e) {}
  }
  function withTimeout(promise, ms, label) {
    let t;
    const guard = new Promise((_, reject) => {
      t = setTimeout(() => reject(new Error((label || "request") + " timed out after " + ms + "ms")), ms);
    });
    return Promise.race([promise, guard]).finally(() => clearTimeout(t));
  }

  async function onExShippingAddress(event) {
    const t0 = now();
    exDebug("getting shipping rates…");
    try {
      const a = event.address || {};
      // Wallet redacts to city/state/postal — enough to rate. Placeholder name/line1
      // (rates are computed from the ZIP; the real address is captured at confirm).
      const rates = await withTimeout(fetchRates({
        name: "Customer", line1: "—",
        city: a.city, state: a.state,
        zip: a.postal_code || a.postalCode || a.zip || "",
        country: a.country || "US",
      }), 12000, "shipping rates");
      const ms = Math.round(now() - t0);
      if (!rates.length) { exDebug("no rates for that address (" + ms + "ms)"); return event.reject(); }
      exRates = rates;
      exRateId = rates[0].id;
      exElements.update({ amount: BMCart.subtotal() + rates[0].amount });
      event.resolve({ shippingRates: rates.map((r) => ({ id: r.id, displayName: r.label, amount: r.amount })) });
      exDebug("shipping rates ready in " + ms + "ms");
    } catch (e) {
      const ms = Math.round(now() - t0);
      exDebug("rate lookup failed after " + ms + "ms: " + ((e && e.message) || e));
      event.reject();
    }
  }

  // ---- init ----
  if (renderSummary()) {
    warmBackends();
    try { initExpress(); } catch (e) { /* wallets unavailable — manual flow still works */ }
  }
})();