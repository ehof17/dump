export interface ScrapeAPIRequest {
  query: string;
  scraper: string;               
  gameType: string;               
 additionalRestrict?: Record<string, string | number>;
}
export interface FantasyFootballRequest{
  playerName:string;
  Year: number;
  FantPos: string;
}
export type FantasyFootballFilter = Partial<
  Pick<
    FantasyFootballSeason,
    "Year" | "FantPos" | "TeamAtYear" | "Age" | "Games" | "VBD" | "PosRank" | "OvRank" | "FantPt"
  >
>;
export interface NewFantasyFootballRequest {
  playerName: string;         
  filters?: FantasyFootballFilter; 
}

export interface FantasyFootballSeason {
  playerName:string;
  Year: number;
  TeamAtYear: string;
  Age: number;
  Games: number;
  FantPos: string;
  FantPt: number;
  VBD?: number | null;
  PosRank: number;
  OvRank: number;
}
export async function getScrapeResult<T>(
  req: ScrapeAPIRequest,
  baseUrl = "https://game.elijah-hoffman.org/scraper_api"
): Promise<T[]> {
  try {
    console.log(`Attempting to post to ${baseUrl}/scrape`)

    const res = await fetch(`${baseUrl}/scrape`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req)
    });

    if (!res.ok) {
      console.error("Scraper API returned error:", res.status, await res.text());
      return [];
    }
    console.log("Res was ok")
    console.log(res)

    const data = await res.json();
    console.log("Here is the json")
    console.log(data)

    

    if (Array.isArray(data)) {
      return data as T[];
    }

    return [];
  } catch (err) {
    console.error("Failed calling scraper API:", err);
    return [];
  }
}
export async function getNewScrapeResult<T, TFilters extends Record<string, any> | undefined = undefined>(
  args: {
    query: string;
    scraper: string;
    gameType: string;
    filters?: TFilters;
    // optional passthrough fields if your ScrapeAPIRequest supports them
    // (remove if not part of your schema)
    // page?: number;
    // limit?: number;
  }
): Promise<T[]> {
  const scrapeReq: ScrapeAPIRequest = {
    query: args.query,
    scraper: args.scraper,
    gameType: args.gameType,
    additionalRestrict: cleanRestrict(args.filters),
    // page: args.page,
    // limit: args.limit,
  };

  return await getScrapeResult<T>(scrapeReq);
}

export async function getFantasyFootballResult(req: FantasyFootballRequest): Promise<FantasyFootballSeason[]> {
  const scrapeReq: ScrapeAPIRequest = {
    query: req.playerName,
    scraper: "profootballreference",
    gameType: "FantasyFootball",
    additionalRestrict: {
      Year: req.Year,
      FantPos: req.FantPos
    },
  };
  console.log("Boutta attempt to hit the api with this request")
  console.log(scrapeReq)
  console.log(JSON.stringify(scrapeReq))
  return await getScrapeResult<FantasyFootballSeason>(scrapeReq);
}



export async function getNewFantasyFootballResult(
  req: NewFantasyFootballRequest
): Promise<FantasyFootballSeason[]> {
  const scrapeReq: ScrapeAPIRequest = {
    query: req.playerName,
    scraper: "profootballreference",
    gameType: "FantasyFootball",
    additionalRestrict: cleanRestrict(req.filters),
  };
  console.log("Boutta attempt to hit the api with this request")
  console.log(scrapeReq)
  console.log(JSON.stringify(scrapeReq))

  return await getScrapeResult<FantasyFootballSeason>(scrapeReq);
}

// removes empty/undefined/null values so you only send meaningful filters
function cleanRestrict<T extends Record<string, any> | undefined>(filters: T) {
  if (!filters) return undefined;

  const cleaned: Record<string, any> = {};
  for (const [k, v] of Object.entries(filters)) {
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && v.trim() === "") continue;
    cleaned[k] = v;
  }

  return Object.keys(cleaned).length ? cleaned : undefined;
}
