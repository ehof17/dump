// api.ts
import express, { Request, Response } from "express";
import { runScrape, ScrapeRequest } from "./scraperService";

const app = express();
app.use(express.json()); // parse JSON bodies

app.post("/scrape", async (req: Request, res: Response) => {
  try {
    const body = req.body as ScrapeRequest;

    // basic validation
    if (!body.query || !body.scraper || !body.gameType) {
      return res.status(400).json({
        error: "query, scraper, and gameType are required",
      });
    }

    const result = await runScrape(body);
    res.json(result);
  } catch (err: any) {
    console.error("API error:", err);
    res.status(500).json({ error: err?.message ?? "Internal server error" });
  }
});

const PORT = process.env.PORT || 4320;
app.listen(PORT, () => {
  console.log(`Scraper API listening on http://localhost:${PORT}`);
});

