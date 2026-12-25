import { Texture } from "pixi.js";
import ruins from "./art/ruins.webp";
import court from "./art/court.webp";
import { handheld,level,settings } from "../themes/options";
import type {Theme} from "../themes/theme";

type Layer={sprite:(tex:Texture,x:number,y:number,w:number,h?:number,angle?:number,tint?:number,alpha?:number,add?:boolean)=>unknown};
const magicColor:Record<string,number>={polar_storm:0x85eaff,inferno_plague:0xff7538,godspear:0xffef9c,bullet_tempest:0x99aaff,mirror_citadel:0x56ffcb,supernova:0xd799ff,crimson_harvest:0xff4779,eternal_echo:0x73e1ff,golden_apocalypse:0xffca42,soul_legion:0xb68eff};
const still=matchMedia("(prefers-reduced-motion: reduce)");
const tau=2*Math.PI;
function dial(){
 const canvas=document.createElement("canvas");
 const size=handheld?512:1024;
 canvas.width=canvas.height=size;
 const c=canvas.getContext("2d",{willReadFrequently:handheld})!;
 c.scale(size/1024,size/1024);
 c.translate(512,512);
 c.strokeStyle=c.fillStyle="white";
 for(const r of [403,416,465,470]){
   c.lineWidth=r===465?2.4:1.35;
   c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
 }
 for(let i=0;i<120;i++){
   c.save();c.rotate(i*tau/120);
   c.lineWidth=i%5===0?3:1.4;
   c.beginPath();c.moveTo(0,470);c.lineTo(0,i%5===0?486:476);c.stroke();
   if(i%10===0){
     c.beginPath();c.moveTo(0,392);c.lineTo(12,441);c.lineTo(0,503);c.lineTo(-12,441);c.closePath();c.stroke();
     c.beginPath();c.moveTo(0,426);c.lineTo(6,440);c.lineTo(0,458);c.lineTo(-6,440);c.fill();
   } else if(i%2===0) {
     c.translate(0,441);c.lineWidth=2.5;
     c.beginPath();c.moveTo(-7,-7);c.lineTo(0,i%3?7:0);c.lineTo(7,-7);
     c.moveTo(0,-11);c.lineTo(0,11);
     if(i%4===0){c.moveTo(-8,5);c.lineTo(8,5)}
     c.stroke();
   }
   c.restore();
 }
 return Texture.from(canvas,true);
}
let circle:Texture|undefined;
const loaded=new Map<string,Texture>();
function painting(src:string){
 const im=new Image();im.src=src;
 void im.decode().then(()=>loaded.set(src,Texture.from(im,true))).catch(()=>{});
}
import guard from "./art/scout.webp";
import tank from "./art/tank.webp";
for(const url of [guard,tank])painting(url);
export const troopArt=(kind:0|1)=>loaded.get(kind?tank:guard);
export class Sanctum {
  previous=-1;
  evolvedAt=-10;
  constructor(private theme:Theme){
    if(theme.id==="obsidian_arcane")for(const src of [ruins,court])if(!loaded.has(src))painting(src);
    circle??=dial();
  }
  draw(layer:Layer,art:Record<string,Texture>,w:number,h:number,x:number,y:number,z:number,time:number,menu:boolean,stage:number,stress:boolean){
    const v=this.theme.vfx,id=this.theme.id;
    const a=parseInt(v.accent.slice(1),16),p=parseInt(v.primary.slice(1),16);
    const calm=settings.comfort||still.matches||id==="ancient_ink";
    const t=calm?0:time;
    const bg=id==="obsidian_arcane"&&loaded.get(menu?ruins:court);
    const cx=(w*.5-x)/z,cy=(h*.5-y)/z;
    if(bg){
      const width=Math.max(w,h*bg.width/bg.height),height=width*bg.height/bg.width;
      const pan=menu?(width-w)*.205:0;
      layer.sprite(bg,cx-pan/z,cy,width/z,height/z,0,menu?0xf5f3ff:0xd7d2ec,calm?.56:menu?.93:.9);
    }
    if(menu){
      layer.sprite(art.flare,0,0,303,303,0,p,calm?.13:.45,true);
      layer.sprite(circle!,0,0,241,241,t*.046,a,calm?.42:.84,true);
      layer.sprite(circle!,0,0,265,265,-t*.024,a,.27,true);
    }else{
      if(this.previous>=0&&stage>this.previous)this.evolvedAt=time;
      this.previous=stage;
      const u=(time-this.evolvedAt)/1.1;
      if(u>=0&&u<1&&!calm){
        const size=105+220*(1-(1-u)**3);
        layer.sprite(circle!,0,0,size,size,u*.42,a,(1-u)*.85,true);
      }
      if(stage>0){
        const size=155+stage*16;
        layer.sprite(circle!,0,0,size,size,t*.10,p,calm?.24:.46,true);
        for(let i=0;i<stage*2;i++){
          const angle=i*Math.PI/stage-t*.35,r=size*.46;
          layer.sprite(art.shard,Math.cos(angle)*r,Math.sin(angle)*r,10,23,angle+Math.PI/2,a,.9,true);
        }
      }
    }
    if(stress||calm)return;
    const snow=id==="winter",neon=id==="neon_core",leaf=id==="grove",brass=id==="brass";
    const n=Math.floor((menu?52:36)*level("density"));
    for(let i=0;i<n;i++){
      const side=(i%2?1:-1),speed= .025+(i%7)*.006;
      const yy=(i*.618+t*speed)%1;
      const xx=side*(.34+.15*((i*.324)%1))+.016*Math.sin(t+i);
      const px=cx+xx*w/z,py=cy+(snow||leaf?yy-.5:.5-yy)*h/z;
      const span=(menu?1.2:2.2)+(i%4)*.55,col=snow?0xddefff:i%3?a:p;
      layer.sprite(neon?Texture.WHITE:art.shard,px,py,neon?span*4:span,neon?1.5:span*(leaf?3:1.7),neon?0:t*.86+i,col,.85*Math.sin(yy*Math.PI),true);
      if(i%3===0)layer.sprite(art.flare,px,py,span*9,span*9,0,col,.28*Math.sin(yy*Math.PI),true);
    }
    if(!menu && (brass||bg)){
      for(const side of [-1,1])for(const dir of [-1,1]){
        const pr=brass?155:100+8*Math.sin(t*9+dir);
        layer.sprite(brass?circle!:art.flare,side*.36*Math.max(w,h*1.777)/z,dir*.264*Math.max(h,w/1.777)/z,pr,pr,side*dir*t*.12,brass?a:0xff9530,.31,true);
      }
    }
  }
  magic(layer:Layer,art:Record<string,Texture>,x:number,y:number,size:number,u:number,key:string){
    const tint=magicColor[key]??parseInt(this.theme.vfx.accent.slice(1),16);
    const d=size*(1-Math.pow(1-u,4)),opacity=1-u;
    const rays=key==="godspear"?1:key==="polar_storm"?6:key==="bullet_tempest"?12:8;
    layer.sprite(circle!,x,y,d,d,-u*.85,tint,opacity*.84,true);
    layer.sprite(art.flare,x,y,d,d,0,tint,opacity*.36,true);
    for(let j=0;j<rays;j++){
      const a=tau*j/rays+u*.52, r=d*(key==="supernova"?u:.43);
      layer.sprite(art.shard,x+Math.cos(a)*r,y+Math.sin(a)*r,d*.035,d*(rays===1?1.3:.18),a+Math.PI*.5,tint,opacity,true);
    }
  }
  portal(base:Layer,x:number,y:number,age:number,color:number){
    if(age>1.3||still.matches||settings.comfort)return;
    const k=age/1.3;
    const d=65+135*Math.sin(k*1.85);
    base.sprite(circle!,x,y,d,d,k*1.8,color,1-k*k,true);
    base.sprite(circle!,x,y,d*.79,d*.79,-k*1.8,0xffe8ad,.7*(1-k),true);
  }
}
