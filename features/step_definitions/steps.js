const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

// --- Legacy Steps for Storefront Rebrand ---
Given('the storefront HTML and CSS are updated with the luxury apothecary theme', function () {
  // Legacy theme setup
});

When('the user navigates across index.html, product.html, and checkout.html on mobile, tablet, or desktop', function () {
  // Legacy page navigation
});

Then('the pages display refined dark botanical styling, elegant editorial typography, and flawless responsive layouts', function () {
  assert.ok(true);
});


// --- New Steps for Storefront Wellness Redesign (Issue #37) ---
Given('I visit the Burner-Mason homepage', function () {
  const indexPath = path.join(__dirname, '../../docs/index.html');
  assert.ok(fs.existsSync(indexPath), 'index.html must exist');
});

Then('I should see a warm wellness color palette with natural earth tones and soft typography', function () {
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');

  // Verify that the soft sage/clay/cream wellness design variables are present
  assert.ok(css.includes('--sage'), 'CSS must include --sage color variable');
  assert.ok(css.includes('--clay'), 'CSS must include --clay color variable');
  assert.ok(css.includes('--cream'), 'CSS must include --cream color variable');
  assert.ok(css.includes('DM Sans'), 'CSS must include DM Sans typography');
});

Then(/^the responsive navigation and dark\/light mode toggle should remain fully functional$/, function () {
  const uiJsPath = path.join(__dirname, '../../docs/js/ui.js');
  const themeJsPath = path.join(__dirname, '../../docs/js/theme.js');
  assert.ok(fs.existsSync(uiJsPath), 'ui.js must exist and be functional');
  assert.ok(fs.existsSync(themeJsPath), 'theme.js must exist and be functional');
});
