"use strict";
const Landscape = (() => {
  const colors=[
    ["#d5c0ff","#a384ff","#7652db"],["#b7cfff","#81a1f8","#5672c4"],
    ["#b9f1ea","#73cebf","#419688"],["#ffe1bc","#ecb783","#b77c61"],
    ["#f6c9ef","#d899d4","#9b6a9f"],["#fbefb3","#dccb7a","#aa9859"],
    ["#b9edff","#78c2df","#4e92ad"],["#c7c7ff","#9d9de9","#6e6db5"],
    ["#d3eeb4","#a5c986","#749864"],["#ffd2c8","#e8a599","#b97e73"]
  ];
  let canvas,ctx,items=[],group="department",mode="3D",angle=.51,hit=[],select,onMode,active=-1,drag=null,frame=0;
  function init(element,onSelect,modeChange) {
    canvas=element;ctx=canvas.getContext("2d");select=onSelect;onMode=modeChange;
    new ResizeObserver(schedule).observe(canvas.parentElement);
    canvas.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,a:angle,move:false};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener("pointermove",e=>{
      const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
      if(drag&&mode==="3D"&&Math.abs(e.clientX-drag.x)>4){drag.move=true;angle=Math.min(1,Math.max(-.9,drag.a+(e.clientX-drag.x)/200));active=-1;tip();schedule();return;}
      const i=hit.findIndex(area=>ctx.isPointInPath(area,x*canvas.width/rect.width,y*canvas.height/rect.height));
      if(i!==active){active=i;schedule();}
      tip(i,x,y);
    });
    canvas.addEventListener("pointerleave",()=>{active=-1;tip();schedule();});
    canvas.addEventListener("pointercancel",()=>{drag=null;});
    canvas.addEventListener("pointerup",e=>{
      if(drag&&!drag.move&&Math.abs(e.clientY-drag.y)<5){
        const r=canvas.getBoundingClientRect(),i=hit.findIndex(area=>ctx.isPointInPath(area,(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height));
        if(i>=0)select(group,items[i][0]);
      }drag=null;
    });
    canvas.addEventListener("keydown",e=>{
      if(mode==="3D"&&["ArrowLeft","ArrowRight","Home"].includes(e.key)){e.preventDefault();angle=e.key==="Home"?.51:Math.max(-.9,Math.min(1,angle+(e.key==="ArrowRight"?.1:-.1)));schedule();}
    });
    document.getElementById("chart-mode").onclick=()=>{mode=mode==="3D"?"2D":"3D";onMode(mode);active=-1;tip();schedule();};
  }
  function tip(i=-1,x=0,y=0){const el=document.getElementById("plot-tooltip");el.hidden=i<0;if(i<0)return;el.textContent=(items[i][0]||"Unspecified")+" · "+items[i][1]+" students";el.style.left=Math.max(4,Math.min(x+10,canvas.clientWidth-el.offsetWidth-5))+"px";el.style.top=Math.max(2,Math.min(y-31,canvas.clientHeight-el.offsetHeight-2))+"px";}
  function update(rows,key){
    group=key;const counts=new Map();for(const r of rows)counts.set(r[key],(counts.get(r[key])||0)+1);
    const all=[...counts].sort((a,b)=>key==="department"?b[1]-a[1]||Data.compare(a[0],b[0]):Data.compare(a[0],b[0]));
    items=all.slice(0,10);active=-1;tip();
    document.getElementById("chart-caption").textContent=(all.length>10?"Top 10 groups":"Student distribution")+" by "+(key==="year"?"academic year":key);
    document.getElementById("chart-text").textContent=items.map(([k,v])=>(k||"Unspecified")+": "+v).join(", ");schedule();
  }
  function schedule(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;draw();});}
  function draw(){
    if(!ctx)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
    if(!w||!h)return;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    hit=[];const flat=mode==="2D", n=items.length, max=Math.max(1,...items.map(i=>i[1]));
    const margin=w<430?20:40,usable=w-margin*2,step=usable/Math.max(1,n),depth=Math.min(46,step*.47),bar=Math.min(71,step*.60);
    const rise=flat?0:Math.sin(angle)*.115, zShift=flat?0:Math.sin(angle)*.73, zRise=flat?0:Math.cos(angle)*.52;
    const base=h-33-Math.abs(rise)*usable/2-depth*zRise/2;
    const P=(x,z,y=0)=>[w/2+x+z*zShift,base-x*rise-z*zRise-y];
    const path=pts=>{const p=new Path2D();pts.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p;};
    const face=(pts,fill,stroke)=>{const p=path(pts);ctx.fillStyle=fill;ctx.fill(p);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.7;ctx.stroke(p);}return p;};
    function line(a,b,c){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=c;ctx.lineWidth=.7;ctx.stroke();}
    if(!flat){
      for(let z=-66;z<560;z+=23){const opacity=.11*Math.max(0,1-Math.abs(z)/400);line(P(-w,z),P(w,z),"rgba(188,175,228,"+opacity+")");}
      for(let x=-w;x<w;x+=32){const a=P(x,-65),b=P(x,470);let g=ctx.createLinearGradient(...a,...b);g.addColorStop(0,"#b8a9f407");g.addColorStop(.2,"#b8a9f425");g.addColorStop(1,"#b8a9f400");line(a,b,g);}
    }else for(let i=0;i<=4;i++)line([margin,base-i*(h-65)/4],[w-margin,base-i*(h-65)/4],"#dfd3ff24");
    if(!n){ctx.fillStyle="#d4cbe7";ctx.font="14px system-ui";ctx.textAlign="center";ctx.fillText("No matching students",w/2,h*.5);return;}
    const maxHeight=Math.max(45,h-87-Math.abs(rise)*usable*.28);
    items.forEach(([label,value],i)=>{
      const x=-usable/2+step*(i+.5),height=maxHeight*value/max;
      const [top,front,side]=colors[i%colors.length];const dz=flat?0:depth/2;
      const a=y=>P(x-bar/2,-dz,y),b=y=>P(x+bar/2,-dz,y),c=y=>P(x+bar/2,dz,y),d=y=>P(x-bar/2,dz,y);
      if(!flat){
        const [bx,by]=P(x,0);ctx.save();ctx.translate(bx,by);ctx.scale(1,.29);let glow=ctx.createRadialGradient(0,0,4,0,0,bar*.95);glow.addColorStop(0,front+"60");glow.addColorStop(1,front+"00");ctx.fillStyle=glow;ctx.fillRect(-bar,-bar,2*bar,2*bar);ctx.restore();
        face([a(0),b(0),c(0),d(0)],side+"65",top+"55");
      }
      const levels=flat?1:Math.max(1,Math.round(height/11)),piece=height/levels;
      const outer=new Path2D();
      for(let j=0;j<levels;j++){
        const low=j*piece, high=(j+1)*piece, gap=flat?0:Math.min(1.2,piece*.12);
        if(!flat){const v=zShift>=0?[b(low+gap),c(low+gap),c(high),b(high)]:[a(low+gap),d(low+gap),d(high),a(high)];
          outer.addPath(face(v,side,top+"70"));}
        let grad=ctx.createLinearGradient(...a(low),...b(high));grad.addColorStop(0,side);grad.addColorStop(.85,front);grad.addColorStop(1,top);
        outer.addPath(face([a(low+gap),b(low+gap),b(high),a(high)],grad,flat?null:top+"65"));
        if(!flat){const rim=j===levels-1?top:front;outer.addPath(face([a(high),b(high),c(high),d(high)],rim,j===levels-1?"#ffffffaf":top+"90"));}
      }
      hit.push(outer);
      const labelSize=w<460?(n>7?8:10):12;
      let display=label||"Unspecified";
      ctx.font="550 "+labelSize+"px system-ui";ctx.textAlign="center";ctx.fillStyle="#e5e1ef";
      const labelPos=P(x,-dz);while(display.length>2&&ctx.measureText(display).width>step-4)display=display.slice(0,-2)+"…";
      ctx.fillText(display,labelPos[0],labelPos[1]+19);
      const valuePos=P(x,0,height);ctx.font="650 "+(w<460?12:14)+"px system-ui";ctx.fillStyle=i===active?"#fff":top;ctx.fillText(String(value),valuePos[0],valuePos[1]-dz*zRise-8);
    });
  }
  return {init,update,schedule};
})();
