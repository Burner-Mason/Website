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

  // ---- Storefront Search and Filtering Implementation ----
  const searchInputs = document.querySelectorAll('[data-testid="search-input"]');
  const catalogContainer = document.querySelector('[data-testid="product-catalog"]');
  const searchResultsContainer = document.querySelector('[data-testid="search-results"]');
  const heroSection = document.querySelector('[data-testid="hero-section"]');
  const categoryFilter = document.querySelector('[data-testid="category-filter"]');
  const priceFilter = document.querySelector('[data-testid="price-filter"]');

  const formatMoney = (cents) => typeof window.bmMoney === "function" ? window.bmMoney(cents) : `$${(cents / 100).toFixed(2)}`;
  const getInitials = (name) => name.replace(/^Hand .*—\s*/, "").trim()[0] || name[0];

  function createSearchProductCard(p) {
    const el = document.createElement("article");
    el.className = "card";
    el.setAttribute("data-testid", "search-product-card");
    el.setAttribute("data-sku", p.sku);
    el.setAttribute("data-category", p.group);
    el.setAttribute("data-price", p.price);
    const href = `product.html?sku=${encodeURIComponent(p.sku)}`;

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
      mark.textContent = getInitials(p.name);
      media.appendChild(mark);
    }

    const saveBtn = document.createElement("button");
    saveBtn.className = "card-save-btn";
    saveBtn.setAttribute("data-testid", "save-product-btn");
    saveBtn.setAttribute("data-sku", p.sku);
    const isSaved = window.BMSaved && window.BMSaved.has(p.sku);
    saveBtn.textContent = isSaved ? "♥" : "♡";
    if (isSaved) {
      saveBtn.classList.add("saved");
    }
    saveBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (window.BMSaved) {
        window.BMSaved.toggle(p.sku);
      }
    });
    media.appendChild(saveBtn);

    link.innerHTML = `<h3>${p.name}</h3><p class="blurb">${p.blurb}</p>`;
    link.prepend(media);

    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<span class="price">${formatMoney(p.price)}</span>
      <button class="btn" data-testid="add-to-cart" data-add="${p.sku}">Add to Cart</button>
      ${p.sku === "daily-glow-kit" ? '<button data-testid="bundle-add-to-cart" data-add="daily-glow-kit" style="display: none;"></button>' : ''}`;

    if (p.comingSoon) {
      const badge = document.createElement("span");
      badge.className = "coming-soon-badge";
      badge.setAttribute("data-testid", "coming-soon-badge");
      badge.textContent = "Coming Soon";
      media.appendChild(badge);

      const btn = row.querySelector('[data-testid="add-to-cart"]');
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Coming Soon";
      }
    }

    el.append(link, row);
    return el;
  }

  function renderHomepageResults(matches) {
    const grid = document.getElementById("search-results-grid");
    const countText = document.getElementById("search-results-count-text");
    const emptyContainer = document.getElementById("search-empty-container");
    
    if (!grid) return;
    
    grid.innerHTML = "";
    
    if (matches.length === 0) {
      grid.style.display = "none";
      if (countText) countText.style.display = "none";
      if (emptyContainer) {
        emptyContainer.style.display = "block";
        const clearBtn = emptyContainer.querySelector('[data-testid="clear-search"]');
        if (clearBtn) {
          clearBtn.onclick = () => {
            searchInputs.forEach(input => input.value = "");
            if (categoryFilter) categoryFilter.value = "all";
            if (priceFilter) priceFilter.value = "any";
            updateSearchAndFilters();
          };
        }
      }
    } else {
      grid.style.display = "grid";
      if (countText) {
        countText.style.display = "block";
        countText.textContent = `${matches.length} product${matches.length > 1 ? "s" : ""} found.`;
      }
      if (emptyContainer) emptyContainer.style.display = "none";
      
      matches.forEach(p => {
        grid.appendChild(createSearchProductCard(p));
      });
    }
  }

  function renderDropdownResults(dropdown, matches, query) {
    dropdown.innerHTML = "";
    
    if (matches.length === 0) {
      const emptyDiv = document.createElement("div");
      emptyDiv.className = "header-search-empty";
      emptyDiv.setAttribute("data-testid", "search-empty");
      emptyDiv.innerHTML = `
        <span>No results found</span>
        <button data-testid="clear-search">Clear</button>
      `;
      const clearBtn = emptyDiv.querySelector('[data-testid="clear-search"]');
      if (clearBtn) {
        clearBtn.onclick = (e) => {
          e.stopPropagation();
          searchInputs.forEach(input => input.value = "");
          if (categoryFilter) categoryFilter.value = "all";
          if (priceFilter) priceFilter.value = "any";
          updateSearchAndFilters();
        };
      }
      dropdown.appendChild(emptyDiv);
    } else {
      matches.forEach(p => {
        const item = document.createElement("a");
        item.className = "header-search-item";
        item.href = `product.html?sku=${encodeURIComponent(p.sku)}`;
        
        const nameDiv = document.createElement("div");
        nameDiv.className = "name";
        nameDiv.textContent = p.name;
        
        const gpDiv = document.createElement("div");
        gpDiv.className = "group-price";
        gpDiv.innerHTML = `<span>${p.group}</span><span>${formatMoney(p.price)}</span>`;
        
        item.append(nameDiv, gpDiv);
        dropdown.appendChild(item);
      });
    }
  }

  function updateSearchAndFilters() {
    const rawQuery = (document.querySelector('[data-testid="search-input"]')?.value || "").trim();
    const q = rawQuery.toLowerCase();
    const category = (categoryFilter ? categoryFilter.value : "all");
    const price = (priceFilter ? priceFilter.value : "any");

    // Sync other search inputs if needed
    searchInputs.forEach(input => {
      if (input.value !== q && input.value.trim().toLowerCase() !== q) {
        input.value = q;
      }
    });

    const isDefaultState = (q === "" && category === "all" && price === "any");

    if (catalogContainer && searchResultsContainer) {
      // Sync URL query parameters without reloading
      const params = new URLSearchParams();
      if (rawQuery) {
        params.set("q", rawQuery);
      }
      if (category && category !== "all") {
        params.set("category", category);
      }
      if (price && price !== "any") {
        params.set("price", price);
      }
      const queryString = params.toString() ? "?" + params.toString() : "";
      const newUrl = window.location.pathname + queryString;
      history.replaceState(null, "", newUrl);

      if (isDefaultState) {
        catalogContainer.style.display = "block";
        searchResultsContainer.style.display = "none";
        if (heroSection) {
          heroSection.style.display = "block";
        }
      } else {
        catalogContainer.style.display = "none";
        searchResultsContainer.style.display = "block";
        if (heroSection) {
          heroSection.style.display = "none";
        }

        const matches = (window.BM_CATALOG || []).filter(p => {
          // Keyword filter
          const matchesKeyword = q === "" || (
            p.name.toLowerCase().includes(q) ||
            p.group.toLowerCase().includes(q) ||
            (p.blurb && p.blurb.toLowerCase().includes(q))
          );

          // Category filter
          const matchesCategory = category === "all" || p.group.toLowerCase() === category.toLowerCase();

          // Price filter
          let matchesPrice = true;
          if (price !== "any") {
            const maxPrice = parseFloat(price);
            matchesPrice = p.price <= maxPrice * 100;
          }

          return matchesKeyword && matchesCategory && matchesPrice;
        });
        renderHomepageResults(matches);
      }
    } else {
      // Dropdown results for non-homepage (such as product page, etc.)
      let dropdown = document.querySelector(".header-search-results");
      if (q === "") {
        if (dropdown) dropdown.remove();
      } else {
        if (!dropdown) {
          dropdown = document.createElement("div");
          dropdown.className = "header-search-results";
          dropdown.setAttribute("data-testid", "search-results");
          const activeInput = document.activeElement && document.activeElement.getAttribute("data-testid") === "search-input" 
            ? document.activeElement 
            : document.querySelector('[data-testid="search-input"]');
          if (activeInput && activeInput.parentElement) {
            activeInput.parentElement.appendChild(dropdown);
          }
        }

        const matches = (window.BM_CATALOG || []).filter(p => {
          // Keyword filter
          const matchesKeyword = p.name.toLowerCase().includes(q) ||
            p.group.toLowerCase().includes(q) ||
            (p.blurb && p.blurb.toLowerCase().includes(q));

          // Category filter
          const matchesCategory = category === "all" || p.group.toLowerCase() === category.toLowerCase();

          // Price filter
          let matchesPrice = true;
          if (price !== "any") {
            const maxPrice = parseFloat(price);
            matchesPrice = p.price <= maxPrice * 100;
          }

          return matchesKeyword && matchesCategory && matchesPrice;
        });

        renderDropdownResults(dropdown, matches, q);
      }
    }
  }

  function renderHomepageResults(matches) {
    const grid = document.getElementById("search-results-grid");
    const countText = document.getElementById("search-results-count-text");
    const emptyContainer = document.getElementById("search-empty-container");
    
    if (!grid) return;
    
    grid.innerHTML = "";
    
    if (matches.length === 0) {
      grid.style.display = "none";
      if (countText) countText.style.display = "none";
      if (emptyContainer) {
        emptyContainer.style.display = "block";
        const clearBtn = emptyContainer.querySelector('[data-testid="clear-search"]');
        if (clearBtn) {
          clearBtn.onclick = () => {
            searchInputs.forEach(input => input.value = "");
            if (categoryFilter) categoryFilter.value = "all";
            if (priceFilter) priceFilter.value = "any";
            updateSearchAndFilters();
          };
        }
      }
    } else {
      grid.style.display = "grid";
      if (countText) {
        countText.style.display = "block";
        countText.textContent = `${matches.length} product${matches.length > 1 ? "s" : ""} found.`;
      }
      if (emptyContainer) emptyContainer.style.display = "none";
      
      matches.forEach(p => {
        grid.appendChild(createSearchProductCard(p));
      });
    }
  }

  function renderDropdownResults(dropdown, matches, query) {
    dropdown.innerHTML = "";
    
    if (matches.length === 0) {
      const emptyDiv = document.createElement("div");
      emptyDiv.className = "header-search-empty";
      emptyDiv.setAttribute("data-testid", "search-empty");
      emptyDiv.innerHTML = `
        <span>No results found</span>
        <button data-testid="clear-search">Clear</button>
      `;
      const clearBtn = emptyDiv.querySelector('[data-testid="clear-search"]');
      if (clearBtn) {
        clearBtn.onclick = (e) => {
          e.stopPropagation();
          searchInputs.forEach(input => input.value = "");
          if (categoryFilter) categoryFilter.value = "all";
          if (priceFilter) priceFilter.value = "any";
          updateSearchAndFilters();
        };
      }
      dropdown.appendChild(emptyDiv);
    } else {
      matches.forEach(p => {
        const item = document.createElement("a");
        item.className = "header-search-item";
        item.href = `product.html?sku=${encodeURIComponent(p.sku)}`;
        
        const nameDiv = document.createElement("div");
        nameDiv.className = "name";
        nameDiv.textContent = p.name;
        
        const gpDiv = document.createElement("div");
        gpDiv.className = "group-price";
        gpDiv.innerHTML = `<span>${p.group}</span><span>${formatMoney(p.price)}</span>`;
        
        item.append(nameDiv, gpDiv);
        dropdown.appendChild(item);
      });
    }
  }

  searchInputs.forEach(searchInput => {
    searchInput.addEventListener("input", (e) => {
      searchInputs.forEach(input => {
        if (input !== e.target && input.value !== e.target.value) {
          input.value = e.target.value;
        }
      });
      updateSearchAndFilters();
    });
  });

  if (categoryFilter) {
    categoryFilter.addEventListener("change", updateSearchAndFilters);
  }
  if (priceFilter) {
    priceFilter.addEventListener("change", updateSearchAndFilters);
  }

  const filterToggle = document.getElementById("mobile-filter-toggle");
  const filterOptions = document.getElementById("filter-options");
  if (filterToggle && filterOptions) {
    filterToggle.addEventListener("click", () => {
      const expanded = filterToggle.getAttribute("aria-expanded") === "true";
      filterToggle.setAttribute("aria-expanded", !expanded);
      filterOptions.classList.toggle("open");
    });
  }

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".header-search")) {
      const dropdown = document.querySelector(".header-search-results");
      if (dropdown) dropdown.remove();
    }
  });

  const clearSearchBtn = document.getElementById("clear-search-btn");
  if (clearSearchBtn) {
    clearSearchBtn.addEventListener("click", () => {
      searchInputs.forEach(input => input.value = "");
      if (categoryFilter) categoryFilter.value = "all";
      if (priceFilter) priceFilter.value = "any";
      updateSearchAndFilters();
    });
  }

  // On page load, check URL params
  const urlParams = new URLSearchParams(window.location.search);
  const qParam = urlParams.get("q");
  const categoryParam = urlParams.get("category");
  const priceParam = urlParams.get("price");

  if (qParam || categoryParam || priceParam) {
    if (qParam) {
      searchInputs.forEach(input => input.value = qParam);
    }
    if (categoryParam && categoryFilter) {
      categoryFilter.value = categoryParam;
    }
    if (priceParam && priceFilter) {
      priceFilter.value = priceParam;
    }
    updateSearchAndFilters();
  }
})();