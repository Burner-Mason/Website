// Burner Mason — client-side order history storage & management.
// Stores completed orders in localStorage so customers can view their recent order
// details, items purchased, and shipment status on the order history / account page.

const BM_ORDERS_KEY = "bm_orders_v1";

const BMOrders = {
  read() {
    try {
      return JSON.parse(localStorage.getItem(BM_ORDERS_KEY)) || [];
    } catch {
      return [];
    }
  },

  write(orders) {
    localStorage.setItem(BM_ORDERS_KEY, JSON.stringify(orders));
    document.dispatchEvent(new CustomEvent("bm:orders-changed"));
  },

  // Add a newly completed order.
  // Order shape: { id, date, items: [{name, qty, lineTotal, price, sku}], total, shippingAmount, status, address }
  add(order) {
    const orders = this.read();
    const newOrder = {
      id: order.id || "BM-" + Math.floor(100000 + Math.random() * 900000),
      date: order.date || new Date().toISOString(),
      items: order.items || [],
      total: order.total || 0,
      shippingAmount: order.shippingAmount || 0,
      status: order.status || "Processing (Hand-pouring)",
      address: order.address || {},
    };
    orders.unshift(newOrder); // Most recent first
    this.write(orders);
    return newOrder;
  },

  clear() {
    localStorage.removeItem(BM_ORDERS_KEY);
    document.dispatchEvent(new CustomEvent("bm:orders-changed"));
  },
};

window.BMOrders = BMOrders;
