"use strict";
// Standard PDF text stays searchable. Browser-rendered glyph runs preserve names in other scripts.
const StudentPDF = (() => {
  const enc=new TextEncoder();
  const ascii=s=>enc.encode(s);
  const palette={ink:[.13,.15,.22],muted:[.34,.38,.46],purple:[.40,.27,.78],white:[1,1,1],line:[.86,.87,.91],fill:[.95,.94,.98],stripe:[.974,.976,.99]};
  async function create({rows,columns,title,criteria,groupBy,source}){
    const landscape=columns.length>4,W=landscape?841.89:595.28,H=landscape?595.28:841.89,M=32,inner=W-2*M;
    const cv=document.createElement("canvas"),measure=cv.getContext("2d");
    const objects=[null],allocate=()=>{objects.push(null);return objects.length-1;},set=(id,s)=>objects[id]=Array.isArray(s)?s:[ascii(s)];
    const catalog=allocate(),pages=allocate(),regular=allocate(),bold=allocate();
    set(regular,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    set(bold,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    const pageIds=[],images=new Map();let ops=[],pageImages=new Set(),y=0,currentGroup="";
    const f=n=>Number(n.toFixed(2)).toString(),color=name=>palette[name].map(f).join(" ");
    function rect(x,top,w,h,fill){ops.push(color(fill)+" rg "+[x,H-top-h,w,h].map(f).join(" ")+" re f");}
    const weight={name:1.28,roll:1,department:.83,year:.76,section:.55,email:1.85,mobile:1.02};
    const weights=columns.map(k=>weight[k]),sum=weights.reduce((a,b)=>a+b,0),width=weights.map(v=>inner*v/sum);
    const positions=width.map((v,i)=>M+width.slice(0,i).reduce((a,b)=>a+b,0));
    function font(size,isBold){return (isBold?"bold ":"")+size+"px Arial, sans-serif";}
    function wrap(value,max,size,isBold=false){
      measure.font=font(size,isBold);const lines=[];
      for(const part of String(value).split(/\r?\n/)){
        let line="";for(const word of part.trim().split(/\s+/)){
          if(line&&measure.measureText(line+" "+word).width<=max){line+=" "+word;continue;}
          if(line){lines.push(line);line="";}
          for(const ch of word){if(line&&measure.measureText(line+ch).width>max){lines.push(line);line="";}line+=ch;}
        }lines.push(line);
      }return lines;
    }
    function glyphImage(s,size,isBold,tone){
      const key=JSON.stringify([s,size,isBold,tone]);if(images.has(key))return images.get(key);
      measure.font=font(size,isBold);const width=Math.ceil(measure.measureText(s).width+3),height=Math.ceil(size*1.8),scale=3;
      const c=document.createElement("canvas");c.width=width*scale;c.height=height*scale;const g=c.getContext("2d");
      g.scale(scale,scale);g.fillStyle="#fff";g.fillRect(0,0,width,height);g.font=font(size,isBold);g.fillStyle="rgb("+palette[tone].map(n=>Math.round(n*255)).join(",")+")";g.fillText(s,0,size*1.22);
      const data=Uint8Array.from(atob(c.toDataURL("image/jpeg",.94).split(",")[1]),ch=>ch.charCodeAt(0)),id=allocate();
      set(id,[ascii("<< /Type /XObject /Subtype /Image /Width "+c.width+" /Height "+c.height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+data.length+" >>\nstream\n"),data,ascii("\nendstream")]);
      const img={id,width,height};images.set(key,img);return img;
    }
    function txt(s,x,baseline,size=10,isBold=false,tone="ink"){
      s=String(s);if(!s)return;
      if(/[^\x20-\x7e]/.test(s)){
        const im=glyphImage(s,size,isBold,tone);pageImages.add(im.id);
        ops.push("q "+[im.width,0,0,im.height,x,H-baseline+size*1.22-im.height].map(f).join(" ")+" cm /I"+im.id+" Do Q");return;
      }
      const literal=s.replace(/([()\\])/g,"\\$1");
      ops.push("BT "+color(tone)+" rg /"+(isBold?"B":"R")+" "+size+" Tf 1 0 0 1 "+f(x)+" "+f(H-baseline)+" Tm ("+literal+") Tj ET");
    }
    function openPage(){
      ops=[];pageImages=new Set();y=29;
      txt("COHORT ATLAS",M,y,9,true,"purple");y+=25;
      for(const line of wrap(title,inner,18,true)){txt(line,M,y,18,true);y+=21;}
      for(const line of wrap(criteria,inner,9)){txt(line,M,y,9,false,"muted");y+=12;}
      const sourceLine=source+"  |  "+rows.length+" matching "+(rows.length===1?"record":"records");
      for(const line of wrap(sourceLine,inner,9)){txt(line,M,y,9,false,"muted");y+=12;}
      if(groupBy){for(const line of wrap(Data.fields[groupBy]+" - "+currentGroup,inner,11,true)){txt(line,M,y+4,11,true);y+=15;}}
      y+=4;
      const heads=columns.map((k,i)=>wrap(Data.fields[k],width[i]-12,9,true)),hh=Math.max(...heads.map(a=>a.length))*11+11;
      rect(M,y,inner,hh,"fill");heads.forEach((lines,i)=>lines.forEach((s,j)=>txt(s,positions[i]+6,y+14+j*11,9,true)));y+=hh;
    }
    function closePage(){
      rect(M,H-32,inner,.6,"line");txt("Cohort Atlas  |  Student directory",M,H-18,8,false,"muted");txt("Page "+(pageIds.length+1),W-M-42,H-18,8,false,"muted");
      const raw=ascii(ops.join("\n")),stream=allocate(),pg=allocate();
      set(stream,[ascii("<< /Length "+raw.length+" >>\nstream\n"),raw,ascii("\nendstream")]);
      const xobj=[...pageImages].map(id=>"/I"+id+" "+id+" 0 R").join(" ");
      set(pg,"<< /Type /Page /Parent "+pages+" 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /R "+regular+" 0 R /B "+bold+" 0 R >> /XObject << "+xobj+" >> >> /Contents "+stream+" 0 R >>");pageIds.push(pg);
    }
    const groups=new Map();
    for(const row of rows){const k=groupBy?(row[groupBy]||"Unspecified"):"";if(!groups.has(k))groups.set(k,[]);groups.get(k).push(row);}
    let count=0;
    for(const group of [...groups.keys()].sort(Data.compare)){
      currentGroup=group;openPage();let index=0;
      for(const row of groups.get(group)){
        const values=columns.map((k,i)=>wrap(row[k]||"-",width[i]-12,9)),lines=Math.max(...values.map(v=>v.length));
        if(y+Math.min(lines*12+10,55)>H-42){closePage();openPage();}
        let k=0;while(k<lines){
          const capacity=Math.floor((H-42-y-10)/12);
          if(capacity<1){closePage();openPage();continue;}
          const n=Math.min(capacity,lines-k),rh=n*12+10;
          if(index%2)rect(M,y,inner,rh,"stripe");
          values.forEach((cell,i)=>cell.slice(k,k+n).forEach((s,j)=>txt(s,positions[i]+6,y+14+j*12,9)));
          rect(M,y+rh-.5,inner,.5,"line");y+=rh;k+=n;
          if(k<lines){closePage();openPage();}
        }index++;if(++count%150===0)await new Promise(r=>setTimeout(r,0));
      }closePage();
    }
    set(pages,"<< /Type /Pages /Count "+pageIds.length+" /Kids ["+pageIds.map(id=>id+" 0 R").join(" ")+"] >>");
    set(catalog,"<< /Type /Catalog /Pages "+pages+" 0 R >>");
    const chunks=[ascii("%PDF-1.4\n")],offsets=[0];let length=chunks[0].length;
    function append(bytes){chunks.push(bytes);length+=bytes.length;}
    for(let i=1;i<objects.length;i++){offsets.push(length);append(ascii(i+" 0 obj\n"));for(const part of objects[i])append(part);append(ascii("\nendobj\n"));}
    const xref=length;
    append(ascii("xref\n0 "+objects.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+objects.length+" /Root "+catalog+" 0 R >>\nstartxref\n"+xref+"\n%%EOF"));
    return new Blob(chunks,{type:"application/pdf"});
  }
  return {create};
})();
