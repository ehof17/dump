import path from "path";
import { enqueueJobs } from "./producer";
import { ScrapeJob } from "./queue/types";

function safeFilename(name: string) {
  return name.replace(/[^a-z0-9_-]/gi, "_");
}

function createTestJobs(): ScrapeJob[] {
  const players = [
    {
      name: "Lawrence Vickers",
      yearsActive: "2006-2012",
      url: "https://www.pro-football-reference.com/players/V/VickLa00.htm",
    },
    {
      name: "Derek Watt",
      yearsActive: "2016-2022",
      url: "https://www.pro-football-reference.com/players/W/WattDe00.htm",
    },
  ];
  const outputDir = "./scraped_files";
  return players.map((player, index) => {
    const key = `QB-${safeFilename(player.name)}-${player.yearsActive}`;
    const filePath = path.join(outputDir, `${key}.html`);

    return {
      id: `test-${index + 1}`,
      playerName: player.name,
      yearsActive: player.yearsActive,
      pos: "QB",
      url: player.url,
      outputPath: filePath,
    };
  });
}

async function main() {
  const jobs = createTestJobs();
  await enqueueJobs(jobs);
}

main().catch(console.error);
