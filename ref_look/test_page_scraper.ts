import fs from "node:fs/promises";
import path from "node:path";
import FantasyFootballScraper from "./pageScrapers/footballReferenceScrapers";
import { FantasyFootballPPRScraper, FootballYardageScraper,  FootballTDsScraper, FootballRewardsScraper} from "./pageScrapers/footballReferenceScrapers";

function safeName(name: string) {
  return name.replace(/\s+/g, "_");
}

type FileMatch = {
  pos: string;
  filename: string;
  startYear: number;
  endYear: number;
  span: number;
};

type FoundFile = {
  pos: string;
  filename: string;
};

function parseFilename(filename: string): FileMatch | null {
  const m = filename.match(/^([A-Z]{1,3})-(.+)-(\d{4})-(\d{4})\.html$/);
  if (!m) return null;

  const [, pos, name, start, end] = m;

  return {
    pos,
    filename,
    startYear: Number(start),
    endYear: Number(end),
    span: Number(end) - Number(start),
  };
}

async function findPlayerFiles(
  dir: string,
  name: string,
  pos?: string
): Promise<FileMatch[]> {
  const files = await fs.readdir(dir);
  const safe = name.replace(/\s+/g, "_");

  const re = pos
    ? new RegExp(`^${pos}-${safe}-\\d{4}-\\d{4}\\.html$`)
    : new RegExp(`^[A-Z]{1,3}-${safe}-\\d{4}-\\d{4}\\.html$`);

  return files
    .filter(f => re.test(f))
    .map(parseFilename)
    .filter(Boolean) as FileMatch[];
}

async function findPlayerFile(
  dir: string,
  name: string,
  pos?: string
): Promise<FoundFile | null> {
  const files = await fs.readdir(dir);
  const safe = safeName(name);

  // Build regex dynamically
  const re = pos
    ? new RegExp(`^(${pos})-${safe}-\\d{4}-\\d{4}\\.html$`)
    : new RegExp(`^([A-Z]{1,3})-${safe}-\\d{4}-\\d{4}\\.html$`);

  for (const f of files) {
    const match = f.match(re);
    if (match) {
      return {
        pos: match[1],
        filename: f,
      };
    }
  }

  return null;
}

function chooseBestFile(matches: FileMatch[]): FileMatch {
  return matches
    .sort((a, b) =>
      // 1️⃣ longest career span
      b.span - a.span ||
      // 2️⃣ most recent end year
      b.endYear - a.endYear ||
      // 3️⃣ deterministic fallback
      a.filename.localeCompare(b.filename)
    )[0];
}
async function main() {
  const scraper = new FantasyFootballScraper();
  const pprScraper = new FantasyFootballPPRScraper();
  const yrdScraper = new FootballYardageScraper();

  const dir = "/home/ehof/code/new_game/ref_look/scrapedFiles";

  const query = "Joe Burrow";
  const pos = "QB";



  const matches = await findPlayerFiles(dir, query, pos);

  if (matches.length === 0) {
    console.log(`No scraped files found for ${query}`);
    return;
  }

  if (matches.length > 1) {
    console.warn(
      `⚠️ Multiple files found for ${query}:`,
      matches.map(m => m.filename)
    );
  }

  const chosen = chooseBestFile(matches);
  console.log(`Using file: ${chosen.filename}`);

  const html = await fs.readFile(
    path.join(dir, chosen.filename),
    "utf-8"
  );

  const parsed = await scraper.parseMetadata(html);
  //console.log("parsed:", parsed);

  const pprParsed = await pprScraper.parseMetadata(html);

  console.log(pprParsed);
  //console.log("pprParsed:", pprParsed);
  const yrdParsed = await yrdScraper.parseMetadata(html);
  console.log("Yardage parsed:", yrdParsed);
  const tdScraper = new FootballTDsScraper();
  const tdParsed = await tdScraper.parseMetadata(html);
  console.log("TD parsed:", tdParsed);  

  const rewardsScraper = new FootballRewardsScraper();
  const rewardsParsed = await rewardsScraper.parseMetadata(html);
  console.log("Rewards parsed:", rewardsParsed);


}
main().catch(console.error);