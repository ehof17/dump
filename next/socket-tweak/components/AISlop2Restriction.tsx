"use client";
import React, { useMemo, useState } from "react";
import { FantasyFootballSeason, getNewFantasyFootballResult } from "@/api/customScraper";

type RowContext = {
  // "what this row represents"
  // ex: { key: "FantPos", value: "QB" } or later: { key: "TeamAtYear", value: "NE" }
  key: keyof FantasyFootballSeason;
  value: FantasyFootballSeason[keyof FantasyFootballSeason];
  // optional label shown in UI
  label?: string;
};

type FieldConfig<T> = {
  key: keyof T;
  label: string;
  inputType?: "text" | "number";
  placeholder?: string;
  required?: boolean;

  // convert from raw string -> typed value
  parse?: (raw: string) => T[keyof T];

  // (optional) validate parsed value, return error string if invalid
  validate?: (val: T[keyof T]) => string | null;
};

type DynamicSeasonTableProps = {
  title?: string;

  // rows: what each row "means" (like FantPos = QB, FantPos = RB, etc.)
  rowContexts: RowContext[];

  // which fields are editable for each row (playerName, Year, etc.)
  fields: FieldConfig<FantasyFootballSeason>[];

  // called when user submits a row payload (optional, still alerts by default)
  onSubmitRow?: (payload: {
    context: RowContext;
    values: Partial<FantasyFootballSeason>;
  }) => void;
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
  // state per row
  // map rowKey -> { fieldKey -> stringValue }
  const [rowState, setRowState] = useState<Record<string, Record<string, string>>>(
    {}
  );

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

      // parse
      let parsed: any = raw;
      try {
        parsed = field.parse ? field.parse(raw) : (raw as any);
      } catch {
        errors.push(`${field.label} is invalid`);
        continue;
      }

      // validate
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

  const handleSubmitRow = (rowId: string, ctx: RowContext) => {
    const { values, errors } = buildPayloadForRow(rowId, ctx);

    if (errors.length) {
      alert(errors.join("\n"));
      return;
    }

    const payload = { context: ctx, values };
    // await getNewFantasyFootballResult({
    // playerName: "Tom Brady",
    // filters: { Year: 2021, FantPos: "QB", TeamAtYear: "TB" }
    // });

    if (onSubmitRow) {
      onSubmitRow(payload);
    } else {
      alert(JSON.stringify(payload, null, 2));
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
            <th align="left">Payload</th>
            <th />
          </tr>
        </thead>

        <tbody>
          {expandedRows.map(({ id, ctx }) => (
            <tr key={id}>
              <td>
                <code>{ctx.label ?? `${String(ctx.key)}=${coerceToString(ctx.value)}`}</code>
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

              <td>
                {(() => {
                  const { values } = buildPayloadForRow(id, ctx);
                  return (
                    <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                      {JSON.stringify(values, null, 2)}
                    </pre>
                  );
                })()}
              </td>

              <td>
                <button onClick={() => handleSubmitRow(id, ctx)}>Alert payload</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
