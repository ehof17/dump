import ProFootballReferenceScraper from "./siteScrapers/nflScraper";
import fs from "fs/promises";
import path from "path";

const POSITIONS = ["QB", "RB", "WR", "TE", "FB"] as const;
type Position = typeof POSITIONS[number];

type Player = {
  name: string;
  yearsActive: string;
  url: string;
  AV?: number;
};
const POSITION_MAP: Record<string, Position> = {
  "Quarterback": "QB",
  "Wide receiver": "WR",
  "Running back": "RB",
  "Tight end": "TE",
};

async function loadPlayersFromCSV(
  csvPath: string
): Promise<PlayersByPosition> {
  const text = await fs.readFile(csvPath, "utf-8");

  const lines = text.trim().split("\n");
  const rows = lines.slice(1); // drop header

  const playersByPos: PlayersByPosition = {
    QB: [],
    RB: [],
    WR: [],
    TE: [],
    FB: [],
  };

  for (const line of rows) {
    const [position, name, yearsActive, url] = line
      .split(",")
      .map(s => s.trim());

    if (!playersByPos[position as Position]) {
      console.warn(`⚠️ Unknown position "${position}" for ${name}`);
      continue;
    }

    playersByPos[position as Position].push({
      name,
      yearsActive,
      url,
    });
  }

  return playersByPos;
}


type PlayersByPosition = Record<Position, Player[]>;

function safeFilename(s: string) {
  return s.replace(/[^a-z0-9_-]/gi, "_");
}

let scraperRestartCount = 0;
const MAX_RESTARTS = 230;

async function createScraper(): Promise<ProFootballReferenceScraper> {
  if (scraperRestartCount >= MAX_RESTARTS) {
    throw new Error(
      `🚨 Aborting: scraper restarted more than ${MAX_RESTARTS} times`
    );
  }

  scraperRestartCount++;
  console.warn(`🔄 Restarting scraper (${scraperRestartCount}/${MAX_RESTARTS})`);

  const scraper = new ProFootballReferenceScraper();
  await scraper.init2();
  return scraper;
}

async function scrapePlayer(
  scraper: ProFootballReferenceScraper,
  player: Player,
  pos: Position,
  outputDir: string
): Promise<"saved" | "skipped" | "failed"> {
  const key = `${pos}-${safeFilename(player.name)}-${player.yearsActive}`;
  const filePath = path.join(outputDir, `${key}.html`);

  try {
    await fs.access(filePath);
    return "skipped";
  } catch {}

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const html = await scraper.getPlayerPage(player.url);
      if (!html) throw new Error("Empty HTML");

      await fs.writeFile(filePath, html, "utf-8");
      return "saved";

    } catch (err) {
      console.error(
        `❌ Error ${pos} ${player.name} (attempt ${attempt})`,
        err
      );
      scraper = await createScraper();

      if (attempt === 3) return "failed";
      await new Promise(res => setTimeout(res, attempt * 1000));
    }
  }

  return "failed";
}

async function main() {
  console.log("Starting Pro Football Reference scrape");

  const inputFile =
  "/home/ehof/code/new_game/ref_look/top_100_nfl_qb_wr_rb_te_detailed.csv";

  const playersByPos = await loadPlayersFromCSV(inputFile);

  const outputDir = path.resolve("./scrapedFiles");
  await fs.mkdir(outputDir, { recursive: true });

  let scraper = await createScraper();

  for (const pos of POSITIONS) {
    const players = playersByPos[pos]
    console.log(`\n ${pos}: ${players.length} players`);
    let processed = 0;
    let saved = 0;
    let skipped = 0;
    let failed = 0;

    for (const player of players) {
      
      console.log(`Trying player: ${player.name}`)
      try {
        const result = await scrapePlayer(scraper, player, pos, outputDir);
        processed++;
        if (result === "saved") {
          saved++;
          console.log(`succesfully saved ${player.name}`)
        };
        if (result === "skipped") skipped++;
        if (result === "failed") failed++;

      } catch (err) {
        console.error(`💥 Scraper blew up on ${player.name}`, err);

        scraper = await createScraper();
        failed++;
      }
    }

    console.log(
      `✅ Finished ${pos}: saved=${saved}, skipped=${skipped}, failed=${failed}`
    );
  }

  console.log("Scrape complete");
}

main().catch(err => {
  console.error("🚨 Batch scrape aborted:", err);
  process.exitCode = 1;
});
