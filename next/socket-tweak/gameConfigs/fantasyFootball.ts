import { RowContext, FieldConfig } from "@/components/AISlop3Restriction";
import { FantasyFootballSeason } from "@/api/customScraper";

export const fantasyFootballConfig = {
  restrictions: [
    { key: "FantPos", value: "QB", label: "QB" },
    { key: "FantPos", value: "RB", label: "RB" },
    { key: "FantPos", value: "WR", label: "WR" },
    { key: "FantPos", value: "WR", label: "WR" },
    { key: "FantPos", value: "TE", label: "TE" },
  ] as RowContext[],

  inputFields: [
    {
      key: "playerName",
      label: "Player Name",
      inputType: "text",
      required: true,
      parse: (raw) => raw.trim() as any,
      validate: (v) =>
        String(v).trim().length ? null : "Player name is required",
    },
    {
      key: "Year",
      label: "Year",
      inputType: "number",
      required: true,
      parse: (raw) => Number(raw) as any,
      validate: (v) =>
        Number.isFinite(Number(v)) && String(v).length === 4
          ? null
          : "Year must be a 4-digit number",
    },
  ] as FieldConfig<FantasyFootballSeason>[],
};