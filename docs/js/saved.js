// Burner Mason — saved products state, persisted in localStorage.
// Shape: [sku1, sku2, ...]. Kept tiny on purpose.

const BM_SAVED_KEY = "bm_saved_v1";

const BMSaved = {
  read() {
    try {
      const data = JSON.parse(localStorage.getItem(BM_SAVED_KEY));
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  write(list) {
    localStorage.setItem(BM_SAVED_KEY, JSON.stringify(list));
    document.dispatchEvent(new CustomEvent("bm:saved-changed"));
  },

  toggle(sku) {
    const list = this.read();
    const idx = list.indexOf(sku);
    if (idx > -1) {
      list.splice(idx, 1);
    } else {
      list.push(sku);
    }
    this.write(list);
  },

  has(sku) {
    return this.read().includes(sku);
  },

  count() {
    return this.read().length;
  },

  items() {
    const list = this.read();
    const bySku = Object.fromEntries((window.BM_CATALOG || []).map((p) => [p.sku, p]));
    return list
      .filter((sku) => bySku[sku])
      .map((sku) => bySku[sku]);
  },
};

window.BMSaved = BMSaved;
