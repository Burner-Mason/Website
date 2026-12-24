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

Then('the hero banner with data-testid {string} has rounded bottom corners and a pop gradient background', async function (testId) {
  const hero = page.locator(`[data-testid="${testId}"]`);
  await hero.waitFor({ state: 'visible' });
  assert.ok(await hero.isVisible(), 'About hero must be visible');
  
  const borderBottomRadius = await hero.evaluate((el) => {
    const style = window.getComputedStyle(el);
    return {
      left: style.borderBottomLeftRadius,
      right: style.borderBottomRightRadius
    };
  });
  assert.ok(borderBottomRadius.left.includes('40px'), `border-bottom-left-radius must be 40px, got: ${borderBottomRadius.left}`);
  assert.ok(borderBottomRadius.right.includes('40px'), `border-bottom-right-radius must be 40px, got: ${borderBottomRadius.right}`);

  const bg = await hero.evaluate((el) => {
    const style = window.getComputedStyle(el);
    return style.background || style.backgroundImage;
  });
  assert.ok(bg.includes('linear-gradient'), 'About hero must have linear-gradient background');
  assert.ok(
    bg.includes('rgb(255, 42, 117)') && 
    bg.includes('rgb(255, 112, 0)') && 
    bg.includes('rgb(255, 190, 11)'),
    `Background gradient colors must be pink, orange and yellow: ${bg}`
  );
});

Then('the origin story container with data-testid {string} is a clear white card with pink headings', async function (testId) {
  const narrative = page.locator(`[data-testid="${testId}"]`);
  await narrative.waitFor({ state: 'visible' });
  assert.ok(await narrative.isVisible(), 'About narrative must be visible');
  
  const styles = await narrative.evaluate((el) => {
    const style = window.getComputedStyle(el);
    return {
      background: style.backgroundColor,
      borderRadius: style.borderRadius,
      boxShadow: style.boxShadow
    };
  });
  
  assert.ok(
    styles.background === 'rgb(255, 255, 255)' || styles.background.includes('255, 255, 255'),
    `Background must be clear white, got: ${styles.background}`
  );
  assert.ok(styles.borderRadius.includes('20px'), `Border radius must be 20px, got: ${styles.borderRadius}`);
  assert.ok(
    styles.boxShadow.includes('rgba(255, 42, 117') || styles.boxShadow.includes('rgb(255, 42, 117'),
    `Box shadow must be pop shadow, got: ${styles.boxShadow}`
  );
  
  const h2s = narrative.locator('h2');
  const count = await h2s.count();
  assert.ok(count > 0, 'Narrative must have section headings');
  for (let i = 0; i < count; i++) {
    const h2Color = await h2s.nth(i).evaluate((el) => window.getComputedStyle(el).color);
    assert.ok(h2Color.includes('rgb(255, 42, 117)'), `Heading color must be pink (#ff2a75), got: ${h2Color}`);
  }

  const lead = narrative.locator('.story-lead');
  const leadColor = await lead.evaluate((el) => window.getComputedStyle(el).color);
  assert.ok(leadColor.includes('rgb(255, 42, 117)'), `Lead paragraph color must be pink (#ff2a75), got: ${leadColor}`);

  const pullquote = narrative.locator('.pullquote');
  const pullquoteColor = await pullquote.evaluate((el) => window.getComputedStyle(el).color);
  assert.ok(pullquoteColor.includes('rgb(255, 42, 117)'), `Pullquote text color must be pink (#ff2a75), got: ${pullquoteColor}`);
});

Then('the page is fully responsive without horizontal overflow on a {int}px wide mobile screen', async function (width) {
  const dims = await page.evaluate(() => {
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      innerWidth: window.innerWidth
    };
  });
  console.log(`scrollWidth: ${dims.scrollWidth}, clientWidth: ${dims.clientWidth}`);
  
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  assert.strictEqual(overflow, false, `Page should not have horizontal overflow on ${width}px screen (scrollWidth ${dims.scrollWidth} > innerWidth ${dims.innerWidth})`);
});

After(async function () {
  if (browser) {
    await browser.close();
    browser = null;
    page = null;
  }
});
