import {PageScraper} from './pageScraperBase'
import * as cheerio from "cheerio";


export interface FantasyFootballMetadata {
  playerName: string;
  seasons: FantasyFootballSeason[];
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
export interface FootballYardage {
  playerName: string;
  Year: number;
  TeamAtYear: string;
  RushingYds: number;
  ReceivingYds: number;
  PassingYds: number;
}
export interface FootballTDs {
  playerName: string;
  Year: number;
  TeamAtYear: string;
  RushingTDs: number;
  ReceivingTDs: number;
  PassingTDs: number;
}

export interface FootballRewards {
  playerName: string;
  Year: number;
  TeamAtYear: string;

  AllProFirst: boolean
  AllProSecond: boolean
  ProBowl: boolean
  OPOY: boolean
  DPOY: boolean
  MVP: boolean
  ComebackPlayer: boolean
}

export default class FantasyFootballScraper extends PageScraper<FantasyFootballSeason> {
  override siteName = "profootballreference";
  async parseMetadata(html: string): Promise<FantasyFootballSeason[]> {
    // handle commented tables
    const source = extractFantasyTableHtml(html);
    const $ = cheerio.load(source);

    const table = $("table#fantasy");
    if (!table.length) {
      throw new Error("Could not find fantasy table: table#fantasy");
    }
    const teamMapping = extractYearAndTeam(html)
    const seasons: FantasyFootballSeason[] = [];

    const playerName = $("h1").first().text().trim() || "Unknown";
    table.find("tbody tr.full_table").each((_, tr) => {
      const row = $(tr);

      const Year = Number(row.find('th[data-stat="year_id"]').text().trim());
      if (!Number.isFinite(Year)) return;

      const Age = Number(row.find('td[data-stat="age"]').text().trim());
      const Games = Number(row.find('td[data-stat="g"]').text().trim());
      const FantPos = row.find('td[data-stat="fantasy_pos"]').text().trim();
      const TeamAtYear = teamMapping[Year];

      const FantPt = Number(row.find('td[data-stat="fantasy_points"]').text().trim() || "0");

      const vbdText = row.find('td[data-stat="vbd"]').text().trim();
      const VBD = vbdText ? Number(vbdText) : null;

      const PosRank = Number(row.find('td[data-stat="fantasy_rank_pos"]').text().trim());
      const OvRank = Number(row.find('td[data-stat="fantasy_rank_overall"]').text().trim());

      seasons.push({playerName, Year, TeamAtYear, Age, Games, FantPos, FantPt, VBD, PosRank, OvRank });
    });
    return  seasons ;
  }
}

function extractYearAndTeam(html: string): Record<number, string>{
  // tables that can give us season -> team mappings
  const teamTableNames = [
    "passing",
    "receiving_and_rushing",
    "rushing_and_receiving",
    "kicking",
    "returns",
  ];
  const $ = cheerio.load(html)
  // overall map: "2006" -> "NOR", etc.
  const seasonToTeam: Record<number, string> = {};

  for (const tableId of teamTableNames) {
    const table = $(`table#${tableId}`);

    if (!table.length) {
      continue;
    }

    table.find("tbody tr").each((_, tr) => {
      const row = $(tr);

      // season is in the row header <th data-stat="year_id">
      const season = row.find('th[data-stat="year_id"]').text().trim();

      // skip summary/footer rows like "20 Yrs", "NOR (15 Yrs)", etc.
      if (!/^\d{4}$/.test(season)) {
        return;
      }

      // team abbrev column for this table
      const team =
        row.find('td[data-stat="team_name_abbr"]').text().trim() ||
        row.find('td[data-stat="team"]').text().trim(); // fallback for other tables

      if (!team) return;

      // only set once; first hit wins
      const seasonNumber = Number(season)
      // TODO!!! Fix to handle multiple teams in same season
      if (!seasonToTeam[seasonNumber]) {
        seasonToTeam[seasonNumber] = team;
      }
    });
  }

  return seasonToTeam

} 
function getStatTable($:cheerio.Root): cheerio.Cheerio | null {
  // tables that can give us season -> team mappings
  const teamTableNames = [
    "passing",
    "receiving_and_rushing",
    "rushing_and_receiving",
    "kicking",
    "returns",
  ];
  for (const tableId of teamTableNames) {
    const table = $(`table#${tableId}`);

    if (!table.length) {
      continue;
    }

    return table
  }

  return null;
}

function extractFantasyTableHtml(html: string): string {
  if (html.includes('id="fantasy"')) return html;

  const comments = html.match(/<!--([\s\S]*?)-->/g) ?? [];
  for (const c of comments) {
    if (c.includes('id="fantasy"')) {
      return c.replace(/^<!--/, "").replace(/-->$/, "");
    }
  }
  return html;
}


export class FantasyFootballPPRScraper extends FantasyFootballScraper{
  override siteName = "profootballreference";
  async parseMetadata(html: string): Promise<FantasyFootballSeason[]> {
    // first: get the metadata from the base class
    const baseSeasons = await super.parseMetadata(html);
    const $ = cheerio.load(html);

    // then add ppr
    const receptionsByYear = extractReceptionsByYear($);
    for (const season of baseSeasons) {
      const rec = receptionsByYear.get(season.Year) ?? 0;
      season.FantPt += rec; 
    }

    return baseSeasons;
    }
}

function extractTableFromComments(
  html: string,
  tableId: string
): cheerio.Root | null {

  // If table is already visible
  if (html.includes(`id="${tableId}"`)) {
    return cheerio.load(html);
  }

  // Otherwise unwrap comments
  const comments = html.match(/<!--([\s\S]*?)-->/g) ?? [];
  for (const c of comments) {
    if (c.includes(`id="${tableId}"`)) {
      const unwrapped = c.replace(/^<!--/, "").replace(/-->$/, "");
      return cheerio.load(unwrapped);
    }
  }

  return null;
}

function getRushingAndReceivingTable($: cheerio.Root): cheerio.Cheerio | null {
  let table = $("table#receiving_and_rushing");
  if (!table.length) {
    table = $("table#rushing_and_receiving");
  }
  if (!table.length) {
    console.log("No receiving/rushing table found");
    return null;
  }
  return table;
}

function getPassingTable($: cheerio.Root): cheerio.Cheerio | null {
  const table = $("table#passing");
  if (!table.length) {
    console.log("No passing table found");
    return null;
  }
  return table;
}

function getRushingAndReceivingMap($: cheerio.Root, dataStat: string): Map<number, number> {
  const table = getRushingAndReceivingTable($);
  if (!table) {
    return new Map();
  }
  const map = new Map<number, number>();

  table.find("tbody tr").each((_, tr) => {
      const row = $(tr);

      const Year = Number(row.find('th[data-stat="year_id"]').text().trim());
      if (!Number.isFinite(Year)) return;

      const statValue = Number(row.find(`td[data-stat="${dataStat}"]`).text().trim() || "0");
      map.set(Year, statValue);
  });
  return map;
}

function getPassingMap($: cheerio.Root, dataStat: string): Map<number, number> {
  const table = getPassingTable($);
  if (!table) {
    return new Map();
  }
  const map = new Map<number, number>();
  
  table.find("tbody tr").each((_, tr) => {
      const row = $(tr);
      const Year = Number(row.find('th[data-stat="year_id"]').text().trim());
      if (!Number.isFinite(Year)) return;
  
      const statValue = Number(row.find(`td[data-stat="${dataStat}"]`).text().trim() || "0");
      map.set(Year, statValue);
  }
  );
  return map;
}




function extractReceptionsByYear($: cheerio.Root): Map<number, number> {
  return getRushingAndReceivingMap($, "rec");
}
function extractRushingYdsByYear($:cheerio.Root): Map<number, number> {
  return getRushingAndReceivingMap($, "rush_yds");
}
function extractReceivingYdsByYear($: cheerio.Root): Map<number, number> {
  return getRushingAndReceivingMap($, "rec_yds");
}
function extractPassingYdsByYear($: cheerio.Root): Map<number, number> {
  return getPassingMap($, "pass_yds");
}
function extractPassingTDsByYear($: cheerio.Root): Map<number, number> {
  return getPassingMap($, "pass_td");
}
function extractRushingTDsByYear($:cheerio.Root): Map<number, number> {
  return getRushingAndReceivingMap($, "rush_td");
}
function extractReceivingTDsByYear($:cheerio.Root): Map<number, number> {
  return getRushingAndReceivingMap($, "rec_td");
}

export class FootballYardageScraper extends PageScraper<FootballYardage> {
  override siteName = "profootballreference";
  async parseMetadata(html: string): Promise<FootballYardage[]> {
    const teamMapping = extractYearAndTeam(html)
    const $ = cheerio.load(html);


    const rushingYdsByYear = extractRushingYdsByYear($);
    const receivingYdsByYear = extractReceivingYdsByYear($);
    const passingYdsByYear = extractPassingYdsByYear($);
    const yardages: FootballYardage[] = [];
    const playerName = $("h1").first().text().trim() || "Unknown";
    const allYears = new Set<number>([
      ...rushingYdsByYear.keys(),
      ...receivingYdsByYear.keys(),
      ...passingYdsByYear.keys(),
    ]);
    
    for (const Year of allYears) {
      const RushingYds = rushingYdsByYear.get(Year) ?? 0;
      const ReceivingYds = receivingYdsByYear.get(Year) ?? 0;
      const PassingYds = passingYdsByYear.get(Year) ?? 0;
      const TeamAtYear = teamMapping[Year];
      yardages.push({playerName, Year, TeamAtYear, RushingYds, ReceivingYds, PassingYds });
    }
    return yardages;
  }
}



export class FootballTDsScraper extends PageScraper<FootballTDs> {
  override siteName = "profootballreference";
  async parseMetadata(html: string): Promise<FootballTDs[]> {
    const $ = cheerio.load(html);
    const teamMapping = extractYearAndTeam(html)
    const passingTDsByYear = extractPassingTDsByYear($);
    const rushingTDsByYear =  extractRushingTDsByYear($);
    const receivingTDsByYear = extractReceivingTDsByYear($);
    
    const tds: FootballTDs[] = [];
    const playerName = $("h1").first().text().trim() || "Unknown";
    const allYears = new Set<number>([
      ...passingTDsByYear.keys(),
      ...rushingTDsByYear.keys(),
      ...receivingTDsByYear.keys(),
    ]);
    for (const Year of allYears) {
      const PassingTDs = passingTDsByYear.get(Year) ?? 0;
      const RushingTDs = rushingTDsByYear.get(Year) ?? 0;
      const ReceivingTDs = receivingTDsByYear.get(Year) ?? 0;
      const TeamAtYear = teamMapping[Year];

      tds.push({playerName, Year, TeamAtYear, RushingTDs, ReceivingTDs, PassingTDs });
    }
    return tds;
  }
}
export class FootballRewardsScraper extends PageScraper<FootballRewards> {
  override siteName = "profootballreference"
  async parseMetadata(html: string): Promise<FootballRewards[]> {
    const rewards: FootballRewards[] = [];
    const $ = cheerio.load(html);

    const teamMapping = extractYearAndTeam(html);
    const statTable = getStatTable($);
    if (!statTable) { return []; }


    statTable.find("tbody tr").each((_, tr) => {
      const row = $(tr);

      const Year = Number(row.find('th[data-stat="year_id"]').text().trim());
      if (!Number.isFinite(Year)) return;

      const statValue = row.find(`td[data-stat="awards"]`).text().trim().toUpperCase();
      const AllProFirst = statValue.includes("AP-1");
      const AllProSecond = statValue.includes("AP-2");

      const ProBowl = statValue.includes("PB");
      const OPOY = statValue.includes("OPOY-1");
      const DPOY = statValue.includes("DPOY-1");
      const MVP = statValue.includes("MVP-1");
      const ComebackPlayer = statValue.includes("CPOY-1");
      const TeamAtYear = teamMapping[Year];
      const playerName = $("h1").first().text().trim() || "Unknown";

      rewards.push({playerName, Year, TeamAtYear, AllProFirst, AllProSecond, ProBowl, OPOY, DPOY, MVP, ComebackPlayer });
    });

    return rewards; 
}}