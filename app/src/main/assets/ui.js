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
  el('detail').textContent=all.length ? (100*n/all.length).toFixed(1)+'% of imported entries · '+(all.length-n)+' missing' : 'Import a regional JSON file to start.';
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

if (window.Android && typeof Android.scanVideo === 'function') {
  el('scan').hidden = false;
  el('scan').onclick = () => Android.scanVideo();
}
