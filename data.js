"use strict";
const Data = (() => {
  const fields = {name:"Student name",roll:"Roll number",department:"Department",year:"Year",section:"Section",email:"Email address",mobile:"Mobile number"};
  const departments = ["CSE","ECE","CSE(CS)","EEE","CSE(AI)","MECH","CSE(AI&ML)","CIVIL","CSE(DS)","IT"];
  const years = ["1st year","2nd year","3rd year","4th year"];
  const sections = Array.from("ABCDEFG");
  const collator = new Intl.Collator(undefined,{numeric:true,sensitivity:"base"});
  const compare = (a,b) => collator.compare(a??"",b??"");
  const trim = value => String(value??"").trim();
  const tidy = value => trim(value).toLowerCase().replace(/[^a-z0-9]/g,"");
  const aliases = {
    name:["name of the student","student name","full name","name","student full name"],
    roll:["roll number","roll no","roll","student id","registration number","rollno of student","roll num"],
    department:["department","branch","dept","department name"],year:["year","academic year","year of study","studying year"],
    section:["section","class section","sec"], email:["email address","email","student email","email id"],
    mobile:["mobile number","phone number","mobile","phone","contact number","whatsapp number"]
  };
  function guess(headers) {
    return Object.fromEntries(Object.entries(aliases).map(([key,names])=>{
      const options=names.map(tidy), clean=headers.map(tidy);
      let idx=-1;
      for(const name of options){idx=clean.indexOf(name);if(idx!==-1)break;}
      return [key,idx];
    }));
  }
  function normalize(value,key){
    const s=trim(value).replace(/\s+/g," ");
    if(key==="year"){
      const match=s.match(/^(?:year\s*)?([1-4])(?:st|nd|rd|th)?(?:\s*(?:year|yr))?$/i);
      if(match)return years[Number(match[1])-1];
      const i=["i","ii","iii","iv"].indexOf(s.toLowerCase().replace(/\s*(?:year|yr)$/,""));
      if(i>=0)return years[i];
    }
    if(key==="department")return s.toUpperCase().replace(/\s*([()&])\s*/g,"$1");
    if(key==="section")return s.replace(/^section\s*[-: ]\s*/i,"").toUpperCase();
    return s;
  }
  function records(rows,map){
    return rows.flatMap((cells,i)=>{
      const record=Object.fromEntries(Object.keys(fields).map(key=>[key,normalize(cells[map[key]],key)]));
      return Object.values(record).some(Boolean)?[{...record,entry:i+1}]:[];
    });
  }
  function studentKey(row){
    return row.roll.trim() ? JSON.stringify([row.roll,row.department,row.year].map(s=>s.trim().toUpperCase())) : null;
  }
  function duplicateGroups(rows,order){
    const byStudent=new Map();
    for(const row of rows){
      const key=studentKey(row);
      if(!key)continue;
      if(!byStudent.has(key))byStudent.set(key,[]);
      byStudent.get(key).push(row);
    }
    return [...byStudent.values()].filter(group=>group.length>1).sort((a,b)=>{
      if(order==="count" && a.length!==b.length)return b.length-a.length;
      if(order==="recent")return b.at(-1).entry-a.at(-1).entry;
      return compare(a[0].roll,b[0].roll)||compare(a[0].department,b[0].department)||compare(a[0].year,b[0].year);
    });
  }
  function unique(rows){
    const seen=new Set(), result=[];
    for(const row of rows){
      const id=studentKey(row);
      if(id && seen.has(id))continue;
      if(id)seen.add(id);
      result.push(row);
    }
    return result;
  }
  function filter(rows,parameters){
    const query=trim(parameters.search).toLowerCase();
    return rows.filter(row=>["department","year","section"].every(key=>!parameters[key]||row[key]===parameters[key]) &&
      (!query||[row.name,row.roll].some(v=>v.toLowerCase().includes(query))));
  }
  function sorted(rows,key,direction){
    if(!key)return rows.slice();
    return rows.slice().sort((a,b)=>direction*compare(a[key],b[key])||compare(a.roll,b.roll));
  }
  function sample(){
    const first=["Aadhya","Aarav","Aarohi","Aditya","Akshara","Ananya","Arjun","Bhavana","Charan","Deepika","Diya","Harsha","Ishaan","Kavya","Kiran","Meghana","Nandini","Navya","Pranav","Priya","Rohan","Sai","Sanjana","Teja","Varun"];
    const last=["Reddy","Kumar","Rao","Sharma","Nair","Patel","Das","Iyer","Raju","Varma","Naidu","Menon","Joshi"];
    const pool=[...Array(48).fill("CSE"),...Array(28).fill("ECE"),...Array(19).fill("IT"),...Array(14).fill("CSE(AI)"),...Array(10).fill("EEE"),...Array(6).fill("MECH")];
    const out=Array.from({length:125},(_,i)=>{
      const y=(i*3+2)%4, dep=pool[(i*47)%125], name=first[i%25]+" "+last[(i+Math.floor(i/25))%last.length];
      return {name,roll:String(26-y)+"A31A"+String(500+i).padStart(4,"0"),department:dep,year:years[y],section:sections[(i*5+3)%7],email:name.toLowerCase().replace(/ /g,".")+i+"@example.edu",mobile:"00000 "+String(10000+i)};
    });
    return out.concat(out.slice(0,4).map(r=>({...r})));
  }
  function parseText(input){
    const src=String(input).replace(/^\uFEFF/,"");
    if(!src.trim())throw Error("The file is empty.");
    const counts=new Map([[",",0],["\t",0],[";",0],["|",0]]);
    let quoted=false;
    for(let i=0;i<src.length;i++){
      const ch=src[i];if(ch==='"'){if(quoted&&src[i+1]==='"')i++;else quoted=!quoted;}
      else if(!quoted){if(ch==="\n"||ch==="\r")break;if(counts.has(ch))counts.set(ch,counts.get(ch)+1);}
    }
    const delimiter=[...counts].sort((a,b)=>b[1]-a[1])[0][0];
    const rows=[];let row=[],cell="";quoted=false;
    function end(){row.push(cell);if(row.some(c=>c.trim()))rows.push(row);row=[];cell="";}
    for(let i=0;i<src.length;i++){
      const ch=src[i];
      if(ch==='"' && (quoted||cell==="")){if(quoted&&src[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
      else if(!quoted&&ch===delimiter){row.push(cell);cell="";}
      else if(!quoted&&(ch==="\r"||ch==="\n")){if(ch==="\r"&&src[i+1]==="\n")i++;end();}
      else cell+=ch;
    }
    if(quoted)throw Error("A quoted cell is incomplete. Check the file and import it again.");
    end();return rows;
  }
  const els=(node,name)=>Array.from(node.getElementsByTagNameNS("*",name));
  async function zipReader(file){
    const bytes=new Uint8Array(await file.arrayBuffer()),dv=new DataView(bytes.buffer),decoder=new TextDecoder();
    const u16=n=>dv.getUint16(n,true),u32=n=>dv.getUint32(n,true);
    let eoc=-1;
    for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(u32(i)===0x06054b50){eoc=i;break;}}
    if(eoc<0)throw Error("This workbook could not be opened. Save it as .xlsx or CSV.");
    const files=new Map();let p=u32(eoc+16),totalSize=0;
    for(let i=0;i<u16(eoc+10);i++){
      if(u32(p)!==0x02014b50)throw Error("The workbook's file index is invalid.");
      const n=u16(p+28),size=u32(p+24),name=decoder.decode(bytes.slice(p+46,p+46+n));
      totalSize+=size;
      if(size>45e6||totalSize>120e6)throw Error("This workbook is too large. Export the responses sheet as CSV.");
      files.set(name,{method:u16(p+10),size:u32(p+20),offset:u32(p+42)});
      p+=46+n+u16(p+30)+u16(p+32);
    }
    async function entry(path){
      const f=files.get(path);if(!f)throw Error("A worksheet component is missing. Export this sheet as CSV.");
      const start=f.offset+30+u16(f.offset+26)+u16(f.offset+28);
      let blob=new Blob([bytes.subarray(start,start+f.size)]);
      if(f.method===8){
        if(typeof DecompressionStream==="undefined")throw Error("Use a current browser for XLSX files, or export the sheet as CSV.");
        blob=await new Response(blob.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob();
      }else if(f.method!==0)throw Error("Unsupported workbook compression. Export the sheet as CSV.");
      return blob;
    }
    return {files,entry};
  }
  async function formArchive(file){
    const {files,entry}=await zipReader(file);
    const csv=[...files.keys()].filter(n=>/\.csv$/i.test(n)&&!/(^|\/)__MACOSX\//.test(n));
    if(csv.length!==1)throw Error("Choose a Google Forms ZIP containing one CSV, or extract and import the response CSV directly.");
    return parseText(await (await entry(csv[0])).text());
  }
  async function workbook(file){
    const {files,entry}=await zipReader(file);
    async function xml(path){
      const doc=new DOMParser().parseFromString(await (await entry(path)).text(),"application/xml");
      if(els(doc,"parsererror").length)throw Error("The workbook contains invalid XML.");
      return doc;
    }
    const wb=await xml("xl/workbook.xml"),rels=els(await xml("xl/_rels/workbook.xml.rels"),"Relationship");
    const path=t=>new URL(t,"https://workbook.invalid/xl/workbook.xml").pathname.slice(1);
    const sheets=els(wb,"sheet").map(el=>{
      const rel=rels.find(r=>r.getAttribute("Id")===el.getAttribute("r:id"));
      return rel && (rel.getAttribute("Type")||"").endsWith("/worksheet") ? {name:el.getAttribute("name"),path:path(rel.getAttribute("Target"))}:null;
    }).filter(Boolean);
    if(!sheets.length)throw Error("The workbook has no worksheets.");
    const strings=files.has("xl/sharedStrings.xml")?els(await xml("xl/sharedStrings.xml"),"si").map(si=>els(si,"t").map(el=>el.textContent).join("")):[];
    let formats=[];
    if(files.has("xl/styles.xml")){
      const styles=await xml("xl/styles.xml"), codes=new Map(els(styles,"numFmt").map(el=>[el.getAttribute("numFmtId"),el.getAttribute("formatCode")]));
      const xf=els(styles,"cellXfs")[0];if(xf)formats=els(xf,"xf").map(el=>codes.get(el.getAttribute("numFmtId"))||"");
    }
    async function read(index){
      const d=await xml(sheets[index].path);
      return els(d,"row").map(r=>{
        const out=[];for(const c of els(r,"c")){
          const letters=(c.getAttribute("r")||"").match(/^[A-Z]+/i)?.[0];let col=0;
          if(letters){for(const ch of letters.toUpperCase())col=col*26+ch.charCodeAt(0)-64;col--;}else col=out.length;
          const type=c.getAttribute("t"),v=els(c,"v")[0]?.textContent||"";
          const fmt=formats[Number(c.getAttribute("s"))];let value=v;
          if(type==="s")value=strings[Number(v)]??"";
          else if(type==="inlineStr")value=els(c,"t").map(el=>el.textContent).join("");
          else if((!type||type==="n")&&/^0+$/.test(fmt||"")&&/^\d+$/.test(v))value=v.padStart(fmt.length,"0");
          out[col]=value;
        }return out;
      }).filter(row=>row.some(x=>trim(x)));
    }
    return {names:sheets.map(s=>s.name),read};
  }
  return {fields,departments,years,sections,compare,guess,records,unique,duplicateGroups,filter,sorted,sample,parseText,formArchive,workbook};
})();
