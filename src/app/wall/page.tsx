import dynamic from "next/dynamic";
import { ConfigurationRequired } from "@/components/configuration-required";
import { demoModeEnabled, isSupabaseConfigured } from "@/lib/env";
const ArtWall=dynamic(()=>import("@/components/wall/art-wall").then(m=>m.ArtWall),{loading:()=> <div className="wall-loading">Preparing 4,096 × 4,096 drawing surface…</div>});
export const metadata={title:"Collaborative Art Wall"};
export default function WallPage(){if(!demoModeEnabled)return <ConfigurationRequired feature={isSupabaseConfigured?"production art-wall adapter (not implemented)":"the collaborative wall"}/>;return <><div className="demo-ribbon">Demo wall · marks stay in this browser session</div><ArtWall/></>}
