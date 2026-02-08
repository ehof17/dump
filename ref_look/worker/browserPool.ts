import puppeteer, { Browser, Page } from "puppeteer";

export class BrowserPool {
  private browser!: Browser;
  private availablePages: Page[] = [];

  constructor(private size: number) {}

  async init() {
    this.browser = await puppeteer.launch({
      executablePath: "/usr/bin/chromium",
      args: [
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--single-process",
        "--no-zygote",
      ],
    });

    for (let i = 0; i < this.size; i++) {
      this.availablePages.push(await this.createPage());
    }

    console.log(`🧠 Browser pool ready (${this.size} pages)`);
  }

  private async createPage(): Promise<Page> {
    const page = await this.browser.newPage();

    await page.setRequestInterception(true);

    return page;
  }

  async acquire(): Promise<Page> {
    while (this.availablePages.length === 0) {
      await new Promise(r => setTimeout(r, 25));
    }
    return this.availablePages.pop()!;
  }

  async releaseHealthy(page: Page) {
    if (!page.isClosed()) {
      this.availablePages.push(page);
    }
  }

  async destroyAndReplace(page: Page) {
    try {
      await page.close();
    } catch {}

    // replace poisoned page
    this.availablePages.push(await this.createPage());
  }

  async close() {
    await this.browser.close();
  }
}
