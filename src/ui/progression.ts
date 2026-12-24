import {routes} from "./paths";
import type {Game} from "../core/game";
import {SPECIALIZATIONS,getSpec} from "../data/specializations";
import {SHRINE_UPGRADES} from "../data/shrineUpgrades";
import {FUSIONS} from "../data/fusions";
import {sigils} from "./journal";
import {icon} from "./icons";
import {SEAL_MAX,SEALS,getSeal} from "../core/seals";
import {getRealm} from "../data/realms";

export function pendingChoice(g:Game){
 if(g.specOffers.length)return "specPick";
 if(g.specPathOffered && g.spec && !g.specPath)return "pathPick";
 if(g.shrineUpgradeOffers.length && g.phase==="break")return "altarPick";
 if(g.routeOffers.length)return "routePick";
 if(g.sealOffers.length)return "sealPick";
 return "";
}
export function options(g:Game,id:string) {
 const spec=getSpec(g.spec);
 if(id==="specPick")return g.specOffers.flatMap(key=>{
   const s=getSpec(key);
   return s?[{glyph:sigils[SPECIALIZATIONS.indexOf(s)],name:s.name,desc:s.passiveDesc,hint:s.role,tag:s.passiveName}]:[];
 });
 if(id==="pathPick" && spec)return spec.paths.map((path,i)=>({glyph:i?"fast":"shield",name:path.name,desc:path.desc,hint:spec.ultimate.name+" · Dalga 15",tag:spec.name}));
 if(id==="altarPick" && g.shrineUpgradeOffers.length){
   const track=SHRINE_UPGRADES[g.shrineUpgradeOffers[0]];
   return track.paths.map((path,i)=>({glyph:i?"pulse":"crit",name:path.name,desc:path.desc,hint:"Bu sefer boyunca",tag:track.shrineName+" sunağı"}));
 }
 if(id==="sealPick")return g.sealOffers.flatMap(key=>{
   const s=getSeal(key),lv=g.sealLevel(key),realm=getRealm(key);
   return s&&realm?[{glyph:s.glyph,name:s.name,desc:s.desc,hint:"Seviye "+lv+" → "+(lv+1)+" / "+SEAL_MAX,tag:realm.name,color:realm.palette.accent}]:[];
 });
 return [];
}
export function choose(g:Game,id:string,index:number){
 if(id==="routePick")return !!g.routeOffers[index]&&g.pickRoute(g.routeOffers[index].id);
 if(index<0||index>=options(g,id).length)return false;
 if(id==="specPick")return g.pickSpecialization(g.specOffers[index]);
 if(id==="pathPick")return g.pickSpecPath(index?"b":"a");
 if(id==="altarPick")return g.pickShrinePath(g.shrineUpgradeOffers[0],index?"b":"a");
 if(id==="sealPick")return g.pickSeal(g.sealOffers[index]);
 return false;
}
export function choiceView(g:Game,id:string){
 if(id==="routePick")return routes(g);
 const list=options(g,id);
 return '<div class="desc">DALGA '+g.wave+' &nbsp; ◆ &nbsp; '+(id==="sealPick"?"BİR MÜHÜR SEÇ":"BİR YOL SEÇ")+'</div><div class="choices '+(list.length===2?"pair":"")+'">'+list.map((o,i)=>
 '<button class="relic t'+i+'" data-act="evolve'+i+'"'+("color" in o?' style="--rar:'+o.color+'"':"")+'><small>'+o.tag+'</small><div class="crest">'+icon(o.glyph)+'</div><strong>'+o.name+'</strong><span>'+o.desc+'</span><aside>'+o.hint+'</aside><b>'+(i+1)+' · SEÇ</b></button>').join("")+'</div>';
}
export function buildInfo(g:Game){
 const spec=getSpec(g.spec),path=spec?.paths.find(p=>p.id===g.specPath);
 const seals=SEALS.filter(s=>g.sealLevel(s.id));
 return (seals.length?'<div class="owned">'+icon("crown")+'<b>Mühürler</b> '+seals.map(s=>s.name+" "+g.sealLevel(s.id)).join(" · ")+'</div>':'')+
 (spec?'<div class="owned">'+icon("crown")+'<b>'+spec.name+'</b> '+(path?.name??spec.passiveName)+'</div>':'')+
 g.activeFusions.map(id=>FUSIONS.find(f=>f.id===id)).filter(f=>!!f).map(f=>'<div class="owned">'+icon("pulse")+'<b>'+f.name+'</b> '+f.desc+'</div>').join("")+
 g.shrineLevels.map((lv,i)=>{
  const track=SHRINE_UPGRADES[i],path=track.paths.find(p=>p.id===g.shrinePaths[i]);
  return lv?'<div class="owned">'+track.shrineName+' · Sv. '+lv+' '+(path?.name??"")+'</div>':"";
 }).join("");
}
