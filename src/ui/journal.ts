import {icon} from "./icons";
import {SPECIALIZATIONS} from "../data/specializations";
import {ELITE_AFFIXES} from "../data/elites";
import {FUSIONS} from "../data/fusions";
import {SHRINE_UPGRADES} from "../data/shrineUpgrades";
import {BOSS_AI} from "../data/bossAI";
import type {RunSummary} from "../core/analytics";

export const chapters=["Yaratıklar","Bosslar","Uzmanlıklar","Füzyonlar","Sunaklar","Elitler"];
export const sigils=["crit","fast","shield","range","coin","tree"];
export function tabs(n:number){
 return '<div class="chapters">'+chapters.map((name,i)=>'<button data-act="'+(i?'journal'+i:'bestiary')+'" aria-pressed="'+(i===n)+'">'+name+'</button>').join("")+'</div>';
}
export function book(n:number){
 const entry=(glyph:string,title:string,short:string,detail:string,col="var(--accent)")=>
   '<details class="entry" style="--sigil:'+col+'"><summary>'+icon(glyph)+'<div><strong>'+title+'</strong><small>'+short+'</small></div></summary>'+detail+'</details>';
 let body="";
 if(n===1)body=BOSS_AI.map(b=>entry("crown",b.name,b.counterplaySummary,b.phases.map(p=>'<p><b>'+p.phase+'. evre · '+p.skillName+'</b> '+p.counterplayHint+'</p>').join(""))).join("");
 if(n===2)body=SPECIALIZATIONS.map((s,i)=>entry(sigils[i],s.name,s.role,'<p><b>'+s.passiveName+'</b> '+s.passiveDesc+'</p>'+[...s.paths,s.ultimate].map(p=>'<p><b>'+p.name+'</b> '+p.desc+'</p>').join(""))).join("");
 if(n===3)body=FUSIONS.map((f,i)=>entry(sigils[i%6],f.name,f.requirementsDesc,'<p>'+f.desc+'</p>')).join("");
 if(n===4)body=SHRINE_UPGRADES.map((s,i)=>entry(["fast","crit","pulse"][i],s.shrineName,s.paths.map(p=>p.name).join(" · "),s.paths.map(p=>'<p><b>'+p.name+'</b> '+p.desc+'</p>').join(""))).join("");
 if(n===5)body=ELITE_AFFIXES.map(e=>entry("shield",e.name,e.desc,'<p>Elit düşmanların çevresindeki renkli halka bu özelliği gösterir.</p>',e.colorHex)).join("");
 return tabs(n)+'<div class="journal-grid">'+body+'</div>';
}
const names:Record<string,string>={swarm:"Sürü",tank:"Zırhlı Tank",ranged:"Kuşatmacı",dasher:"Atılgan",shielder:"Kalkanlı",splitter:"Bölücü",boss:"Boss",treasure:"Hazine Goblini"};
export const safe=(s:string)=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
export const who=(s:string)=>Object.hasOwn(names,s)?names[s]:safe(s);
export function threatBars(data:Record<string,number>,title:string){
 const rows=Object.entries(data).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]), total=rows.reduce((sum,[,v])=>sum+v,0);
 if(!total)return "";
 return '<section class="threats"><h3>'+title+'</h3>'+rows.slice(0,3).map(([k,v])=>{
   const pct=Math.round(v*100/total);
   return '<div><label>'+who(k)+'</label><i><b style="width:'+pct+'%"></b></i><strong>%'+pct+'</strong></div>';
 }).join("")+'</section>';
}
export function reportCard(r:RunSummary){
 const highlight=SPECIALIZATIONS.find(s=>s.id===r.topCard)??FUSIONS.find(f=>f.id===r.topCard);
 const times = Object.entries(r.bossKillTimes ?? {}).filter(([,s])=>Number.isFinite(s) && s>0);
 return '<div class="analysis-note">'+
 (r.deathCause?'<div>Son darbe · <b>'+who(r.deathCause)+'</b></div>':'')+
 (r.advice?'<p>'+safe(r.advice)+'</p>':'')+
 '<div>Ortalama DPS <b>'+Math.round(r.avgDps)+'</b> · En yüksek <b>'+Math.round(r.peakDps)+'</b></div>'+
 (r.topCard?'<div>Öne çıkan katkı · '+safe(highlight?.name??r.topCard)+'</div>':'')+
 (r.deltaFromPrev?'<div>Önceki tura göre dalga farkı <b>'+signed(r.deltaFromPrev.waveDelta)+'</b> · Kristal <b>'+signed(r.deltaFromPrev.crystalsDelta)+'</b></div>':'')+
 (r.routeHistory??[]).map(o=>'<div class="boss-times">'+safe(o.name)+' · '+(o.success?'+'+Number(o.grantedGold)+' altın · +'+Number(o.grantedCrystals)+' kristal':'Tamamlanamadı')+'</div>').join("")+
 (times.length ? '<div class="boss-times"><strong>Boss yenme süreleri</strong>'+times.map(([name,s])=>'<div>'+safe(name)+' <b>'+s.toFixed(1).replace(".",",")+' sn</b></div>').join("")+'</div>' : '')+
 '</div>'+threatBars(r.last10sDamageBy ?? {},"Son 10 saniyede alınan hasar");
}
function signed(n:number){return n>0?"+"+n:String(n)}
export function history(rows: RunSummary[]){
 return [...rows].reverse().map(r=>'<details class="entry"><summary>'+icon(r.won?"crown":"shield")+'<div><strong>'+ (r.won?"Zafer":"Yenilgi")+' · Dalga '+Number(r.wave)+'</strong><small>'+new Date(r.timestamp).toLocaleString("tr-TR")+' · '+Number(r.kills)+' düşman · '+Number(r.crystals)+' kristal</small></div></summary>'+reportCard(r)+'</details>').join("");
}
