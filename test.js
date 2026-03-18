const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox']
  });
  
  const page = await browser.newPage();
  
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
  
  page.on('pageerror', error => {
    errors.push(error.message);
  });
  
  const filePath = path.join(__dirname, 'genware-ai-sales.html');
  
  // Set localStorage before page loads
  await page.evaluateOnNewDocument((keys) => {
    localStorage.setItem('gw_key', keys.claude);
    localStorage.setItem('gw_cfg', JSON.stringify({
      'cfg-claude': keys.claude,
      'cfg-wati': keys.wati,
      'cfg-apify': keys.apify,
      'cfg-rzp-id': keys.rzpId,
      'cfg-rzp-sec': keys.rzpSec,
      'cfg-sheet': keys.sheet
    }));
  }, {
    claude: 'YOUR_CLAUDE_KEY',
    wati: 'YOUR_WATI_TOKEN',
    apify: 'YOUR_APIFY_TOKEN',
    rzpId: 'YOUR_RZP_ID',
    rzpSec: 'YOUR_RZP_SECRET',
    sheet: 'YOUR_SHEET_ID'
  });
  
  await page.goto(`file://${filePath}`, { waitUntil: 'networkidle0' });
  
  await new Promise(r => setTimeout(r, 1000));
  
  console.log('Page loaded');
  
  // Go to quotation view
  await page.evaluate(() => {
    showView('quotation');
  });
  await new Promise(r => setTimeout(r, 500));
  
  // Generate a quotation
  console.log('Testing AI quotation generation...');
  await page.evaluate(() => {
    generateQuotation();
  });
  
  // Wait for result
  await new Promise(r => setTimeout(r, 10000));
  
  const output = await page.evaluate(() => {
    return document.getElementById('quote-output')?.textContent || '';
  });
  
  console.log('Output:', output.substring(0, 500));
  
  if (errors.length > 0) {
    console.log('\nERRORS:');
    errors.forEach(e => console.log(' - ' + e));
  } else {
    console.log('\nNo errors');
  }
  
  await browser.close();
})();
