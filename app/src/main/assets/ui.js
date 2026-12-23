const el = id => document.getElementById(id);
const hint = text => el('message').textContent=text;
let rows = [], baseline, storageLocked = false;
try {
  baseline = localStorage.getItem('dex1');
  const stored = JSON.parse(baseline ?? '[]');
  if (!Array.isArray(stored)) throw Error();
  if (stored.length) rows = Dex.merge([],{entries:stored});
} catch {
  storageLocked = true;
  hint('Saved collection could not be read. Writes blocked to protect existing data.');
}
function save(next) {
  if (storageLocked) throw Error('Saved data needs recovery. No changes saved.');
  baseline = Backup.commit(localStorage,next,baseline);
  rows=next;
  render();
}
const catalogue = speciesNames.map((_,i) => species(i+1));
const releaseNames = {released:'Released',unreleased:'Unreleased',unknown:'Release unknown'};
el('asof').textContent = 'Species debuts · '+Releases.date+' · Includes past events';
el('release').onchange = render;
function breakdown(stats) {
  return stats.seen_only+' seen only · '+stats.unseen+' unseen · '+stats.unknown+' unknown · '+stats.unrecorded+' unrecorded';
}
function showView(dashboard, region='') {
  el('dashboard').hidden = !dashboard;
  el('collection').hidden = dashboard;
  if (!dashboard) {
    el('region').value = region;
    el('filter').value = el('query').value = '';
  }
  render();
  window.scrollTo(0,0);
}
el('regions').onclick = () => showView(true);
el('entries').onclick = () => showView(false);
function render(){
  const dashboard = !el('dashboard').hidden;
  const region = dashboard ? '' : el('region').value;
  const mode = el('release').value;
  const include = r => !mode || Releases.status(r.dex_id)===mode;
  const groups = Dex.progress(rows,catalogue,include);
  const stats = groups.get(region);
  el('entries').setAttribute('aria-pressed',String(!dashboard));
  el('regions').setAttribute('aria-pressed',String(dashboard));
  el('region').replaceChildren(...Array.from(groups.keys(),v=>new Option(v || 'All regions',v)));
  el('region').value=region;
  el('scope').textContent = region || 'All regions';
  el('total').textContent = stats.caught+' / '+stats.total+' caught';
  el('bar').max=stats.total || 1;
  el('bar').value=stats.caught;
  el('detail').textContent = stats.total ? (100*stats.caught/stats.total).toFixed(1)+'% · '+breakdown(stats) : 'No species match this release filter.';
  if (dashboard) {
    const cards = el('cards');
    cards.replaceChildren();
    for (const [name,g] of groups) {
      if (!name) continue;
      const card=document.createElement('button'), title=document.createElement('span');
      const counts=document.createElement('b'), bar=document.createElement('progress'), note=document.createElement('small');
      counts.textContent=g.caught+' / '+g.total;
      title.append(name,counts);
      bar.max=g.total || 1;
      bar.value=g.caught;
      note.textContent=g.total ? breakdown(g) : 'No matching species';
      card.append(title,bar,note);
      card.onclick=()=>showView(false,name);
      cards.append(card);
    }
    return;
  }
  // Expose unreleased species even before a scan, without fabricating collection rows.
  const source = mode==='unreleased' ? Dex.overlay(rows,catalogue) : rows;
  const all=Dex.select(source.filter(include),region,'','');
  const list=el('list');
  list.replaceChildren();
  const subset=Dex.select(el('filter').value ? all.filter(r=>r.status) : all,'',el('filter').value,el('query').value.trim());
  if (!subset.length) list.textContent=all.length ? 'No matching entries.' : 'No saved entries here. Scan or import to begin.';
  for(const r of subset){
    const article=document.createElement('article'), label=document.createElement('div'), note=document.createElement('small'), button=document.createElement('button');
    label.textContent='#'+String(r.dex_id).padStart(4,'0')+'  '+r.name;
    note.textContent=r.region+' · '+releaseNames[Releases.status(r.dex_id)]+(!r.caught && r.evolve_from ? ' · '+r.evolve_from+' · '+r.requirement+' · '+r.standard_candy+' candy':'');
    label.append(note);
    if (!r.status) {
      note.textContent += ' · Unrecorded';
      article.append(label);
      list.append(article);
      continue;
    }
    button.textContent={caught:'Caught',seen_only:'Seen only',unseen:'Unseen',unknown:'Unknown'}[r.status];
    button.onclick=()=>{
      const status={unseen:'seen_only',seen_only:'caught',caught:'unseen',unknown:'seen_only'}[r.status];
      if(!confirm('Change '+r.name+' to '+status.replace('_',' ')+'?')) return;
      try { save(rows.map(x=>x===r?{...x,status,caught:status==='caught',seen:status!=='unseen'}:x)); }
      catch(e) { alert(e.message); }
    };
    article.append(label,button);list.append(article);
  }
}
function importText(text){
  try {
    const {next,added,updated,unchanged}=Backup.preview(rows,text,Dex);
    if (!added && !updated) return hint('Already up to date. '+unchanged+' unchanged.');
    if (!confirm('Merge into your collection?\n\n'+added+' new · '+updated+' updated · '+unchanged+' unchanged\n'+
      next.length+' entries after import. Existing catches and sightings are kept.'))
      return hint('Import canceled. No changes saved.');
    save(next);
    hint('Import complete. '+rows.length+' entries saved.');
  } catch(e) { hint(e instanceof SyntaxError ? 'Invalid JSON or CSV metadata. No changes saved.' : e.message); }
}
el('add').onclick=()=>window.Android ? Android.pick() : el('file').click();
el('file').onchange=async e=>{
  const file=e.target.files[0];
  if (!file) return;
  try {
    Backup.checkSize(file.size);
    importText(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
  } catch(err) { hint('Cannot read file. Choose UTF-8 JSON or CSV up to 16 MiB.'); }
  finally { e.target.value=''; }
};
el('backup').onclick=()=>{
  if(!rows.length) return hint('Import entries before backing up.');
  el('formats').hidden=!el('formats').hidden;
};
for (const format of ['json','csv']) {
  el(format).onclick=()=>{
    try {
      const text=Backup.encode(rows,format);
      el('formats').hidden=true;
      if(window.Android) return Android.exportBackup(text,format);
      const a=document.createElement('a');
      const type=format==='csv' ? 'text/csv;charset=utf-8' : 'application/json';
      a.href=URL.createObjectURL(new Blob([text],{type}));
      a.download='DexBackup.'+format;
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    } catch(e) { hint(e.message); }
  };
}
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
      note.textContent = (r.identity?.region || 'Unknown')+' · '+releaseNames[Releases.status(r.dex_id)]+' · '+(labels[r.status] || r.status)+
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
