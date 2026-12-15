// Burner Mason — order history & account page logic.

(function () {
  const container = document.getElementById(\"orders-container\");
  const emptyState = document.getElementById(\"orders-empty\");
  const listEl = document.getElementById(\"orders-list\");
  const clearBtn = document.getElementById(\"clear-orders\");

  function renderOrders() {
    const orders = BMOrders.read();
    if (!orders.length) {
      if (emptyState) emptyState.hidden = false;
      if (listEl) listEl.innerHTML = \"\";
      if (clearBtn) clearBtn.hidden = true;
      return;
    }
    if (emptyState) emptyState.hidden = true;
    if (clearBtn) clearBtn.hidden = false;

    if (listEl) {
      listEl.innerHTML = orders
        .map((o) => {
          const dateStr = new Date(o.date).toLocaleDateString(\"en-US\", {
            year: \"numeric\",
            month: \"long\",
            day: \"numeric\",
          });
          const itemsHtml = (o.items || [])
            .map(
              (item) => `
              <div class=\"order-item-row\">
                <span>${item.name}${item.qty > 1 ? ` ×${item.qty}` : \"\"}</span>
                <span>${window.bmMoney ? window.bmMoney(item.lineTotal) : \"$\" + (item.lineTotal/100).toFixed(2)}</span>
              </div>
            `
            )
            .join(\"\");

          return `
            <div class=\"order-card\">
              <div class=\"order-header\">
                <div>
                  <span class=\"order-id\">Order #${o.id}</span>
                  <span class=\"order-date\">${dateStr}</span>
                </div>
                <span class=\"order-status badge\">${o.status}</span>
              </div>
              <div class=\"order-items\">
                ${itemsHtml}
              </div>
              <div class=\"order-footer\">
                <div class=\"order-address\">
                  <strong>Shipping to:</strong> ${o.address.name || \"Customer\"}, ${o.address.line1 || \"\"}${o.address.line2 ? \", \" + o.address.line2 : \"\"}, ${o.address.city || \"\"}, ${o.address.state || \"\"} ${o.address.zip || \"\"}
                </div>
                <div class=\"order-total\">
                  <span>Total</span>
                  <span class=\"amt\">${window.bmMoney ? window.bmMoney(o.total) : \"$\" + (o.total/100).toFixed(2)}</span>
                </div>
              </div>
            </div>
          `;
        })
        .join(\"\");
    }
  }

  if (clearBtn) {
    clearBtn.addEventListener(\"click\", () => {
      if (confirm(\"Are you sure you want to clear your local order history?\")) {
        BMOrders.clear();
        renderOrders();
      }
    });
  }

  document.addEventListener(\"bm:orders-changed\", renderOrders);
  renderOrders();
})();
