import {DataFetcher} from '@/lib/types'
import {getStarResult, type StarResult} from "@/api/dwts"
import {getFantasyFootballResult, FantasyFootballRequest } from "@/api/customScraper"
export class DWTSFetcher extends DataFetcher {
  
  async getScore(uniqueIdentifer:string):Promise<number>  {
    const starRes = await getStarResult(uniqueIdentifer);
    console.log("Getting this thing")
    console.log(starRes)
    return starRes.total_score;
  }
}

export class FantasyFootballFetcher extends DataFetcher{
  
  //pretty ghetto to use 2 identifers in 1 i think but whatever
  // uniqueIdentifer is year-playerName
  async getScore(uniqueIdentifer:string):Promise<number>{
    // split identifer on -
    //
    const split = uniqueIdentifer.split("-")
    console.log("Split thing", split)
    if (split.length != 3){
      // error
      return -1;
    }

    // todo if second part is not numeric throw error

    const footballReq: FantasyFootballRequest = {
      playerName: split[0],
      Year: Number(split[1]),
      FantPos: split[2]
    }
    const res = await getFantasyFootballResult(footballReq);
    console.log("Football req")
    console.log(footballReq)
    console.log(res)
    if (res.length == 0){
      return 0;
    }

    return res[0].FantPt; 

  };
}

