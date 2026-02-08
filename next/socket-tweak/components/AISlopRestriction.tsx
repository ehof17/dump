"use client";
import React, { useMemo, useState } from "react";
import { FantasyFootballFetcher } from "@/lib/fetchers";

type Restriction = {
  fantPos: string; // e.g. "QB"
  count: number;   // e.g. 1
};

type RestrictionRowProps = {
  fantPos: string;
  count: number;
  fetcher: FantasyFootballFetcher;
};

function normalizeInput(raw: string) {
  // Accept "Tom Brady-2021" (allow extra spaces)
  return raw.trim().replace(/\s+/g, " ");
}

function isValidPlayerYear(value: string) {
  // very simple validation: needs one hyphen and a 4-digit year at the end
  // "Tom Brady-2021" => ok
  const m = value.match(/^(.+)-(\d{4})$/);
  return !!m;
}

export const RestrictionRow: React.FC<RestrictionRowProps> = ({
  fantPos,
  count,
  fetcher,
}) => {
  const [playerYear, setPlayerYear] = useState(""); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scoreResult, setScoreResult] = useState<any>(null);

  const message = useMemo(() => {
    const cleaned = normalizeInput(playerYear);
    if (!cleaned) return "";
    // append -FantPos => "Tom Brady-2021-QB"
    return `${cleaned}-${fantPos}`;
  }, [playerYear, fantPos]);

  const handleFetchScore = async () => {
    setError(null);
    setScoreResult(null);

    const cleaned = normalizeInput(playerYear);
    if (!cleaned) {
      setError("Enter PlayerName-Year (ex: Tom Brady-2021)");
      return;
    }
    if (!isValidPlayerYear(cleaned)) {
      setError("Format must be PlayerName-Year (ex: Tom Brady-2021)");
      return;
    }

    setLoading(true);
    try {
      const val = await fetcher.getScore(`${cleaned}-${fantPos}`);
      setScoreResult(val);
    } catch (e: any) {
      setError(e?.message ?? "Failed to fetch score");
    } finally {
      setLoading(false);
    }
  };

  return (
    <tr>
      <td>{fantPos}</td>
      <td>{count}</td>

      <td style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input
          value={playerYear}
          onChange={(e) => setPlayerYear(e.target.value)}
          placeholder="PlayerName-Year (e.g. Tom Brady-2021)"
          style={{ flex: 1 }}
        />

        <button onClick={handleFetchScore} disabled={loading || !playerYear.trim()}>
          {loading ? "Checking..." : "Check"}
        </button>
      </td>


      <td>
        {error && <span style={{ color: "crimson" }}>{error}</span>}
        {!error && scoreResult != null && (
          <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
            {JSON.stringify(scoreResult, null, 2)}
          </pre>
        )}
      </td>
    </tr>
  );
};

type RestrictionTableProps = {
  restrictions: Restriction[]; 
};

export const RestrictionTable: React.FC<RestrictionTableProps> = ({ restrictions }) => {
  const fetcher = useMemo(() => new FantasyFootballFetcher(), []);

 
  const expandedRows = useMemo(() => {
    return restrictions.flatMap((r) =>
      Array.from({ length: r.count }, (_, i) => ({
        fantPos: r.fantPos,
        count: 1,
        index: i + 1,
        key: `${r.fantPos}-${i + 1}`,
      }))
    );
  }, [restrictions]);

  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr>
          <th align="left">Position</th>
          <th align="left">Slot</th>
          <th align="left">Player Input</th>
          <th align="left">Result</th>
        </tr>
      </thead>

      <tbody>
        {expandedRows.map((row) => (
          <RestrictionRow
            key={row.key}
            fantPos={row.fantPos}
            count={row.index} // we'll use this as "slot #"
            fetcher={fetcher}
          />
        ))}
      </tbody>
    </table>
  );
};
