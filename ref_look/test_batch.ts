import ProFootballReferenceScraper from "./siteScrapers/nflScraper";
import fs from "fs/promises";
import path from "path";

async function main() {
  const scraper = new ProFootballReferenceScraper();
  await scraper.init2();
  const outputDir = path.resolve("./jsons");

  await fs.mkdir(outputDir, { recursive: true });

  console.log("Starting batch scrape...");
  console.time("batch_query");

  for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    const filePath = path.join(
        outputDir,
        `nfl_new_counts_${letter}.json`
    );
    

    try {
        await fs.access(filePath);
        console.log(`File for letter ${letter} already exists. Skipping...`);
        continue;
    } catch {
        // file does not exist → proceed
    }

    const results = await scraper.checkNewCounts(letter);

    await fs.writeFile(
      filePath,
      JSON.stringify(results, null, 2),
      "utf-8"
    );

    console.log(`Saved ${filePath}`);
  }

  console.timeEnd("batch_query");
}

main().catch(err => {
  console.error("Batch test failed:", err);
  process.exit(1);
});
