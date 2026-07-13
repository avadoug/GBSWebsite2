export type DemoMessage={id:string;room:string;author:string;handle:string;body:string;time:string;reactions:Record<string,number>;replyTo?:string;mine?:boolean;status?:"sent"|"sending"};
export const demoMessages:DemoMessage[]=[
 {id:"m1",room:"garden",author:"Moss",handle:"@mossnotes",body:"Week six journal is up. The useful part was logging the environment change before making any other adjustment.",time:"10:14",reactions:{"🌱":4,"📝":2}},
 {id:"m2",room:"garden",author:"Sol",handle:"@solselects",body:"That single-variable discipline makes the notes much easier to learn from.",time:"10:18",reactions:{"💡":3},replyTo:"m1"},
 {id:"m3",room:"garden",author:"Kite",handle:"@kiteworks",body:"Reminder: observations are welcome; offers, sourcing, and trades are not. Keep the room useful.",time:"10:22",reactions:{"✦":6}},
];
export const demoMembers=["Moss","Sol","Kite","You"];
