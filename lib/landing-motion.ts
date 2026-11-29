export const LANDING_LINES = [
 {en:'They say each of us is an island.',zh:'很多人说一个人就是一座孤岛，'},
 {en:'An endless sea is what connects us.',zh:'连接起我们的是一望无际的海，'},
 {en:'Come ashore, and step into my world.',zh:'那么现在请你来我的地盘看看吧～'},
] as const;

export const LANDING_ROUTE_DURATIONS = [31,43] as const;
export const LANDING_ROUTE_PERIOD = 74;
const TAU=Math.PI*2;

function journey(seconds:number){
 const cycle=((seconds%LANDING_ROUTE_PERIOD)+LANDING_ROUTE_PERIOD)%LANDING_ROUTE_PERIOD;
 const route=cycle<31?0:1;
 const duration=LANDING_ROUTE_DURATIONS[route],p=(route?cycle-31:cycle)/duration;
 // The periodic clock passes through the origin at nonzero speed on both routes.
 const tangent=duration/TAU*Math.sin(TAU*p);
 const nearOrigin=duration*Math.min(p,1-p);
 const curlEnvelope=Math.exp(-nearOrigin*nearOrigin/12.5);
 const arc=Math.sin(Math.PI*p)**2;
 // Open out early, without a separate straight departure segment.
 const open=arc/(.28+.72*arc);
 return{route,duration,p,tangent,curlEnvelope,arc,open};
}

export function landingMotion(seconds:number,line:number,roomX:number,verticalRoom:number){
 const j=journey(seconds),{route,p,tangent,curlEnvelope,open,arc}=j;
 const direction=route?[.18,-.23,.21]:[-.22,.20,-.17];
 const phase=line*1.83;
 const bend=Math.sin(TAU*p)*arc;
 const x=roomX*(direction[line]*open+(route?-.09:.08)*bend);
 const vertical=line===0?-1:line===2?1:0;
 const y=verticalRoom*(vertical*.70*open+Math.sin(TAU*p+line*.8)*arc*.12);
 const flutterY=verticalRoom*.17*(Math.sin(tangent*2.81+phase+.7)-Math.sin(phase+.7))*curlEnvelope;
 return{x,y:y+flutterY,spread:roomX*.88*open,ripple:Math.min(9,verticalRoom*.39)*open,route,progress:p};
}

// Full per-word displacement: ordered expansion plus sub-glyph curls. Individual
// words immediately move in different directions without exchanging positions.
export function landingWordMotion(seconds:number,line:number,index:number,count:number,chinese:boolean,roomX:number,verticalRoom:number){
 const {route,p,tangent,curlEnvelope,arc}=journey(seconds);
 const m=landingMotion(seconds,line,roomX,verticalRoom);
 const rank=count<2?0:index/(count-1)-.5;
 const phase=line*1.87+(chinese?.41:0);
 // Spatial derivative >= 0.59, including the fast initial ripple.
 const curl=Math.sin(tangent*2.7+phase)-Math.sin(phase);
 const rankWarp=rank+.032*Math.sin(rank*TAU+phase)*curl*curlEnvelope;
 const wordPhase=index*1.79+line*2.1+(chinese?.61:0);
 // The tiny x curls begin independently and stay below a quarter glyph.
 const microX=(Math.sin(tangent*3.7+wordPhase)-Math.sin(wordPhase))*(chinese?.65:1.6)*curlEnvelope;
 const x=m.x+rankWarp*m.spread+microX;
 const nearCurl=((Math.sin(tangent*3.5+wordPhase)-Math.sin(wordPhase))*.7
   +(Math.sin(tangent*6.7+wordPhase*.73)-Math.sin(wordPhase*.73))*.3
   +(route?-.22:.24)*(1-Math.cos(tangent*2.1))*Math.sin(wordPhase+.3))*.6;
 const languageScale=chinese?.56:1;
 // Fine bends peak at the origin; away from it only a slow broad drift remains.
 const y=m.y+languageScale*(nearCurl*Math.min(7,verticalRoom*.29)*curlEnvelope
   +Math.sin(wordPhase+TAU*p*(route?2:1))*m.ripple*.55
   +Math.sin(wordPhase*.57-TAU*p)*arc*verticalRoom*.07);
 const rotate=languageScale*(nearCurl*1.3*curlEnvelope+Math.sin(wordPhase+TAU*p)*arc*.65);
 return{x,y,rotate};
}

export function landingWaterline(x:number,seconds:number,height:number){
 return height*(.315+.032*Math.sin(x*Math.PI*2*1.15+seconds*.115)+.018*Math.sin(x*13.5-seconds*.17)+.0055*Math.sin(x*31+seconds*.28));
}
