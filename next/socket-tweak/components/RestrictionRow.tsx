// // This is a row of a table
// // That is a restriction for a game
// // Like if the game was to build an NBA lineup
// // The table would have rows for each position
// // And for nfl it would be the postion

// // The payload we get back from api has "FantPos", this is the field each row will consist of

// // RestrictionTable has many restriction rows.
// import React from 'react';
// import {FantasyFootballFetcher  } from '@/lib/fetchers'
// type RestrictionRowProps = {
//     restriction: string;   
//     count: number;       
// }

// // want to be able to change this but idk
// const gameFetcher = new FantasyFootballFetcher();

// // restriction row will add the QB here
// const message = "Tom Brady-2021-QB";
// export const RestrictionRow: React.FC<RestrictionRowProps> = ({ restriction, count }) => {
    
//     await gameFetcher.getScore(message);
// }


// playerName: split[0],
//       Year: Number(split[1]),
//       FantPos: split[2]


// const val = await gameFetcher.getScore(message);