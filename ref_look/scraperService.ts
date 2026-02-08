import fs from "node:fs/promises";
import path from "node:path";

import ProFootballReferenceScraper from "./siteScrapers/nflScraper";
import FantasyFootballScraper, { FootballTDsScraper, FootballYardageScraper } from "./pageScrapers/footballReferenceScrapers";
import { PageScraper } from "./pageScrapers/pageScraperBase";

type GameType = "fantasy" | "yardage" | "tds";

function safeFilename(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function getHtmlCached(
  query: string,
  fetcher: () => Promise<string>
): Promise<{ html: string; fromCache: boolean; filePath: string }> {
  const cacheDir = path.join(process.cwd(), "cache");
  await fs.mkdir(cacheDir, { recursive: true });

  const cacheFile = path.join(cacheDir, `${safeFilename(query)}.html`);

  if (await fileExists(cacheFile)) {
    const html = await fs.readFile(cacheFile, "utf-8");
    return { html, fromCache: true, filePath: cacheFile };
  }

  const html = await fetcher();
  await fs.writeFile(cacheFile, html, "utf-8");
  return { html, fromCache: false, filePath: cacheFile };
}
export interface ScrapeRequest {
  query: string;
  scraper: string;               
  gameType: GameType;               
  additionalRestrict: Record<string, string | number>;
}

function createSiteScraper(scraperName: string) {
  switch (scraperName.toLowerCase()) {
    case "profootballreference":
      return new ProFootballReferenceScraper();
    default:
      throw new Error(`Unknown scraper: ${scraperName}`);
  }
}

  function createGamePageScraper<T extends object>(
    gameType: GameType
  ): PageScraper<T> {
    
    switch (gameType) {

      case "fantasy":
        return new FantasyFootballScraper() as PageScraper<T>;

      case "yardage":
        return new FootballYardageScraper() as PageScraper<T>;

      case "tds":
        return new FootballTDsScraper() as PageScraper<T>;

      default:
        throw new Error("Unknown game type");
    }
  }

export async function runScrape<T extends object>(
  req: ScrapeRequest
): Promise<T[]> {

  const scraper = createSiteScraper(req.scraper);

  const pageScraper = createGamePageScraper<T>(req.gameType);

  const { html } = await getHtmlCached(
    req.query,
    () => scraper.getSearchedContent(req.query)
  );

  const meta = await pageScraper.parseMetadata(html);

  const filteredMeta = pageScraper.filterRestrictions(
    meta,
    req.additionalRestrict as Partial<Record<keyof T, string | number>>
  );

  return filteredMeta;
}
