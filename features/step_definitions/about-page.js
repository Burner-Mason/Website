const { Given, When, Then, After } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

let browser;
let page;

Given('I navigate to the About page', async function () {
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
  });
  page = await context.newPage();

  const filePath = path.resolve(__dirname, '../../docs/about.html');
  await page.goto(`file://${filePath}`);
});

When('the About page narrative loads', async function () {
  const narrative = page.locator('[data-testid="about-narrative"]');
  await narrative.waitFor({ state: 'visible' });
  assert.ok(await narrative.isVisible(), 'About narrative container must be visible');
});

Then('the about hero section displays welcoming branding imagery', async function () {
  const hero = page.locator('[data-testid="about-hero"]');
  assert.ok(await hero.isVisible(), 'About hero must be visible');

  // 1. Verify CSS definition contains gradient of --color-primary and --color-accent
  const cssPath = path.resolve(__dirname, '../../docs/assets/styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  assert.ok(
    css.includes('linear-gradient') && 
    (css.includes('--color-primary') || css.includes('var(--color-primary)')) && 
    (css.includes('--color-accent') || css.includes('var(--color-accent)')),
    'CSS must define a linear-gradient with primary and accent colors'
  );

  // 2. Verify computed style in page
  const hasGradientOrColors = await hero.evaluate((el) => {
    const style = window.getComputedStyle(el);
    const bg = style.background || style.backgroundImage;
    return bg.includes('linear-gradient') || 
           bg.includes('rgb(255, 42, 117)') || 
           bg.includes('rgb(255, 190, 11)');
  });
  assert.ok(hasGradientOrColors, 'About hero must have background gradient/colors applied');
});

Then('the about narrative container displays the brand origin story with vibrant, friendly copywriting.', async function () {
  const narrative = page.locator('[data-testid="about-narrative"]');
  assert.ok(await narrative.isVisible(), 'About narrative container must be visible');

  const text = await narrative.innerText();
  const lowerText = text.toLowerCase();
  
  assert.ok(
    lowerText.includes('friend') && 
    lowerText.includes('college') && 
    lowerText.includes('bedroom') && 
    lowerText.includes('washington') &&
    (lowerText.includes('lip') || lowerText.includes('hand') || lowerText.includes('care')),
    'About narrative must contain the friendly, authentic brand origin story with college friends from Washington making clean care in a bedroom'
  );
});

After(async function () {
  if (browser) {
    await browser.close();
    browser = null;
    page = null;
  }
});
