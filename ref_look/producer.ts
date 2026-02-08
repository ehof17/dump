// producer.ts
import amqp from "amqplib";
import { ScrapeJob } from "./queue/types";

const QUEUE = "scrape_players";

export async function enqueueJobs(jobs: ScrapeJob[]) {
  const conn = await amqp.connect("amqp://localhost");
  const ch = await conn.createChannel();

  await ch.assertQueue(QUEUE, { durable: true });

  for (const job of jobs) {
    ch.sendToQueue(
      QUEUE,
      Buffer.from(JSON.stringify(job)),
      { persistent: true }
    );
  }

  console.log(`📨 Enqueued ${jobs.length} jobs`);
  await ch.close();
  await conn.close();
}
