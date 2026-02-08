// worker/worker.ts
import amqp from "amqplib";
import fs from "fs/promises";
import { BrowserPool } from "./browserPool";
import { ScrapeJob } from "../queue/types";

const QUEUE = "scrape_players";

(async () => {
  const pool = new BrowserPool(3); 
  await pool.init();

  const conn = await amqp.connect("amqp://localhost");
  const ch = await conn.createChannel();

  await ch.assertQueue(QUEUE, { durable: true });
  ch.prefetch(1); 

  console.log("👷 Worker ready");

ch.consume(QUEUE, async msg => {
  if (!msg) return;

  const job: ScrapeJob = JSON.parse(msg.content.toString());
  const page = await pool.acquire();

  try {
    await page.goto(job.url, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });

    const html = await page.content();
    await fs.writeFile(job.outputPath, html);

    ch.ack(msg);
    console.log(`✅ Saved ${job.playerName}`);

    await pool.releaseHealthy(page);

  } catch (err) {
    console.error(`❌ Failed ${job.playerName}`, err);

    // IMPORTANT: poisoned page must die
    await pool.destroyAndReplace(page);

    ch.nack(msg, false, true); // retry job
  }
});

})();
