import * as puppeteer from "puppeteer";
import type { Browser, Page } from "puppeteer";

export default abstract class SiteScraper {
  private browserPromise?: Promise<Browser>;
  public browser: Browser | null = null;
  private page: Page | null = null;

  abstract siteName: string;
  context: puppeteer.BrowserContext | null = null;
  protected abstract startUrl(): string;
  protected abstract getSearchedContent(query:string): Promise<string>;

  constructor() {
    this.installSignalHandlers();
  }
  private installSignalHandlers() {
    const tidy = async () => { try { await this.close(); } catch {} };
    process.on("exit", tidy);
    process.on("SIGINT", async () => { await tidy(); process.exit(130); });
    process.on("SIGTERM", async () => { await tidy(); process.exit(143); });
    process.on("uncaughtException", async (e) => { console.error(e); await tidy(); process.exit(1); });
  }

  private async getBrowserOld(): Promise<Browser> {
    if (this.browser && this.browser.isConnected()) return this.browser;
    if (this.browserPromise) this.browser = await this.browserPromise;

    if (!this.browser || !this.browser.isConnected()) {
      this.browserPromise = puppeteer.launch({
        args: ["--no-sandbox", "--disable-dev-shm-usage"],
        executablePath: '/usr/bin/chromium',
        protocolTimeout: 120_000, 
        defaultViewport: { width: 1280, height: 800 },
      });
      this.browser = await this.browserPromise;
    }
    return this.browser;
  }
private async getBrowser(): Promise<Browser> {
  if (!this.browser) {
    throw new Error("Browser not started. Call startBatch() first.");
  }
  return this.browser;
}
async startContext() {
  if (this.context) return;
  const browser = await this.getBrowser();
  this.context = await browser.createBrowserContext();
}
  
  async open(url: string): Promise<{ context: puppeteer.BrowserContext; page: Page }> {
    
    const browser = await this.getBrowser();
    const context = await browser.createBrowserContext();
    const page = await context.newPage();

    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );
    //await page.setViewport({ width: 1280, height: 800 });
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(45000);
    page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.readyState === "complete", { timeout: 30000 });
    return { context, page };
  }

  async bootUp(url: string): Promise<{ context: puppeteer.BrowserContext; page: Page }> {
    const browser = await this.getBrowser();
    const context = await browser.createBrowserContext();
    const page = await context.newPage();

    page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );
    page.setViewport({ width: 1280, height: 800 });
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(45000);
    page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.readyState === "complete", { timeout: 30000 });
    return { context, page };
  }

  async goToPage(url: string, page: Page): Promise<void> {
    page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.readyState === "complete", { timeout: 30000 });
  }

  async close(): Promise<void> {
    if (this.browser) {
      try {
        await this.browser.close();
      } catch {
        // force-kill as a last resort
        try { this.browser.process()?.kill("SIGKILL"); } catch {}
      } finally {
        this.browser = null;
        this.browserPromise = undefined;
      }
    }
  }

  protected async closeContext(context: puppeteer.BrowserContext) {
    try {
      const pages = await context.pages();
      for (const p of pages) {
        try { await p.close({ runBeforeUnload: true }); } catch {}
      }
      await context.close();
    } catch {}
  }

  async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  getPage(): Page {
    if (!this.page) throw new Error("Call init() before accessing the page.");
    return this.page;
  }

  async setupFastMode(page: Page) {
    await page.setRequestInterception(true);

    page.on("request", (req) => {
      const type = req.resourceType();

      if (
        type === "image" ||
        type === "font" ||
        type === "media" ||
        type === "stylesheet"
      ) {
        req.abort();
      } else {
        req.continue();
      }
    });
}

 async withPage<T>(
  url: string,
  fn: (page: Page) => Promise<T>
): Promise<T> {
  const t0 = performance.now();
  const context = this.context!;
  console.log("Using context ", context)
  const t1 = performance.now();
  const page = await context.newPage();
  const t2 = performance.now();

  try {
    await this.setupFastMode(page);
    const t3 = performance.now();

    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );
    const t4 = performance.now();

    page.setDefaultTimeout(30_000);
    page.setDefaultNavigationTimeout(45_000);

    await page.goto(url, { waitUntil: "load" });
    const t5 = performance.now();


    console.log({
      getContext: `${(t1 - t0).toFixed(1)} ms`,
      getPage: `${(t2 - t1).toFixed(1)} ms`,
      setupFastMode: `${(t3 - t2).toFixed(1)} ms`,
      newPage: `${(t4 - t3).toFixed(1)} ms`,
      goto: `${(t5 - t4).toFixed(1)} ms`
    });

    return await fn(page);
  } finally {
    const t7 = performance.now();
    const t8 = performance.now();
    console.log({ closeContext: `${(t8 - t7).toFixed(1)} ms` });
  }
}
async startBatch() {
  if (this.browser) return;

  this.browser = await puppeteer.launch({
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
    executablePath: "/usr/bin/chromium",
    userDataDir: "./user_data",
    protocolTimeout: 120_000,
  });
}

 }

