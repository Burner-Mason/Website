const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

When('the page has loaded', function () {
  assert.ok(true);
});

Then('the body or main container contains the editorial class "bg-cream" or "editorial-theme"', function () {
  const indexPath = path.join(__dirname, '../../docs/index.html');
  assert.ok(fs.existsSync(indexPath), 'index.html must exist');
  const html = fs.readFileSync(indexPath, 'utf8');

  let containsClass = false;
  try {
    const { JSDOM } = require('jsdom');
    const dom = new JSDOM(html);
    const doc = dom.window.document;
    const body = doc.querySelector('body');
    const main = doc.querySelector('main');
    
    const bodyClasses = body ? Array.from(body.classList) : [];
    const mainClasses = main ? Array.from(main.classList) : [];
    
    containsClass = bodyClasses.includes('bg-cream') || 
                    bodyClasses.includes('editorial-theme') ||
                    mainClasses.includes('bg-cream') || 
                    mainClasses.includes('editorial-theme');
  } catch (e) {
    // fallback regex search
    const bodyMatch = html.match(/<body[^>]*class=["']([^"']*)["']/);
    const mainMatch = html.match(/<main[^>]*class=["']([^"']*)["']/);
    
    const bodyClasses = bodyMatch ? bodyMatch[1].split(/\s+/) : [];
    const mainClasses = mainMatch ? mainMatch[1].split(/\s+/) : [];
    
    containsClass = bodyClasses.includes('bg-cream') || 
                    bodyClasses.includes('editorial-theme') ||
                    mainClasses.includes('bg-cream') || 
                    mainClasses.includes('editorial-theme');
  }
  
  assert.ok(containsClass, 'The body or main container must contain the editorial class "bg-cream" or "editorial-theme"');
});
