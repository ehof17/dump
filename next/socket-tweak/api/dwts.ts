export interface SeasonResult{
  season_total_score:number;
  season_number: number;
  season_result: string;
  week_removed: number;
}
export interface StarResult{
  name: string;
  season_results: SeasonResult[];
  total_score: number;
}

export async function getStarResult(name: string): Promise<StarResult> {
  const encoded = encodeURIComponent(name);

  const res = await fetch(
    `https://game.elijah-hoffman.org/dwts_api/star/${encoded}`
  );

  if (!res.ok) {
    throw new Error(`Request failed: ${res.status}`);
  }

  const data = (await res.json()) as StarResult;
  return data;
}

