import puppeteer, { Page, Browser } from "puppeteer";
import SiteScraper from "./siteScraperBase";

type Player = {
  name: string;
  yearsActive: string;
  url: string;
};

type SkillPositionResult = Record<
  string,
  {
    pos: string;
    players: Player[];
  }
>;

export default class ProFootballReferenceScraper extends SiteScraper{
    override siteName = "profootballreference";
    protected startUrl() { return "https://www.pro-football-reference.com"; }
    private browser2!: Browser;

    async getSearchedContent(query:string){
      // Go to the home page
      // Enter the search on the query
      // Return the page that has the person on it
      // Go to https://www.pro-football-reference.com/search/search.fcgi?search=Eli%20Manning
      // Scan if the query is in the search results. If it is click it
      const encodedQuery = encodeURIComponent(query);
      const queryUrl = `https://www.pro-football-reference.com/search/search.fcgi?search=${encodedQuery}`;
      console.log(queryUrl)
      const { context, page } = await this.open(queryUrl);
      //2 options. Sometimes, the page will lead to the actual user page (Drew brees)
      // Otherwise it is a page that it needs to be selected.
      const url = page.url();
      const isOnPlayer = url.includes("/players")
      if (isOnPlayer){
        return await page.content();
      }

      // we are on the search page, need to match the player that was searched for
      else{
        const href = await page.$eval(
          'a[href*="/players/"]',
          a => a.getAttribute("href")
        ).catch(() => null);


        if (href) {
          const targetUrl = new URL(href, page.url()).toString();
          await page.goto(targetUrl, { waitUntil: "domcontentloaded" }); 
          return await page.content();
        }

        // Player not found
        else{
          throw new Error(`Page using query url ${queryUrl} did not find a link with the query ${query}`)
        }
      }
  }
async getMultiSearchedContent(
  queries: string[]
): Promise<Record<string, string>> {
  const results: Record<string, string> = {};
  const s1 = performance.now();
  await this.startBatch();
  console.log(`Started batch in ${(performance.now() - s1).toFixed(1)} ms`);
  

  for (const query of queries) {
    try {
      await this.startContext();
      
      const encoded = encodeURIComponent(query);
      const url = `https://www.pro-football-reference.com/search/search.fcgi?search=${encoded}`;

      results[query] = await this.withPage(url, async (page) => {
        console.log(`Searching for ${query} at ${url}`);
        const currentUrl = page.url();
        const isOnPlayer = currentUrl.includes("/players");
        console.log(`Current URL: ${currentUrl} | Is on player page: ${isOnPlayer}`);
        if (isOnPlayer) {
          return await page.content();
        }

        const href = await page.$$eval(
          "a",
          (anchors, text) => {
            const t = String(text).toLowerCase();
            const match = anchors.find(a =>
              (a.textContent ?? "").toLowerCase().includes(t)
            );
            return match?.getAttribute("href") ?? null;
          },
          query
        );

        if (!href) return "";

        const targetUrl = new URL(href, page.url()).toString();
        await page.goto(targetUrl, { waitUntil: "domcontentloaded" });
        return await page.content();
      });

    } catch (e) {
      console.error(`Failed ${query}`, e);
      results[query] = "";
    }
  }

  return results;
}

async init2() {

    this.browser2 = await puppeteer.launch({
      executablePath: '/usr/bin/chromium',
      args: [
        '--no-sandbox',
        '--disable-dev-shm-usage'
      ],
    });
  }

async getPlayerPage(playerUrl: string): Promise<string> {
  if (!this.browser2) {
    console.warn("⚠️ Browser dead — restarting");
    await this.init2();
  }

  const page = await this.browser2.newPage();

  try {
    page.setDefaultNavigationTimeout(0);
    page.setDefaultTimeout(0);

   await page.goto(playerUrl,{ waitUntil: "domcontentloaded" });
    return await page.content();
  } finally {
    await page.close();
  }
}


async checkNewCounts(letter: string): Promise<SkillPositionResult> {
    if (!this.browser2) {
      
      throw new Error('Browser not initialized. Call init2() first.');
    }
    const url = `https://www.pro-football-reference.com/players/${letter.toUpperCase()}/`;
    const SKILL_POS = new Set(['QB', 'RB', 'WR', 'TE', 'FB']);

    const page = await this.browser2.newPage();

    try {
      await page.goto(url, { timeout: 60_000 });
      await page.waitForSelector('#div_players');

      const result = await page.evaluate(
        (skillPosArray) => {
          const SKILL_POS = new Set(skillPosArray);
          const container = document.querySelector('#div_players');
          if (!container) return {};

          const out: SkillPositionResult = {};

          container.querySelectorAll('p').forEach(p => {
            const text = p.textContent ?? '';
            const posMatch = text.match(/\(([A-Z]+)\)\s*([0-9\-–]+)/);
            if (!posMatch) return;

            const pos = posMatch[1];
            const yearsActive = posMatch[2];
            if (!SKILL_POS.has(pos)) return;

            const a = p.querySelector('a');
            if (!a) return;

            const name = a.textContent?.trim();
            const href = a.getAttribute('href');
            if (!name || !href) return;

            const fullUrl = href.startsWith('http')
              ? href
              : `https://www.pro-football-reference.com${href}`;

            if (!out[pos]) out[pos] = { pos, players: [] };
            out[pos].players.push({ name, yearsActive, url: fullUrl });
          });

          return out;
        },
        Array.from(SKILL_POS)
      );

      return result;
    } finally {
      await page.close(); // 👈 critical
    }
}

async checkNewCountsOld(letter: string): Promise<Record<string, number>> {
  const url = `https://www.pro-football-reference.com/players/${letter.toUpperCase()}/`;
  const SKILL_POS = new Set(["QB", "RB", "WR", "TE", "FB"]);
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const page = await browser.newPage();
  await page.goto(url, { timeout: 60_000 });
  await page.waitForSelector('#div_players');

  const positionCounts = await page.evaluate(() => {
    const container = document.querySelector('#div_players');
    if (!container) return {};

    const counts: Record<string, number> = {};

    container.querySelectorAll('p').forEach(p => {
      const text = p.textContent ?? '';

      // Extract position inside parentheses: (QB), (NT), etc
      const match = text.match(/\(([A-Z]+)\)/);
      if (!match) return;

      const pos = match[1];
      counts[pos] = (counts[pos] || 0) + 1;
    });

    return counts;
  });

  await browser.close();
  return positionCounts;
}


  // async getMultiSearchedContentold(queries: string[]): Promise<Record<string, string>> {
  //   const results: Record<string, string> = {};
  //   let { context, page } = await this.bootUp(this.startUrl());

  //   let isFirst = true;

  //   for (const query of queries) {
  //     try {
  //       if (isFirst) {
  //         // FIRST search → full navigation
  //         const encodedQuery = encodeURIComponent(query);
  //         const queryUrl = `https://www.pro-football-reference.com/search/search.fcgi?search=${encodedQuery}`;
         
  //         isFirst = false;
  //       } else {
  //         // SUBSEQUENT searches → reuse page + search box
  //         await this.goToNextPage(query, page);
  //       }

  //       const url = page.url();
  //       const isOnPlayer = url.includes("/players");

  //       if (isOnPlayer) {
  //         results[query] = await page.content();
  //         continue;
  //       }

  //       const href: string | null = await page.$$eval(
  //         "a",
  //         (anchors, text) => {
  //           const t = String(text).toLowerCase();
  //           const match = anchors.find(a =>
  //             (a.textContent ?? "").toLowerCase().includes(t)
  //           );
  //           return match?.getAttribute("href") ?? null;
  //         },
  //         query
  //       );

  //       if (href) {
  //         const targetUrl = new URL(href, page.url()).toString();
  //         await page.goto(targetUrl, { waitUntil: "domcontentloaded" });
  //         results[query] = await page.content();
  //       } else {
  //         results[query] = "";
  //       }

  //     } catch (err) {
  //       console.error(`Failed to fetch ${query}`, err);
  //       results[query] = "";
  //     }
  //   }

  //   return results;
  // }
}
