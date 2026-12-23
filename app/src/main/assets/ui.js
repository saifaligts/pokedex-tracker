const el = id => document.getElementById(id);
const hint = text => el('message').textContent=text;
let rows = JSON.parse(localStorage.getItem('dex1') || '[]');
function save(next) {
  localStorage.setItem('dex1',JSON.stringify(next));
  rows=next;
  render();
}
function render(){
  const region = el('region').value;
  el('region').replaceChildren(new Option('All regions',''), ...[...new Set(rows.map(r=>r.region))].map(v=>new Option(v,v)));
  el('region').value=region;
  const all=Dex.select(rows,region,'','');
  const n=all.filter(r=>r.caught).length;
  el('total').textContent=n+' / '+all.length+' caught';
  el('bar').max=all.length||1;
  el('bar').value=n;
  el('detail').textContent=all.length ? (100*n/all.length).toFixed(1)+'% of imported entries · '+(all.length-n)+' missing' : 'Scan a Pokédex or import regional JSON to start.';
  const list=el('list');
  list.replaceChildren();
  const subset=Dex.select(all,'',el('filter').value,el('query').value.trim());
  if(rows.length && !subset.length) list.textContent='No matching entries.';
  for(const r of subset){
    const article=document.createElement('article'), label=document.createElement('div'), note=document.createElement('small'), button=document.createElement('button');
    label.textContent='#'+String(r.dex_id).padStart(4,'0')+'  '+r.name;
    note.textContent=r.region+(!r.caught && r.evolve_from ? ' · '+r.evolve_from+' · '+r.requirement+' · '+r.standard_candy+' candy':'');
    label.append(note);
    button.textContent={caught:'Caught',seen_only:'Seen only',unseen:'Unseen',unknown:'Unknown'}[r.status];
    button.onclick=()=>{
      const status={unseen:'seen_only',seen_only:'caught',caught:'unseen',unknown:'seen_only'}[r.status];
      if(!confirm('Change '+r.name+' to '+status.replace('_',' ')+'?')) return;
      save(rows.map(x=>x===r?{...x,status,caught:status==='caught',seen:status!=='unseen'}:x));
    };
    article.append(label,button);list.append(article);
  }
}
function importText(text){
  try{
    const next=Dex.merge(rows,JSON.parse(text));
    save(next);
    hint('Import complete. '+rows.length+' entries saved.');
  }catch(e){hint(e.message)}
}
el('add').onclick=()=>window.Android ? Android.pick() : el('file').click();
el('file').onchange=async e=>{
  if(e.target.files.length) importText(await e.target.files[0].text());
  e.target.value='';
};
el('backup').onclick=()=>{
  if(!rows.length) return hint('Import entries before backing up.');
  const json=JSON.stringify({entries:rows},null,2);
  if(window.Android) return Android.exportJson(json);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
  a.download='DexBackup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
for(const id of ['region','filter','query']) el(id).oninput=render;
render();

if (window.Android && typeof Android.scanMedia === 'function') {
  el('scan').hidden = false;
  el('scan').onclick = () => Android.scanMedia();
}

function reviewScan(report) {
  if (!report.entries.length) return hint('No IDs found. Try a clear portrait capture of the Pokémon grid.');
  const review = Dex.scanRows(rows,report.entries,species);
  const labels = {caught:'Caught',seen_only:'Seen only',unseen:'Unseen',skip:'Skip'};
  const panel = el('review');
  const missing = r => r.choice === 'seen_only' || r.choice === 'unseen';
  function update() {
    const caught = review.filter(r => r.choice === 'caught').length;
    const absent = review.filter(missing).length;
    const seen = review.filter(r => r.choice === 'seen_only').length;
    el('counts').textContent = caught+' caught · '+absent+' missing ('+seen+' seen only, '+(absent-seen)+' unseen) · '+(review.length-caught-absent)+' skipped';
    el('apply').disabled = caught+absent === 0;
    el('apply').textContent = 'Save '+(caught+absent);
  }
  function draw() {
    const list = el('estimates');
    list.replaceChildren();
    const filter = el('subset').value;
    for (const r of review) {
      if (filter && !(filter==='missing' ? missing(r) : r.choice===filter)) continue;
      const item = document.createElement('article'), label = document.createElement('div');
      const name = '#'+String(r.dex_id).padStart(4,'0')+' '+(r.identity?.name || 'Unsupported ID');
      label.textContent = name;
      const note = document.createElement('small');
      note.textContent = (r.identity?.region || 'Unknown')+' · '+(labels[r.status] || r.status)+
        ' · '+r.samples+'× at '+(r.ms/1000).toFixed(1)+'s';
      if (r.identity?.status) note.textContent += ' · Saved '+(labels[r.identity.status] || 'unknown');
      label.append(note);
      const menu = document.createElement('select');
      menu.setAttribute('aria-label',name);
      for (const [key,value] of Object.entries(labels)) menu.add(new Option(value,key));
      if (r.identity?.caught || r.identity?.seen) {
        menu.querySelector('[value=unseen]').disabled = true;
        if (r.identity.caught) menu.querySelector('[value=seen_only]').disabled = true;
      }
      menu.value = r.choice;
      menu.disabled = !r.identity;
      menu.onchange = () => { r.choice = menu.value; update(); };
      item.append(label,menu);
      list.append(item);
    }
    if (!list.childElementCount) list.textContent = 'No matching entries.';
    panel.scrollTop = 0;
  }
  function close() {
    panel.hidden = true;
    el('tracker').hidden = false;
    el('estimates').replaceChildren();
    el('apply').onclick = el('discard').onclick = el('subset').onchange = null;
    el('scan').focus();
  }
  el('frames').textContent = report.analyzed+' analyzed · '+report.duplicates+' duplicates · '+report.skipped+' unreadable';
  el('scanError').textContent = '';
  el('subset').value = '';
  el('subset').onchange = draw;
  el('discard').onclick = close;
  el('apply').onclick = () => {
    try {
      const next = Dex.applyScan(rows,review);
      save(next);
      close();
      hint('Scan saved. '+rows.length+' entries in your collection.');
    } catch(e) { el('scanError').textContent = e.message; }
  };
  el('tracker').hidden = true;
  panel.hidden = false;
  update();
  draw();
  el('discard').focus();
}
