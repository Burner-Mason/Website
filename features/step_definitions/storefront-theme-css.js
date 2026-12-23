const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

Given('the theme styling is loaded', function () {
  const cssPath = path.join(__dirname, '../../docs/assets/styles.css');
  assert.ok(fs.existsSync(cssPath), 'styles.css must exist');
  this.cssContent = fs.readFileSync(cssPath, 'utf8');
});

When('inspecting visual styles', function () {
  assert.ok(this.cssContent, 'CSS content should be loaded');
});

Then('color variables and font stacks are declared', function () {
  const css = this.cssContent;
  assert.ok(css.includes('--cream'), 'CSS must include cream background variable');
  assert.ok(css.includes('--terracotta'), 'CSS must include terracotta variable');
  assert.ok(css.includes('--rose-beige'), 'CSS must include rose-beige variable');
  assert.ok(css.includes('--pastel-blush'), 'CSS must include pastel-blush variable');
  assert.ok(css.includes('--ink'), 'CSS must include ink variable');
  assert.ok(css.includes('--ink-soft'), 'CSS must include ink-soft variable');
  assert.ok(css.includes('--font-display'), 'CSS must include font-display variable');
  assert.ok(css.includes('--font-body'), 'CSS must include font-body variable');

  // Check display font-family contains EB Garamond
  assert.ok(
    css.toLowerCase().includes('eb garamond') || css.toLowerCase().includes('georgia'),
    'Display font stack must include EB Garamond or Georgia'
  );

  // Check for some values
  const lowerCss = css.toLowerCase();
  assert.ok(lowerCss.includes('#fcfaf6'), 'CSS must include light cream value');
  assert.ok(lowerCss.includes('#1c1a17'), 'CSS must include dark cream value');
  assert.ok(lowerCss.includes('#e6d5c3'), 'CSS must include light rose-beige value');
  assert.ok(lowerCss.includes('#3d3732'), 'CSS must include dark rose-beige value');
  assert.ok(lowerCss.includes('#c86d51') || lowerCss.includes('#d4838a'), 'CSS must include terracotta value');
});
