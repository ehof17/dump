"use client"

import ChatForm from "@/components/ChatForm";
import {RestrictionTable } from "@/components/AISlopRestriction"
import {DynamicSeasonTable, RowContext, FieldConfig } from "@/components/AISlop3Restriction"
import Image from "next/image";
import {FantasyFootballSeason} from "@/api/customScraper"

export default function Home() {
   const restrictions =[
      { key: "FantPos", value: "QB", label: "QB" },
      { key: "FantPos", value: "RB", label: "RB" },
      { key: "FantPos", value: "WR", label: "WR" },
      { key: "FantPos", value: "TE", label: "TE" },
    ]as RowContext[];

    const inputFields = [
            {
              key: "playerName",
              label: "Player Name",
              inputType: "text",
              placeholder: "Tom Brady",
              required: true,
              parse: (raw) => raw.trim() as any,
              validate: (v) => (String(v).trim().length ? null : "Player name is required"),
            },
            {
              key: "Year",
              label: "Year",
              inputType: "number",
              placeholder: "2021",
              required: true,
              parse: (raw) => Number(raw) as any,
              validate: (v) =>
                Number.isFinite(Number(v)) && String(v).length === 4
                  ? null
                  : "Year must be a 4-digit number",
            },
          ] as FieldConfig<FantasyFootballSeason>[];

  return (
  <div className = "flex mt-24 justify-center wfull">
    <div className="w-full max-w-3xl mx-auto">
      <h1 className= "mb-4 text-2xl font-bold">Draft NFL Players based on their fantasy points</h1>
        <DynamicSeasonTable
          title="Lineup Restrictions"
          rowContexts={restrictions}
          fields={inputFields}
          onSubmitRow={(payload) => {
            alert(JSON.stringify(payload, null, 2));
          }}
      />
    </div>
  </div>



  )


}
