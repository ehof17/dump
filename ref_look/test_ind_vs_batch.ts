import * as puppeteer from "puppeteer";
import type { BrowserContext, Page } from "puppeteer";

function time(label: string) {
  const start = process.hrtime.bigint();
  return () => {
    const end = process.hrtime.bigint();
    console.log(`${label}: ${Number(end - start) / 1e6} ms`);
  };
}

async function testSamePage(page: Page) {
  const stop = time("Same page total");

  await getSearchedContent("Tom Brady", page);
  await getSearchedContent("Drew Brees", page);

  stop();
}

async function testNewPages(ctx: BrowserContext) {
  const stop = time("New page each time total");
  const page1 = await ctx.newPage();
  console.log("Page 1 created");
  await setupPage(page1);
  console.log("Created Page")
  await getSearchedContent("Tom Brady", page1);
  console.log("Got tom brady")
  await page1.close();

  const page2 = await ctx.newPage();
  console.log("Created the second page")
  await setupPage(page2);
  console.log("Set up the second page")
  await getSearchedContent("Drew Brees", page2);
  console.log("Got drew breees data")
  await page2.close();

  stop();
}

async function setupPage(page: Page) {
  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
  );

  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(45000);
}

async function getSearchedContent(query: string, page: Page) {
  const encoded = encodeURIComponent(query);
  const searchUrl = `https://www.pro-football-reference.com/search/search.fcgi?search=${encoded}`;

  console.log("→", searchUrl);

  await page.goto(searchUrl, {
    waitUntil: "domcontentloaded",   // much more stable
  });

  const url = page.url();

  // Case 1: redirected straight to player
  if (url.includes("/players/")) {
    return page.content();
  }

  // Case 2: search results page
  // Wait for results table (not whole DOM)
  await page.waitForSelector(".search-item-name", { timeout: 10000 });

  const href = await page.$eval(
    ".search-item-name a",
    a => a.getAttribute("href")
  );

  if (!href) {
    throw new Error(`No result found for ${query}`);
  }

  const targetUrl = new URL(href, page.url()).toString();

  await page.goto(targetUrl, {
    waitUntil: "networkidle2",
  });

  return page.content();
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
    ],
    protocolTimeout: 120_000
  });

  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await setupPage(page);

  console.log("\nStarting tests...\n");

  await testSamePage(page);
  await testNewPages(ctx);

  await browser.close();
}

main().catch(console.error);
