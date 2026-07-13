import { ChatRoom } from "@/components/chat/chat-room";
import { ConfigurationRequired } from "@/components/configuration-required";
import { demoModeEnabled, isSupabaseConfigured } from "@/lib/env";
export const metadata={title:"Community Chat"};
export default function ChatPage(){if(!demoModeEnabled)return <ConfigurationRequired feature={isSupabaseConfigured?"production chat adapter (not implemented)":"community chat"}/>;return <><div className="demo-ribbon">Demo chat · interactions stay in this browser session</div><ChatRoom/></>}
