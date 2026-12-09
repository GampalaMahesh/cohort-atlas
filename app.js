"use strict";
const icons={
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m.5-15a3 3 0 0 1 0 6M18 14c2.1.7 3 2.3 3 5"/>',
  file:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6m-6 4h6"/>',
  cap:'<path d="m2 9 10-5 10 5-10 5zM6 12v4c3 4 9 4 12 0v-4m4-3v7"/>',
  layers:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zm0 10 9-5m-9 5L3 7m9 5v10"/>',
  chart:'<path d="M4 3v17h17M8 16v-6m5 6V5m5 11v-8"/>',
  activity:'<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-28 12 12)"/><circle cx="12" cy="12" r="2"/>',
  database:'<ellipse cx="12" cy="5.5" rx="8" ry="3.5"/><path d="M4 5.5v12c0 4.7 16 4.7 16 0v-12M4 11.5c0 4.7 16 4.7 16 0"/>',
  settings:'<path d="M3 6h8m4 0h6M3 12h2m4 0h12M3 18h10m4 0h4"/><circle cx="13" cy="6" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="15" cy="18" r="2"/>',
  reset:'<path d="M4 10a8 8 0 1 1 .8 7M4 4v6h6"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  building:'<path d="m2 9 10-6 10 6zM3 20h18M5 11v6m5-6v6m4-6v6m5-6v6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 10h18"/>',
  sort:'<path d="M8 4v16m-4-4 4 4 4-4M14 6h7m-7 4h5m-5 4h3"/>',
  left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',
  shield:'<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-5"/>',
  x:'<path d="m6 6 12 12m0-12L6 18"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V3H3v13h5"/>',
  group:'<path d="M4 5h6v6H4zm10 0h6v6h-6zM9 15h6v6H9zm-2-4v2h10v-2m-5 2v2"/>'
};
const $=id=>document.getElementById(id);
const icon=name=>'<i data-i="'+name+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+(icons[name]||"")+'</svg></i>';
const esc=s=>String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const keys=Object.keys(Data.fields), dims=["department","year","section"];
const defaults={department:"",year:"",section:"",search:""};
const palette=[["#eee8ff","#7955bc"],["#e8efff","#4e73b9"],["#def5ef","#2d8274"],["#ffeddc","#9a6533"],["#f7e6f3","#a85c96"],["#fbf3d8","#8e772b"]];
const tint=i=>'style="--tint:'+palette[i%palette.length][0]+';--accent:'+palette[i%palette.length][1]+'"';
const metrics=[["Imported records","database",0],["Unique students","users",2],["Duplicates","copy",3],["Departments","building",1],["Academic years","calendar",4],["Sections","layers",5]];
const state={raw:Data.sample().map((row,i)=>({...row,entry:i+1})),dedupe:true,source:"Sample dataset",sample:true,parameters:{...defaults},group:"department",sort:"",direction:1,page:1,size:10,history:[],view:"overview",lastMap:null};
let activeRows=[],allUnique=[],visible=[],noticeTimer=0;
function notify(message){const el=$("notice");el.textContent=message;el.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,3500);}
function options(values,selected){return values.map(([v,label])=>'<option value="'+esc(v)+'"'+(String(v)===String(selected)?" selected":"")+'>'+esc(label)+'</option>').join("");}
function choices(key){
  const official=key==="department"?Data.departments:key==="year"?Data.years:Data.sections;
  const values=[...new Set([...official,...state.raw.map(r=>r[key]).filter(Boolean)])].sort(Data.compare);
  return [["",key==="department"?"All departments":key==="year"?"All years":"All sections"],...values.map(v=>[v,v])];
}
function modal(title,html){$("dialog-title").textContent=title;$("dialog-body").innerHTML=html;if(!$("modal").open)$("modal").showModal();$("modal").scrollTop=0;}
function closeModal(){$("modal").close();}
function actions(label,id){return '<div class="dialog-actions"><button class="btn" data-cancel>Cancel</button><button id="'+id+'" class="btn purple">'+label+'</button></div>';}
function getData(){
  allUnique=Data.unique(state.raw);activeRows=state.dedupe?allUnique:state.raw;
  const groups=new Set(activeRows.filter(r=>dims.every(k=>r[k])).map(r=>JSON.stringify(dims.map(k=>r[k]))));
  const values=[state.raw.length,allUnique.length,state.raw.length-allUnique.length,...dims.map(k=>new Set(activeRows.map(r=>r[k]).filter(Boolean)).size)];
  $("metrics").innerHTML=metrics.map(([label,symbol,color],i)=>'<div class="metric"><span class="metric-symbol" '+tint(color)+'>'+icon(symbol)+'</span><div><strong>'+values[i].toLocaleString()+'</strong><small>'+(label==="Duplicates"?(state.dedupe?"Duplicates removed":"Duplicates found"):label)+'</small></div></div>').join("");
  $("source-name").textContent=state.source+" · "+groups.size+" academic groups";$("source-name").title=$("source-name").textContent;
  dims.forEach(k=>$("filter-"+k).innerHTML=options(choices(k),state.parameters[k]));
}
function setParam(k,v){state.parameters[k]=v;state.page=1;update();}
function deptColor(s){const idx=["CSE","ECE","IT","CSE(AI)","EEE","MECH"].indexOf(s);return idx>=0?idx:Array.from(s).reduce((a,c)=>a+c.charCodeAt(0),0)%6;}
function drawTable(){
  const maxPage=Math.max(1,Math.ceil(visible.length/state.size));state.page=Math.min(state.page,maxPage);
  const start=(state.page-1)*state.size,rows=visible.slice(start,start+state.size);
  $("directory-count").textContent=visible.length.toLocaleString();
  $("directory-count").setAttribute("aria-label",visible.length+" matching records");
  $("table-head").innerHTML=keys.map(k=>'<th scope="col"'+(state.sort===k?' aria-sort="'+(state.direction>0?"ascending":"descending")+'"':'')+'><button data-sort="'+k+'">'+Data.fields[k]+'<span aria-hidden="true" class="sort-symbol">'+(state.sort===k?(state.direction>0?"↑":"↓"):"↕")+'</span></button></th>').join("");
  $("table-head").insertAdjacentHTML("beforeend",'<th scope="col">Actions</th>');
  $("table-body").innerHTML=rows.length?rows.map(r=>{
    const name=r.name||"Unnamed student",words=name.trim().split(/\s+/),initials=(Array.from(words[0])[0]||"")+(words.length>1?(Array.from(words.at(-1))[0]||""):"");
    const color=Array.from(r.name+r.roll).reduce((a,ch)=>a+ch.charCodeAt(0),0)%6;
    return '<tr><td><div class="who"><span aria-hidden="true" class="avatar" '+tint(color)+'>'+esc(initials.toUpperCase())+'</span>'+esc(name)+'</div></td><td class="roll">'+esc(r.roll||"—")+'</td><td><span class="tag" '+tint(deptColor(r.department))+'>'+esc(r.department||"—")+'</span></td><td>'+esc(r.year||"—")+'</td><td>'+esc(r.section||"—")+'</td><td class="contact">'+esc(r.email||"—")+'</td><td class="roll">'+esc(r.mobile||"—")+'</td><td>'+deleteButton(r)+'</td></tr>';
  }).join(""):'<tr><td colspan="8" class="empty"><strong>No matching students</strong>Try another search or reset the filters.</td></tr>';
  $("range").textContent=visible.length?"Showing "+(start+1)+"–"+(start+rows.length)+" of "+visible.length+" records":"0 records";
  $("page-num").textContent=state.page+" / "+maxPage;$("prev").disabled=state.page===1;$("next").disabled=state.page>=maxPage;
  $("sort-btn").title=state.sort?"Sorted by "+Data.fields[state.sort]+" ("+(state.direction>0?"ascending":"descending")+")":"Sort student records";
}
function update(){
  visible=Data.sorted(Data.filter(activeRows,state.parameters),state.sort,state.direction);
  $("search").value=state.parameters.search;dims.forEach(k=>$("filter-"+k).value=state.parameters[k]);
  $("reset-btn").disabled=!Object.values(state.parameters).some(Boolean);
  drawTable();Landscape.update(visible,state.group);
}
function view(){
  const id=location.hash.slice(1);state.view=["directory","duplicates","exports"].includes(id)?id:"overview";
  const name={overview:"Overview",directory:"Directory",duplicates:"Duplicates",exports:"Exports"}[state.view];
  $("crumb").textContent=name;$("page-title").textContent={overview:"Student overview",directory:"Student directory",duplicates:"Duplicate review",exports:"PDF exports"}[state.view];
  $("page-desc").textContent={overview:"Explore form responses and build student lists.",directory:"Filter and sort the students in your dataset.",duplicates:"Compare submissions with the same roll number, department and year.",exports:"Create filtered lists and download your recent reports."}[state.view];
  document.querySelectorAll("[data-nav]").forEach(a=>{if(a.dataset.nav===state.view)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
  $("overview-panels").hidden=state.view!=="overview";$("directory-panel").hidden=!["overview","directory"].includes(state.view);$("dup-panel").hidden=state.view!=="duplicates";if(state.view==="duplicates")renderDuplicates();$("exports-panel").hidden=state.view!=="exports";
  if(state.view==="exports")showHistory();if(state.view==="overview")Landscape.schedule();
}
function sortDialog(){
  modal("Sort student records",'<div class="field-grid"><label class="field">Sort by<select id="sort-key">'+options([["","Import order"],...keys.map(k=>[k,Data.fields[k]])],state.sort)+'</select></label><label class="field">Direction<select id="sort-dir">'+options([["1","Ascending"],["-1","Descending"]],state.direction)+'</select></label></div>'+actions("Apply sort","apply-sort"));
  const sync=()=>$("sort-dir").disabled=!$("sort-key").value;$("sort-key").onchange=sync;sync();
  $("apply-sort").onclick=()=>{state.sort=$("sort-key").value;state.direction=Number($("sort-dir").value);state.page=1;closeModal();update();};
}
function settings(){
  modal("Dataset settings",'<p class="dialog-note">'+esc(state.source)+' · '+state.raw.length+' imported records</p><label class="check"><input id="dedupe" type="checkbox" '+(state.dedupe?"checked":"")+'>Remove duplicate submissions</label><p class="muted">Keep the first response for each roll number within the same department and year. Records with a blank roll number are retained.</p>'+(state.lastMap?'<div class="dialog-actions"><button id="remap" class="btn">Edit column mapping</button></div>':'')+actions("Save settings","save-settings"));
  $("save-settings").onclick=()=>{state.dedupe=$("dedupe").checked;state.page=1;closeModal();getData();update();};
  if($("remap"))$("remap").onclick=()=>showMapping(state.lastMap);
}
function download(blob,filename){
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function showHistory(){
  $("history").innerHTML=state.history.length?state.history.map((r,i)=>'<div class="history-item">'+icon("file")+'<div><b>'+esc(r.title)+'</b><small>'+esc(r.details)+'</small></div><button class="btn small" data-download="'+i+'">'+icon("download")+'Download</button></div>').join(""):'<div class="empty"><strong>No PDF exports yet</strong>Choose Export PDF to build your first list.</div>';
}
function boot(){
  document.querySelectorAll("i[data-i]").forEach(el=>el.outerHTML=icon(el.dataset.i));
  $("modal").setAttribute("aria-labelledby","dialog-title");$("close-modal").onclick=closeModal;
  $("modal").addEventListener("click",e=>{if(e.target.closest("[data-cancel]"))closeModal();if(e.target===$("modal")){const r=$("modal").getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});
  $("search").oninput=e=>setParam("search",e.target.value);dims.forEach(k=>$("filter-"+k).onchange=e=>setParam(k,e.target.value));
  $("reset-btn").onclick=()=>{state.parameters={...defaults};state.page=1;update();};
  $("page-size").onchange=e=>{state.size=Number(e.target.value);state.page=1;drawTable();};
  $("prev").onclick=()=>{state.page--;drawTable();};$("next").onclick=()=>{state.page++;drawTable();};
  $("table-head").onclick=e=>{const btn=e.target.closest("[data-sort]");if(btn){state.direction=state.sort===btn.dataset.sort?-state.direction:1;state.sort=btn.dataset.sort;state.page=1;update();}};
  $("settings-btn").onclick=settings;$("sort-btn").onclick=sortDialog;$("import-btn").onclick=importDialog;$("export-btn").onclick=exportDialog;
  $("history").onclick=e=>{const btn=e.target.closest("[data-download]");if(btn){const r=state.history[Number(btn.dataset.download)];download(r.blob,r.filename);}};
  Landscape.init($("plot"),(key,value)=>{if(value){setParam(key,state.parameters[key]===value?"":value);notify(state.parameters[key]?"Filtered to "+value:"Group filter cleared");}},mode=>{
    $("chart-mode").innerHTML=icon(mode==="3D"?"cube":"chart")+"<span>"+mode+" view</span>";$("orbit-hint").innerHTML=mode==="3D"?icon("orbit")+"Drag to rotate":icon("chart")+"Select a bar to filter";
  });
  document.querySelectorAll("[data-group]").forEach(btn=>btn.onclick=()=>{state.group=btn.dataset.group;document.querySelectorAll("[data-group]").forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));Landscape.update(visible,state.group);});
  setupReview();
  window.addEventListener("hashchange",view);getData();view();update();
}
let importTicket=0;
function importDialog(){
  const ticket=++importTicket;
  modal("Import student responses",'<p class="dialog-note">Download the responses as CSV from Google Forms, or export the linked Google Sheet as an Excel workbook.</p><label id="drop-zone" class="drop">'+icon("upload")+'<strong>Choose a file or drop it here</strong><small>Forms ZIP, Excel (.xlsx), CSV, TSV or TXT</small><input id="upload-file" aria-label="Choose student response file" type="file" accept=".xlsx,.zip,.csv,.tsv,.txt"></label><details><summary>Paste spreadsheet data</summary><label class="field"><textarea id="paste-text" placeholder="Paste your header row and student records" aria-label="Spreadsheet text"></textarea></label><button id="use-paste" class="btn">Review pasted data</button></details><p class="muted">Your file stays in this tab. A new import replaces the dataset. Refreshing the page restores the sample.</p><div class="error" id="import-error" role="status"></div>');
  const status=$("import-error"),drop=$("drop-zone");
  const live=()=>ticket===importTicket&&$("modal").open&&status.isConnected;
  async function readFile(file){
    if(!file)return;
    try{
      if(file.size>32*1024*1024)throw Error("Please select a file smaller than 32 MB.");
      status.textContent="Reading file…";let rows,book=null;
      if(/\.xlsx$/i.test(file.name)){book=await Data.workbook(file);rows=await book.read(0);}
      else if(/\.zip$/i.test(file.name)){rows=await Data.formArchive(file);}
      else if(/\.(csv|tsv|txt)$/i.test(file.name)){rows=Data.parseText(await file.text());}
      else throw Error("Choose a Forms ZIP, CSV, XLSX, TSV or TXT file.");
      if(live())showMapping({rows,book,index:0,source:file.name});
    }catch(e){if(live())status.textContent=e.message||"The file could not be read.";}
  }
  $("upload-file").onchange=e=>readFile(e.target.files[0]);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add("drag");};drop.ondragleave=()=>drop.classList.remove("drag");drop.ondrop=e=>{e.preventDefault();drop.classList.remove("drag");readFile(e.dataTransfer.files[0]);};
  $("use-paste").onclick=()=>{try{showMapping({rows:Data.parseText($("paste-text").value),source:"Pasted responses",index:0});}catch(e){status.textContent=e.message;}};
}
function showMapping(draft){
  const rows=draft.rows,headers=Array.from(rows[0]||[],(h,i)=>h||"Column "+(i+1)),map=draft.map||Data.guess(headers),cols=[[-1,"Skip this field"],...headers.map((v,i)=>[i,v])];
  const valid=rows.length>1&&headers.length>1;
  const sheet=draft.book&&draft.book.names.length>1?'<label class="field">Worksheet<select id="sheet">'+options(draft.book.names.map((v,i)=>[i,v]),draft.index)+'</select></label><br>':'';
  modal("Map response columns",'<p class="dialog-note">'+esc(draft.source)+' · '+Math.max(0,rows.length-1)+' data rows</p>'+sheet+(valid?'<div class="field-grid">'+keys.map(k=>'<label class="field">'+Data.fields[k]+'<select id="map-'+k+'">'+options(cols,map[k])+'</select></label>').join("")+'</div><h3 class="dialog-sub">Duplicate handling</h3><label class="check"><input id="import-dedupe" type="checkbox" '+(state.dedupe?"checked":"")+'>Keep the first roll number in each department and year</label>':'<p class="dialog-note">This sheet needs a header row and at least one data row, with columns separated by tabs, commas, semicolons or pipes.</p>')+'<div id="map-error" role="status" class="error"></div><div class="dialog-actions"><button id="back-import" class="btn">Choose another file</button><button id="confirm-import" class="btn purple" '+(!valid?"disabled":"")+'>Apply import</button></div>');
  $("back-import").onclick=importDialog;
  if($("sheet"))$("sheet").onchange=async e=>{
    const select=e.target,index=Number(select.value);select.disabled=true;$("confirm-import").disabled=true;
    try{const nextRows=await draft.book.read(index);if(select.isConnected&&$("modal").open)showMapping({...draft,index,rows:nextRows,map:null});}
    catch(err){if(select.isConnected){$("map-error").textContent=err.message;select.value=draft.index;select.disabled=false;$("confirm-import").disabled=!valid;}}
  };
  $("confirm-import").onclick=()=>{
    const mapping=Object.fromEntries(keys.map(k=>[k,Number($("map-"+k).value)])),used=Object.values(mapping).filter(n=>n>=0);
    if(mapping.name<0&&mapping.roll<0){$("map-error").textContent="Map at least a student name or roll number.";return;}
    if(new Set(used).size!==used.length){$("map-error").textContent="Each source column can be mapped to one field.";return;}
    const parsed=Data.records(rows.slice(1),mapping);
    if(!parsed.length){$("map-error").textContent="No records were found in the mapped columns.";return;}
    const exclusions=draft.exclusions||new Map();
    if(!exclusions.has(draft.index))exclusions.set(draft.index,new Set());
    removed=exclusions.get(draft.index);deletions=[];syncUndo();
    state.raw=parsed.filter(r=>!removed.has(r.entry));state.source=draft.source;state.sample=false;state.parameters={...defaults};state.page=1;state.lastMap={...draft,map:mapping,exclusions};
    state.dedupe=$("import-dedupe").checked;closeModal();getData();update();location.hash="overview";notify("Imported "+state.raw.length+" student records");
  };
}
function exportDialog(){
  const filters=dims.map(k=>'<label class="field">'+(k==="year"?"Academic year":Data.fields[k])+'<select id="pdf-'+k+'">'+options(choices(k),state.parameters[k])+'</select></label>').join("");
  modal("Export student list",'<p class="dialog-note">Choose the students and columns to include in your PDF.</p><label class="field">Report title<input id="pdf-title" maxlength="90" value="Student list"></label><h3 class="dialog-sub">Select students</h3><div class="field-grid">'+filters+'<label class="field">Name or roll number<input id="pdf-search" maxlength="160" placeholder="All students" value="'+esc(state.parameters.search)+'"></label></div><h3 class="dialog-sub">PDF columns</h3><div class="checks">'+keys.map(k=>'<label class="check"><input type="checkbox" data-pdf-column="'+k+'" '+(["email","mobile"].includes(k)?"":"checked")+'>'+Data.fields[k]+'</label>').join("")+'</div><h3 class="dialog-sub">List layout</h3><div class="field-grid"><label class="field">Sort order<select id="pdf-sort"></select></label><label class="field">Start a new page per<select id="pdf-group">'+options([["","No grouping"],...dims.map(k=>[k,Data.fields[k]])],"")+'</select></label></div><div class="info-strip" id="pdf-total" aria-live="polite"></div><div class="error" id="pdf-error" role="status"></div>'+actions(icon("download")+"Download PDF","pdf-go"));
  const sorts=[["","Import order"],...keys.flatMap(k=>[[k+"+1",Data.fields[k]+" · ascending"],[k+"-1",Data.fields[k]+" · descending"]])];
  $("pdf-sort").innerHTML=options(sorts,state.sort?state.sort+(state.direction>0?"+1":"-1"):"");
  const params=()=>Object.fromEntries([...dims,"search"].map(k=>[k,$("pdf-"+k).value]));
  const cols=()=>Array.from(document.querySelectorAll("[data-pdf-column]:checked"),el=>el.dataset.pdfColumn);
  function updateTotal(){
    const n=Data.filter(activeRows,params()).length,c=cols().length;
    $("pdf-total").textContent=n+" matching "+(n===1?"record":"records")+" · "+c+" selected "+(c===1?"column":"columns")+(state.sample?" · Sample dataset":"");
    $("pdf-go").disabled=!n||!c;
  }
  $("dialog-body").addEventListener("input",updateTotal);
  const dispose=()=>$("dialog-body").removeEventListener("input",updateTotal);$("modal").addEventListener("close",dispose,{once:true});updateTotal();
  $("pdf-go").onclick=async()=>{
    const btn=$("pdf-go");btn.disabled=true;btn.textContent="Preparing PDF…";
    try{
      const parameters=params(),sort=$("pdf-sort").value,direction=sort.endsWith("-1")?-1:1,key=sort.slice(0,-2);
      const rows=Data.sorted(Data.filter(activeRows,parameters),key,direction),columns=cols(),title=$("pdf-title").value.trim()||"Student list",groupBy=$("pdf-group").value;
      const criteria=[parameters.department||"All departments",parameters.year||"All years",parameters.section?"Section "+parameters.section:"All sections",parameters.search?'Search "'+parameters.search+'"':""].filter(Boolean).join("  |  ");
      const blob=await StudentPDF.create({rows,columns,title,criteria,groupBy,source:state.source});
      const base=[title,parameters.department,parameters.year,parameters.section?"Sec-"+parameters.section:""].filter(Boolean).join("-").replace(/[^\p{L}\p{N}-]+/gu,"-").replace(/^-+|-+$/g,"").slice(0,150)||"student-list";
      const filename=base+".pdf";download(blob,filename);
      state.history.unshift({blob,filename,title,details:rows.length+" records · "+criteria+" · "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})});showHistory();
      if(btn.isConnected)closeModal();notify("PDF ready · "+rows.length+" records");
    }catch(err){if(btn.isConnected){$("pdf-error").textContent=err.message||"Could not create the PDF.";btn.textContent="Download PDF";updateTotal();}}
  };
}

let removed=new Set(),deletions=[];
function deleteButton(row){
  return '<button class="delete-row" data-delete="'+row.entry+'" aria-label="Delete entry '+row.entry+' for '+esc(row.name||row.roll)+'">Delete</button>';
}
function renderDuplicates(){
  const groups=Data.duplicateGroups(state.raw,$("dup-sort").value);
  $("dup-count").textContent=groups.length+" matching "+(groups.length===1?"group":"groups")+" · "+groups.reduce((n,g)=>n+g.length,0)+" submissions";
  $("dup-list").innerHTML=groups.map(group=>{
    const first=group[0],last=group.at(-1);
    const ordered=$("dup-order").value==="last"?group.slice().reverse():group;
    const rows=ordered.map(r=>{
      const position=r===first?"First in file":r===last?"Last in file":"Intermediate";
      return '<tr><td><b>Entry '+r.entry+'</b><small>'+position+'</small></td>'+["name","section","email","mobile"].map(k=>'<td>'+esc(r[k]||"—")+'</td>').join("")+'<td>'+deleteButton(r)+'</td></tr>';
    }).join("");
    return '<section class="dup-group"><h3>'+esc(first.roll)+' <span>'+esc([first.department,first.year].filter(Boolean).join(" · "))+'</span></h3><div class="table-wrap"><table><thead><tr>'+["Submission","Student name","Section","Email address","Mobile number","Actions"].map(h=>'<th scope="col">'+h+'</th>').join("")+'</tr></thead><tbody>'+rows+'</tbody></table></div></section>';
  }).join("")||'<div class="empty"><strong>No duplicates to review</strong>Each nonblank roll number occurs once or less within its department and year.</div>';
}
function syncUndo(){
  $("undo-bar").hidden=!deletions.length;
  if(deletions.length){
    const r=deletions.at(-1);
    $("undo-message").textContent="Deleted entry "+r.entry+" · "+(r.name||r.roll||"Unnamed student");
  }
}
function refreshRecords(){
  getData();update();if(state.view==="duplicates")renderDuplicates();syncUndo();
}
function confirmDelete(row){
  if(!row)return;
  const info=keys.map(k=>'<dt>'+Data.fields[k]+'</dt><dd>'+esc(row[k]||"—")+'</dd>').join("");
  modal("Delete entry "+row.entry+"?",'<dl class="review-details">'+info+'</dl><p class="dialog-note">This removes the selected submission from this session and future PDF exports. Your source spreadsheet is unchanged.</p>'+actions("Delete this entry","confirm-delete"));
  $("confirm-delete").onclick=()=>{
    const i=state.raw.indexOf(row);
    if(i<0)return;
    state.raw.splice(i,1);removed.add(row.entry);deletions.push(row);
    closeModal();refreshRecords();
  };
}
function setupReview(){
  for(const id of ["dup-list","table-body"]){
    $(id).addEventListener("click",e=>{
      const btn=e.target.closest("[data-delete]");
      if(btn)confirmDelete(state.raw.find(r=>r.entry===Number(btn.dataset.delete)));
    });
  }
  $("dup-sort").onchange=renderDuplicates;$("dup-order").onchange=renderDuplicates;
  $("undo-delete").onclick=()=>{
    const row=deletions.pop();if(!row)return;
    removed.delete(row.entry);state.raw.push(row);state.raw.sort((a,b)=>a.entry-b.entry);
    refreshRecords();notify("Restored entry "+row.entry);
  };
}
boot();
