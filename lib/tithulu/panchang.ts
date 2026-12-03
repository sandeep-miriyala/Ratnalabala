// తిథి లెక్కల engine — వాజసనేయీ సంధ్యావందనం పంచాంగం (PanchangaCard) నుంచి తీసుకున్న సూత్రాలు.
// సూర్య, చంద్ర స్థానాలు (Meeus), లాహిరీ అయనాంశ, సూర్యోదయం, అమావాస్యలు, అమాంత మాసం (అధిక / నిజ).
// ఏ సంవత్సరానికైనా పని చేస్తుంది. లెక్కలన్నీ ఈ పరికరంలోనే — server కి ఏమీ వెళ్ళదు.

const MASA_TE = ["చైత్ర","వైశాఖ","జ్యేష్ఠ","ఆషాఢ","శ్రావణ","భాద్రపద","ఆశ్వయుజ","కార్తీక","మార్గశిర","పుష్య","మాఘ","ఫాల్గుణ"];

const toRad  = (d: number) => d * Math.PI / 180;
const mod360 = (x: number) => ((x % 360) + 360) % 360;

/** Julian Day (UTC క్షణం) */
function julianDay(dt: Date): number {
  return dt.getTime()/86400000+2440587.5;
}

function sunLon(jd: number): number {
  const T=(jd-2451545)/36525;
  const L0=mod360(280.46646+36000.76983*T);
  const M=mod360(357.52911+35999.05029*T), Mr=toRad(M);
  return mod360(L0+(1.914602-0.004817*T)*Math.sin(Mr)+0.019993*Math.sin(2*Mr)+0.000289*Math.sin(3*Mr));
}
function moonLon(jd: number): number {
  const T=(jd-2451545)/36525,T2=T*T,T3=T2*T,T4=T3*T;
  const Lp=mod360(218.3164477+481267.88123421*T-0.0015786*T2+T3/538841-T4/65194000);
  const D=mod360(297.8501921+445267.1114034*T-0.0018819*T2+T3/545868-T4/113065000);
  const M=mod360(357.5291092+35999.0502909*T-0.0001536*T2+T3/24490000);
  const Mp=mod360(134.9633964+477198.8675055*T+0.0087414*T2+T3/69699-T4/14712000);
  const F=mod360(93.2720950+483202.0175233*T-0.0036539*T2-T3/3526000+T4/863310000);
  const A1=mod360(119.75+131.849*T),A2=mod360(53.09+479264.290*T);
  const E=1-0.002516*T-0.0000074*T2,E2=E*E,r=toRad;
  const terms:number[][]=[
    [0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],
    [0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],
    [2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],
    [0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],
    [4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],
    [2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],
    [2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],
    [2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],
    [0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],
    [2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],
    [2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],
    [2,1,-2,0,691],[2,-1,0,-2,-596],[4,0,1,0,549],[0,0,4,0,537],
    [4,-1,0,0,520],[1,0,-2,0,-487],
  ];
  let SL=0;
  for(const[dD,dM,dMp,dF,c] of terms){
    let cc=c;
    if(Math.abs(dM)===1)cc*=E; else if(Math.abs(dM)===2)cc*=E2;
    SL+=cc*Math.sin(r(dD*D+dM*M+dMp*Mp+dF*F));
  }
  SL+=3958*Math.sin(r(A1))+1962*Math.sin(r(Lp-F))+318*Math.sin(r(A2));
  return mod360(Lp+SL/1000000);
}

/** లాహిరీ అయనాంశ */
function ayanamsa(jd: number): number {
  const T=(jd-2451545)/36525;
  return 23.85306+1.39722*T+0.00018*T*T;
}

const tithiNo=(jd:number)=>{const ay=ayanamsa(jd);return Math.floor(mod360((moonLon(jd)-ay)-(sunLon(jd)-ay))/12);};

/** ఆ క్షణంలో నడుస్తున్న తిథి (0–29: 0–14 శుక్ల, 15–29 కృష్ణ) */
export function tithiAtTime(dt: Date) {
  return { tIdx: tithiNo(julianDay(dt)) };
}

// ── అమావాస్యలు: అడిగిన తేదీ చుట్టూ ఉన్నవి లెక్కించి, 29 రోజుల గుంపులుగా గుర్తుంచుకుంటాం ──
const _nmWindows=new Map<number,number[]>();
function scanNewMoons(startJD:number,endJD:number):number[]{
  const list:number[]=[];
  let prev=mod360(moonLon(startJD)-sunLon(startJD));
  for(let jd=startJD+1;jd<endJD;jd+=1){
    const diff=mod360(moonLon(jd)-sunLon(jd));
    if(prev>300&&diff<60){
      let lo=jd-1,hi=jd;
      for(let i=0;i<50;i++){
        const mid=(lo+hi)/2;
        if(mod360(moonLon(mid)-sunLon(mid))>180)lo=mid;else hi=mid;
      }
      list.push((lo+hi)/2);
    }
    prev=diff;
  }
  return list;
}
function newMoonsNear(jd:number):number[]{
  const key=Math.floor(jd/29);
  const hit=_nmWindows.get(key);
  if(hit)return hit;
  const list=scanNewMoons(key*29-70,key*29+69);
  if(_nmWindows.size>400)_nmWindows.clear();
  _nmWindows.set(key,list);
  return list;
}
function rashiAt(jd: number): number {
  return Math.floor(mod360(sunLon(jd)-ayanamsa(jd))/30)%12;
}

// ── అమాంత మాసం: సంక్రాంతి లేని మాసం అధికం (పేరు తర్వాతి మాసానిది), దాని తర్వాతిది నిజం ──
function masaLabel(dt: Date): string {
  const jd=julianDay(new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),12,0,0));
  const nms=newMoonsNear(jd);
  for(let i=1;i<nms.length;i++){
    if(jd>nms[i-1]&&jd<=nms[i]){
      const r0=rashiAt(nms[i-1]),r1=rashiAt(nms[i]);
      if(r0===r1)return`అధిక ${MASA_TE[(r1+1)%12]}`;
      const prevAdhika=i>=2&&rashiAt(nms[i-2])===r0;
      return prevAdhika?`నిజ ${MASA_TE[r1]}`:MASA_TE[r1];
    }
  }
  return MASA_TE[rashiAt(jd)];
}

// ── సూర్యోదయం / సూర్యాస్తమయం (స్థానిక గంటల్లో) — డిఫాల్ట్ హైదరాబాద్ ──
function getSunriseSunset(dt: Date,userLat=17.385,userLon=78.486):{sr:number;ss:number}{
  const tz=-dt.getTimezoneOffset()/60;
  const noon=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),12,0,0);
  const jd=julianDay(noon),n=jd-2451545.0;
  const L=mod360(280.46+0.9856474*n),g=mod360(357.528+0.9856003*n);
  const lam=mod360(L+1.915*Math.sin(toRad(g))+0.020*Math.sin(toRad(2*g)));
  const eps=23.439-0.0000004*n;
  const RA=Math.atan2(Math.cos(toRad(eps))*Math.sin(toRad(lam)),Math.cos(toRad(lam)))*180/Math.PI;
  const dec=Math.asin(Math.sin(toRad(eps))*Math.sin(toRad(lam)))*180/Math.PI;
  // FIX: wrap L−RA to ±180° (Sept→March it came out ≈360°, i.e. 24 h, so sunrise moved to the previous day)
  const eot=(((L-RA+540)%360)-180)*4;
  const ha=Math.acos((Math.sin(toRad(-0.833))-Math.sin(toRad(userLat))*Math.sin(toRad(dec)))/(Math.cos(toRad(userLat))*Math.cos(toRad(dec))))*180/Math.PI;
  const noon2=12-eot/60-(userLon-tz*15)/15;
  return{sr:noon2-ha/15,ss:noon2+ha/15};
}

/** ఆ రోజు సూర్యోదయం, సూర్యాస్తమయం (గంటల్లో), సూర్యోదయ తిథి, మాసం */
export function calcForDate(dt:Date,userLat?:number,userLon?:number){
  const{sr,ss}=getSunriseSunset(dt,userLat,userLon);
  const srDt=new Date(new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()).getTime()+sr*3600000);
  return{srH:sr,ssH:ss,tIdx:tithiNo(julianDay(srDt)),masa:masaLabel(dt)};
}
