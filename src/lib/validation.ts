import { z } from "zod";

export const messageSchema = z.object({ body: z.string().trim().min(1).max(1000), roomId: z.string().uuid().or(z.string().min(1)), parentId: z.string().uuid().nullable().optional() });
export const safeUrl = (value: string) => { try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.toString() : null; } catch { return null; } };
export type Point = { x: number; y: number; pressure?: number };
export const pointSchema = z.object({ x: z.number().finite().min(0).max(4096), y: z.number().finite().min(0).max(4096), pressure: z.number().min(0).max(1).optional() });
export const strokeSchema = z.object({ id: z.string(), tool: z.enum(["pencil","ink","marker","highlighter","spray","neon","calligraphy","pixel","watercolor","eraser","line","arrow","rectangle","ellipse"]), color: z.string().regex(/^#[0-9a-f]{6}$/i), width: z.number().min(1).max(200), opacity: z.number().min(.05).max(1), points: z.array(pointSchema).min(1).max(4000) });
export function boundingBox(points: Point[]) { const xs=points.map(p=>p.x), ys=points.map(p=>p.y); return { x:Math.min(...xs), y:Math.min(...ys), width:Math.max(...xs)-Math.min(...xs), height:Math.max(...ys)-Math.min(...ys) }; }
export function simplifyPoints(points: Point[], tolerance=1.5) { if(points.length<3)return points; return points.filter((p,i,a)=>i===0||i===a.length-1||Math.hypot(p.x-a[i-1].x,p.y-a[i-1].y)>=tolerance); }
export function screenContent(body:string){ const flags:string[]=[]; if(/\b(buy|sell|price|ship|cashapp|venmo)\b.{0,24}\b(weed|cannabis|seed|clone|oz|gram)\b/i.test(body))flags.push("probable-commercial-offer"); if(/https?:\/\/\S+/gi.test(body)&&body.match(/https?:\/\/\S+/gi)!.length>3)flags.push("link-spam"); if(/\b\d{3}[-. ]?\d{3}[-. ]?\d{4}\b/.test(body))flags.push("possible-personal-information"); return flags; }
