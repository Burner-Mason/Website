// Burner Mason — product details page controller.
// Parses ?sku from query string and populates details template.

(function () {
  const params = new URLSearchParams(location.search);
  const sku = params.get("sku") || "";

  const p = (window.BM_CATALOG || []).find((item) => item.sku === sku);

  if (!p) {
    document.getElementById("product-detail").hidden = true;
    document.getElementById("product-notfound").hidden = false;
    return;
  }

  // Breadcrumb / metadata
  document.title = `${p.name} — Burner Mason`;
  const group = document.getElementById("p-group");
  group.textContent = p.group;

  // Visuals: product image or fallback initials
  const visual = document.querySelector(".product-visual");
  if (p.image) {
    visual.appendChild(window.bmProductImage(p, "detail", true));
    document.getElementById("p-mark").remove();
  } else {
    const initials = p.name.replace(/^Hand .*—\s*/, "").trim()[0] || p.name[0];
    document.getElementById("p-mark").textContent = initials;
  }

  // Copywriting & Pricing
  document.getElementById("p-name").textContent = p.name;
  document.getElementById("p-price").textContent = bmMoney(p.price);
  document.getElementById("p-desc").textContent = p.desc;
  document.getElementById("p-detail").textContent = p.detail;

  // Checkout actions
  const buyBtn = document.getElementById("p-buy");
  buyBtn.setAttribute("data-buy", p.sku);
  buyBtn.addEventListener("click", () => {
    // Add 1 to cart, open cart, go straight to checkout.
    window.bmCartAdd(p.sku);
    location.href = "checkout.html";
  });

  const addBtn = document.getElementById("p-add");
  addBtn.setAttribute("data-add", p.sku);
  addBtn.addEventListener("click", () => {
    window.bmCartAdd(p.sku);
    window.bmCartOpen();
  });
})();
