"use client";

import React, { useMemo, useState } from "react";
import {
  FantasyFootballSeason,
  getNewFantasyFootballResult,
} from "@/api/customScraper";

export type RowContext = {
  key: keyof FantasyFootballSeason;
  value: FantasyFootballSeason[keyof FantasyFootballSeason];
  label?: string;
};

export type FieldConfig<T> = {
  key: keyof T;
  label: string;
  inputType?: "text" | "number";
  placeholder?: string;
  required?: boolean;
  parse?: (raw: string) => T[keyof T];
  validate?: (val: T[keyof T]) => string | null;
};

type DynamicSeasonTableProps = {
  title?: string;
  rowContexts: RowContext[];
  fields: FieldConfig<FantasyFootballSeason>[];
  onSubmitRow?: (payload: {
    context: RowContext;
    values: Partial<FantasyFootballSeason>;
    result?: FantasyFootballSeason[];
  }) => void;
};

// IMPORTANT: we assume your API expects this shape
type NewFantasyFootballRequest = {
  playerName: string;
  filters?: Record<string, any>;
};

function coerceToString(val: unknown) {
  return val == null ? "" : String(val);
}

export const DynamicSeasonTable: React.FC<DynamicSeasonTableProps> = ({
  title = "Season Builder",
  rowContexts,
  fields,
  onSubmitRow,
}) => {


  const [rowState, setRowState] = useState<Record<string, Record<string, string>>>(
    {}
  );
  const [loadingByRow, setLoadingByRow] = useState<Record<string, boolean>>({});
  const [scoreByRow, setScoreByRow] = useState<Record<string, number | null>>({}); 


  const expandedRows = useMemo(() => {
    return rowContexts.map((ctx, idx) => {
      const rowId = `${String(ctx.key)}=${String(ctx.value)}#${idx}`;
      return { id: rowId, ctx };
    });
  }, [rowContexts]);

  const setField = (rowId: string, fieldKey: string, value: string) => {
    setRowState((prev) => ({
      ...prev,
      [rowId]: {
        ...(prev[rowId] ?? {}),
        [fieldKey]: value,
      },
    }));
  };

  const buildPayloadForRow = (rowId: string, ctx: RowContext) => {
    const rawValues = rowState[rowId] ?? {};

    const values: Partial<FantasyFootballSeason> = {};
    const errors: string[] = [];

    for (const field of fields) {
      const raw = rawValues[String(field.key)] ?? "";
      const isEmpty = raw.trim() === "";

      if (field.required && isEmpty) {
        errors.push(`${field.label} is required`);
        continue;
      }
      if (isEmpty) continue;

      let parsed: any = raw;
      try {
        parsed = field.parse ? field.parse(raw) : (raw as any);
      } catch {
        errors.push(`${field.label} is invalid`);
        continue;
      }

      if (field.validate) {
        const maybeErr = field.validate(parsed);
        if (maybeErr) errors.push(maybeErr);
      }

      (values as any)[field.key] = parsed;
    }

    // apply row context (the "meaning" of the row)
    (values as any)[ctx.key] = ctx.value;

    return { values, errors };
  };

  // Pull playerName out of values, everything else becomes filters
  function buildNewFantasyRequestFromValues(
    values: Partial<FantasyFootballSeason>
  ): { req?: NewFantasyFootballRequest; error?: string } {
    // Accept a few possible keys in case your model differs
    const possiblePlayerKeys = ["playerName", "PlayerName", "player", "Player"] as const;

    let playerName: string | undefined;
    for (const k of possiblePlayerKeys) {
      const v = (values as any)[k];
      if (typeof v === "string" && v.trim()) {
        playerName = v.trim();
        break;
      }
    }

    if (!playerName) {
      return { error: "Missing playerName. Add a field for playerName (required) in `fields`." };
    }

    // Everything except playerName becomes filters
    const filters: Record<string, any> = { ...values } as any;
    for (const k of possiblePlayerKeys) delete filters[k];

    // Remove empties/nulls (same idea as your cleanRestrict)
    for (const [k, v] of Object.entries(filters)) {
      if (v === undefined || v === null) delete filters[k];
      else if (typeof v === "string" && v.trim() === "") delete filters[k];
    }

    return {
      req: {
        playerName,
        filters: Object.keys(filters).length ? filters : undefined,
      },
    };
  }

  const handleSubmitRow = async (rowId: string, ctx: RowContext) => {
    const { values, errors } = buildPayloadForRow(rowId, ctx);

    if (errors.length) {
      alert(errors.join("\n"));
      return;
    }

    const built = buildNewFantasyRequestFromValues(values);
    if (built.error || !built.req) {
      alert(built.error ?? "Could not build request from values");
      return;
    }

    try {
      setLoadingByRow((p) => ({ ...p, [rowId]: true }));

      const seasons = await getNewFantasyFootballResult(built.req);
      const score = seasons?.[0]?.FantPt ?? null;          
      setScoreByRow((p) => ({ ...p, [rowId]: score })); 

      if (onSubmitRow) {
        onSubmitRow({ context: ctx, values, result: seasons });
      } else {
        alert(
          JSON.stringify(
            {
              request: built.req,
              values,
              resultCount: seasons.length,
              resultPreview: seasons.slice(0, 3),
            },
            null,
            2
          )
        );
      }
    } catch (err: any) {
      console.error(err);
      alert(err?.message ?? "Failed to fetch scrape result");
    } finally {
      setLoadingByRow((p) => ({ ...p, [rowId]: false }));
    }
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <h3 style={{ margin: 0 }}>{title}</h3>

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th align="left">Row</th>
            {fields.map((f) => (
              <th key={String(f.key)} align="left">
                {f.label}
              </th>
            ))}
            <th align="left">Score</th>
            <th />
          </tr>
        </thead>

        <tbody>
          {expandedRows.map(({ id, ctx }) => (
            <tr key={id}>
              <td>
                <code>
                  {ctx.label ?? `${String(ctx.key)}=${coerceToString(ctx.value)}`}
                </code>
              </td>

              {fields.map((f) => {
                const raw = rowState[id]?.[String(f.key)] ?? "";
                return (
                  <td key={`${id}:${String(f.key)}`}>
                    <input
                      value={raw}
                      onChange={(e) => setField(id, String(f.key), e.target.value)}
                      placeholder={f.placeholder}
                      type={f.inputType ?? "text"}
                      style={{ width: "100%" }}
                    />
                  </td>
                );
              })}

            <td>{scoreByRow[id] == null ? "" : scoreByRow[id]}</td>  
            {/* <td>
                {(() => {
                  const { values } = buildPayloadForRow(id, ctx);
                  const built = buildNewFantasyRequestFromValues(values);
                  return (
                    <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                      {JSON.stringify(
                        built.req
                          ? { values, request: built.req }
                          : { values, requestError: built.error },
                        null,
                        2
                      )}
                    </pre>
                  );
                })()}
              </td> */}

              <td>
                <button
                  onClick={() => handleSubmitRow(id, ctx)}
                  disabled={!!loadingByRow[id]}
                >
                  {loadingByRow[id] ? "Loading..." : "Fetch"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
