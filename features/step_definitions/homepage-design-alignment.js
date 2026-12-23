const { Given, When, Then, AfterAll, BeforeAll } = require('@cucumber/cucumber');
const assert = require('assert');
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

let server;
let browser;
let context;
let page;

const PORT = 4161;

BeforeAll(async function () {
  // Start static file server for docs/
  server = http.createServer((req, res) => {
    let filePath = path.join(__dirname, '../../docs', req.url === '/' ? 'index.html' : req.url.split('?')[0]);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    
    const ext = path.extname(filePath);
    const mimeTypes = {
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'text/javascript',
      '.svg': 'image/svg+xml',
      '.json': 'application/json',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.webp': 'image/webp',
    };
    
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(404);
        res.end('Not Found');
      } else {
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
      }
    });
  });

  await new Promise((resolve) => server.listen(PORT, resolve));
  browser = await chromium.launch({ headless: true });
});

AfterAll(async function () {
  if (browser) await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

Given('I open the Burner Mason storefront homepage on a device with 390px viewport width', async function () {
  context = await browser.newContext({
    viewport: { width: 390, height: 844 }, // phone-sized screen
  });
  page = await context.newPage();
  await page.goto(`http://localhost:${PORT}/index.html`);
});

When('the homepage visual elements render', async function () {
  // Wait for key elements on the homepage to be visible
  await page.waitForSelector('[data-testid="navigation"]');
  await page.waitForSelector('[data-testid="hero-section"]');
});

Then('the header has a bold pink logo and a cyan cart button', async function () {
  // 1. Check brand/logo is bold pink
  const logoColor = await page.evaluate(() => {
    const logo = document.querySelector('[data-od-id="brand-logo"]') || document.querySelector('.brand');
    if (!logo) return '';
    const style = window.getComputedStyle(logo);
    return style.color;
  });
  // Pink color: #ff2a75 / rgb(255, 42, 117)
  assert.ok(logoColor.includes('rgb(255, 42, 117)') || logoColor.includes('#ff2a75'), `Brand logo should be bold pink, got: ${logoColor}`);

  // 2. Check cart button is cyan
  const cartBg = await page.evaluate(() => {
    const btn = document.querySelector('#open-cart') || document.querySelector('.cart-btn');
    if (!btn) return '';
    const style = window.getComputedStyle(btn);
    return style.backgroundColor;
  });
  // Cyan/vivid-turquoise color: #00f0ff / rgb(0, 240, 255)
  assert.ok(cartBg.includes('rgb(0, 240, 255)') || cartBg.includes('#00f0ff'), `Cart button should be cyan, got: ${cartBg}`);
});

Then('the hero banner displays a vivid pink-to-yellow gradient with the headline "Vibrant Handmade Care"', async function () {
  // 1. Check headline text is "Vibrant Handmade Care"
  const headlineText = await page.textContent('[data-od-id="hero-heading"]');
  assert.strictEqual(headlineText.trim(), 'Vibrant Handmade Care', `Headline must match approved design, got: ${headlineText}`);

  // 2. Check headline text color is #1a1a1a (dark charcoal)
  const headlineColor = await page.evaluate(() => {
    const h1 = document.querySelector('[data-od-id="hero-heading"]');
    if (!h1) return '';
    const style = window.getComputedStyle(h1);
    return style.color;
  });
  assert.ok(headlineColor.includes('rgb(26, 26, 26)') || headlineColor.includes('#1a1a1a'), `Headline text must be dark charcoal, got: ${headlineColor}`);

  // 3. Check background is a linear gradient containing var(--color-primary) and var(--color-accent) or their rgb representations
  const heroBg = await page.evaluate(() => {
    const hero = document.querySelector('[data-testid="hero-section"]');
    if (!hero) return '';
    const style = window.getComputedStyle(hero);
    return style.backgroundImage;
  });
  // Should have linear-gradient
  assert.ok(heroBg.includes('linear-gradient'), `Hero banner must display a linear-gradient background, got: ${heroBg}`);
  // Should contain primary and accent colors (pink `#ff2a75` -> yellow `#ffbe0b`)
  // represent as rgb(255, 42, 117) and rgb(255, 190, 11)
  assert.ok(
    (heroBg.includes('rgb(255, 42, 117)') || heroBg.includes('255, 42, 117') || heroBg.includes('var(--color-primary)')) &&
    (heroBg.includes('rgb(255, 190, 11)') || heroBg.includes('255, 190, 11') || heroBg.includes('var(--color-accent)')),
    `Hero banner gradient must include vivid pink (#ff2a75) and yellow (#ffbe0b), got: ${heroBg}`
  );
});

Then('the product cards display as white cards with soft shadow, centered text, and no pink outline.', async function () {
  // Wait for dynamic product cards to load
  await page.waitForSelector('[data-testid="product-card"]');
  
  const cardStyles = await page.evaluate(() => {
    const card = document.querySelector('[data-testid="product-card"]');
    if (!card) return null;
    const style = window.getComputedStyle(card);
    return {
      backgroundColor: style.backgroundColor,
      borderStyle: style.borderStyle,
      borderColor: style.borderColor,
      borderWidth: style.borderWidth,
      boxShadow: style.boxShadow,
      textAlign: style.textAlign
    };
  });
  
  assert.ok(cardStyles, 'Product card should be present');

  // White product cards background
  assert.ok(
    cardStyles.backgroundColor.includes('rgb(255, 255, 255)') || cardStyles.backgroundColor.includes('#ffffff'),
    `Product cards must have a white background, got: ${cardStyles.backgroundColor}`
  );

  // Soft shadow (box shadow exists and is not none)
  assert.ok(
    cardStyles.boxShadow && cardStyles.boxShadow !== 'none',
    `Product cards must display a soft shadow, got: ${cardStyles.boxShadow}`
  );

  // Centered text
  assert.strictEqual(
    cardStyles.textAlign,
    'center',
    `Product cards must have centered text, got: ${cardStyles.textAlign}`
  );

  // No pink outline/border (border should be transparent or not primary pink)
  // Our implementation uses border: 3px solid transparent;
  // transparent border style is usually 'none' or color is rgba(0, 0, 0, 0)
  const isBorderTransparent = cardStyles.borderColor.includes('rgba(0, 0, 0, 0)') || 
                              cardStyles.borderColor.includes('transparent') || 
                              cardStyles.borderStyle === 'none';
  assert.ok(
    isBorderTransparent,
    `Product cards must not have a pink outline/border, got: borderStyle=${cardStyles.borderStyle}, borderColor=${cardStyles.borderColor}`
  );
});
