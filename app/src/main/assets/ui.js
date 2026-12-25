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
function save(next, source, repair=null) {
  if (storageLocked) throw Error('Saved data needs recovery. No changes saved.');
  baseline = repair ? Backup.replaceRegion(localStorage,repair,baseline) : Backup.commit(localStorage,next,baseline);
  try { ProgressHistory.record(localStorage,rows,next,source,Dex); }
  catch { alert('Collection saved. This change could not be added to history.'); }
  rows=next;
  publishProgress();
  render();
}
const catalogue = speciesNames.map((_,i) => species(i+1));
function publishProgress() {
  if (storageLocked || typeof window.Android?.updateProgress!=='function') return;
  const stats=Dex.widgetProgress(rows,catalogue);
  try { Android.updateProgress(stats.caught,stats.seen,stats.total); }
  catch { hint('Widget refresh failed. Reopen the tracker to retry.'); }
}
publishProgress();
const releaseNames = {released:'Released',unreleased:'Unreleased',unknown:'Release unknown'};
el('asof').textContent = 'Species debuts · '+Releases.date+' · Includes past events';
el('release').onchange = render;
function breakdown(stats) {
  return stats.seen_only+' seen only · '+stats.unseen+' unseen · '+stats.unknown+' unknown · '+stats.unrecorded+' unrecorded';
}
const extraPanels=['travel','history','events','raids','eggs'];
function selectPanel(panel) {
  for (const name of extraPanels) {
    el(name+'Panel').hidden=name!==panel;
    el(name+'Tab').setAttribute('aria-pressed',String(name===panel));
  }
}
function showView(dashboard, region='') {
  selectPanel(null);
  el('summary').hidden=false;
  el('dashboard').hidden = !dashboard;
  el('collection').hidden = dashboard;
  if (!dashboard) {
    el('region').value = region;
    el('method').value = el('filter').value = el('query').value = '';
    el('registeredOnly').checked=false;
    el('unrecorded').checked=false;
  }
  render();
  window.scrollTo(0,0);
}
el('regions').onclick = () => showView(true);
el('entries').onclick = () => showView(false);
function openPanel(panel) {
  for (const id of ['dashboard','collection','summary']) el(id).hidden=true;
  for (const id of ['entries','regions']) el(id).setAttribute('aria-pressed','false');
  selectPanel(panel);
  render();
  window.scrollTo(0,0);
}
for (const name of extraPanels) el(name+'Tab').onclick=()=>openPanel(name);
el('continent').replaceChildren(new Option('All continents',''),...Travel.continents.map(name=>new Option(name,name)));
function updateCountries() {
  const countries=Travel.countries(el('continent').value);
  el('destination').replaceChildren(new Option('All countries and territories',''),...countries.map(name=>new Option(name,name)));
}
updateCountries();
el('continent').onchange=()=>{
  updateCountries();
  renderTravel();
};
el('destination').onchange=el('travelStatus').onchange=renderTravel;

function renderTravel() {
  const continent=el('continent').value;
  const destination=el('destination').value;
  const filter=el('travelStatus').value;
  const plan=Travel.plan(rows,continent,destination);
  el('placeName').textContent=destination || continent || 'Worldwide';
  el('travelCounts').textContent=['Caught','Missing','Unrecorded'].map(status=>
    plan.filter(item=>item.status===status).length+' '+status.toLowerCase()).join(' · ');
  const list=el('travelList');
  list.replaceChildren();
  for (const item of plan) {
    if (filter && item.status!==filter) continue;
    const article=document.createElement('article');
    const label=document.createElement('div');
    const status=document.createElement('b');
    label.textContent='#'+String(item.id).padStart(4,'0')+'  '+item.name;
    status.textContent=item.status;
    const forms=(destination || continent) ? item.forms.join(' / ') : '';
    for (const text of [forms,item.region,item.methods.join(' · '),item.evolution]) {
      if (!text) continue;
      const note=document.createElement('small');
      note.textContent=text;
      label.append(note);
    }
    article.append(label,status);
    list.append(article);
  }
  if (!list.childElementCount) list.textContent='No matching regional species.';
}

function render(){
  if (!el('eggsPanel').hidden) return renderEggs();
  if (!el('raidsPanel').hidden) return renderRaids();
  if (!el('eventsPanel').hidden) return renderEvents();
  if (!el('travelPanel').hidden) return renderTravel();
  if (!el('historyPanel').hidden) return renderHistory();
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
  const filter = el('filter').value;
  const planning=filter==='missing';
  el('guide').hidden=!planning;
  const includeUnrecorded=planning && el('unrecorded').checked;
  const browse = includeUnrecorded || filter==='unseen' || (mode==='unreleased' && !filter);
  const source = browse ? Dex.overlay(rows,catalogue) : rows;
  const all=Dex.select(source.filter(include),region,'','');
  const list=el('list');
  list.replaceChildren();
  const results=Dex.select(filter && !planning ? all.filter(r=>r.status) : all,'',filter,el('query').value.trim());
  const evolving=planning && el('method').value==='Evolution';
  el('evolutionOptions').hidden=!evolving;
  el('pastEncounters').hidden=evolving;
  let subset=planning ? Acquisition.missing(results,el('method').value,includeUnrecorded)
    : results.map(row=>({row}));
  if (evolving) subset=Acquisition.recommendations(subset,rows,el('registeredOnly').checked);
  if (planning) {
    const recorded=subset.filter(item=>item.row.status).length;
    el('matches').textContent=recorded+' missing'+(includeUnrecorded ? ' · '+(subset.length-recorded)+' unrecorded' : '');
  }
  if (!subset.length) list.textContent=all.length ? 'No matching entries.' : 'No saved entries here. Scan or import to begin.';
  for(const {row:r,methods,summary} of subset){
    const article=document.createElement('article'), label=document.createElement('div'), note=document.createElement('small'), button=document.createElement('button');
    label.textContent='#'+String(r.dex_id).padStart(4,'0')+'  '+r.name;
    const release=Releases.status(r.dex_id);
    const extras=!evolving && !r.caught && release!=='unreleased' && r.evolve_from
      ? [!planning && r.evolve_from,r.requirement,r.standard_candy!=null && r.standard_candy!=='' && r.standard_candy+' candy'].filter(Boolean) : [];
    note.textContent=[r.region,releaseNames[release],...extras].join(' · ');
    label.append(note);
    if (planning && release!=='unreleased') {
      const description=document.createElement('small');
      description.className='route';
      description.textContent=methods.map(m=>m.detail ? m.name+' — '+m.detail : m.name).join(' · ') || 'Method unknown';
      label.append(description);
      if (summary) {
        const advice=document.createElement('small');
        advice.textContent=summary;
        label.append(advice);
      }
    }
    if (!r.status) {
      const badge=document.createElement('small');
      badge.textContent='Unrecorded';
      article.append(label,badge);
      list.append(article);
      continue;
    }
    if (Releases.status(r.dex_id)==='unreleased') {
      button.disabled=true;
      button.textContent='Unseen';
      article.append(label,button);
      list.append(article);
      continue;
    }
    button.textContent={caught:'Caught',seen_only:'Seen only',unseen:'Unseen',unknown:'Unknown'}[r.status];
    button.onclick=()=>{
      const status={unseen:'seen_only',seen_only:'caught',caught:'unseen',unknown:'seen_only'}[r.status];
      if(!confirm('Change '+r.name+' to '+status.replace('_',' ')+'?')) return;
      try { save(rows.map(x=>x===r?{...x,status,caught:status==='caught',seen:status!=='unseen'}:x),'Manual edit'); }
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
    save(next,/^\s*\{/.test(text) ? 'JSON import' : 'CSV import');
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
el('clearData').onclick=()=>{
  if (!confirm('Permanently clear all collection entries, local events, progress history and repair undo on this device? Exported files are kept.')) return;
  try {
    Backup.clearData(localStorage,baseline,ProgressHistory.key,Events.key);
  } catch (error) {
    return hint('Clear could not finish. '+error.message);
  }
  rows=[];
  baseline=null;
  storageLocked=false;
  publishProgress();
  el('undo').hidden=el('formats').hidden=true;
  el('eventForm').reset();
  el('eventList').replaceChildren();
  el('clearData').closest('details').open=false;
  showView(false);
  hint('Tracker data cleared.');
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
for(const id of ['region','filter','query','method','unrecorded','registeredOnly']) el(id).oninput=render;
render();

if (typeof window.Android?.pinProgressWidget==='function') {
  el('pinWidget').hidden=false;
  el('pinWidget').onclick=()=>Android.pinProgressWidget();
}
if (window.Android && typeof Android.scanMedia === 'function') {
  el('scan').hidden = false;
  el('scan').onclick = () => Android.scanMedia();
}

function quantity(n, singular, plural=singular+'s') {
  return n+' '+(n===1 ? singular : plural);
}
const undo = el('undo');
if (!storageLocked) undo.hidden = !localStorage.getItem(Backup.undoKey);
undo.onclick = () => {
  try {
    const snapshot = JSON.parse(localStorage.getItem(Backup.undoKey));
    const next = Dex.undoRepair(rows,snapshot);
    if (!confirm('Undo '+quantity(snapshot.changes.length,'change')+' in '+snapshot.region+'?')) return;
    save(next,'Undo repair');
    localStorage.removeItem(Backup.undoKey);
    undo.hidden = true;
    hint('Restored the previous '+snapshot.region+' entries.');
  } catch (e) { alert(e.message); }
};

function reviewScan(report) {
  if (!report.entries.length) return hint('No IDs found. Try a clear portrait capture of the Pokémon grid.');
  const merge = Dex.scanRows(rows,report.entries,species);
  // Keep corrections separate so switching modes cannot enable a downgrade in Merge.
  const replacement = merge.map(r=>({...r,choice:!r.review && r.identity && ['caught','seen_only','unseen'].includes(r.status) ? r.status : 'skip'}));
  const regions = [...new Set(merge.map(r=>r.identity?.region).filter(Boolean))];
  const labels = {caught:'Caught',seen_only:'Seen only',unseen:'Unseen',skip:'Skip',unknown:'Unknown',conflict:'Conflict'};
  const panel = el('review'), mode = el('mode'), target = el('target'), subset = el('subset');
  const verified = el('verified'), apply = el('apply');
  const missing = status => status === 'seen_only' || status === 'unseen';
  let view;

  function update() {
    const compare = mode.value === 'compare', replace = mode.value === 'replace';
    const {selected,missed,different} = view;
    const choices = selected.map(r=>compare ? r.status : r.choice);
    const caught = choices.filter(s=>s==='caught').length;
    const absent = choices.filter(missing).length;
    const count = caught + absent;
    el('counts').textContent = caught+' caught · '+absent+' missing · '+(selected.length-count)+' skipped';
    el('verification').hidden = !replace;
    apply.hidden = compare;
    apply.disabled = !count;
    apply.textContent = 'Save '+count;
    if (replace) {
      const plan = target.value && Dex.repairPlan(rows,selected,target.value);
      apply.textContent = 'Replace';
      apply.disabled = !plan || !plan.changes.length || !verified.checked;
      el('reviewHelp').textContent = plan ?
        quantity(plan.changes.length,'change')+' · '+quantity(plan.lost,'catch','catches')+' removed · '+quantity(missed.length,'saved ID')+' not scanned. Skipped and missed entries stay unchanged.' :
        'Choose one region to repair.';
    } else {
      el('reviewHelp').textContent = compare ?
        'Read only · '+different.length+' new or different · '+quantity(missed.length,'saved ID')+' not scanned.' :
        'Existing catches and sightings are protected. Use Compare to check differences.';
    }
  }

  function draw() {
    const compare = mode.value==='compare', replace = mode.value==='replace';
    const list = el('estimates');
    list.replaceChildren();
    const filter = subset.value;
    const differences = new Set(view.different);
    for (const r of view.selected) {
      const value = compare ? r.status : r.choice;
      if (filter==='review' && !r.review) continue;
      if (filter==='diff' && !differences.has(r)) continue;
      if (filter==='missing' && !missing(value)) continue;
      if (filter==='caught' && value!=='caught') continue;
      if (filter==='skip' && (compare ? !['caught','seen_only','unseen'].includes(value) : value!=='skip')) continue;
      const item = document.createElement('article'), label = document.createElement('div');
      if (differences.has(r)) item.className='changed';
      const name = '#'+String(r.dex_id).padStart(4,'0')+' '+(r.identity?.name || 'Unsupported ID');
      label.textContent = name;
      const note = document.createElement('small');
      note.textContent = (r.identity?.region || 'Unknown')+' · '+releaseNames[Releases.status(r.dex_id)]+
        ' · '+(r.review ? 'Check · ' : '')+(r.clear ?? r.samples)+' clear at '+(r.ms/1000).toFixed(1)+'s';
      const states = document.createElement('small');
      states.textContent = (r.identity?.status ? 'Saved '+labels[r.identity.status] : 'Not saved')+' → Scan '+labels[r.status];
      label.append(states,note);
      item.append(label);
      if (!compare) {
        const menu = document.createElement('select');
        menu.setAttribute('aria-label',name);
        for (const key of ['caught','seen_only','unseen','skip']) {
          const option = new Option(labels[key],key);
          option.disabled = (Releases.status(r.dex_id)==='unreleased' && !['skip','unseen'].includes(key)) ||
            !replace && ((key==='unseen' && r.identity?.seen) || (key==='seen_only' && r.identity?.caught));
          menu.add(option);
        }
        menu.value = r.choice;
        menu.disabled = !r.identity;
        menu.onchange = () => { r.choice = menu.value; verified.checked=false; update(); };
        item.append(menu);
      }
      list.append(item);
    }
    if (compare && (!filter || filter==='diff')) {
      for (const r of view.missed) {
        const item = document.createElement('article');
        item.textContent = '#'+r.dex_id+' '+r.name+' · '+labels[r.status]+' · Not scanned';
        list.append(item);
      }
    }
    if (!list.childElementCount) list.textContent='No matching entries.';
    panel.scrollTop=0;
  }

  function refresh() {
    verified.checked=false;
    el('scanError').textContent='';
    const replace = mode.value==='replace';
    const review = replace ? replacement : merge;
    view = Dex.compareScan(rows,replace && !target.value ? [] : review,target.value);
    const gaps=Dex.scanGaps(view.selected);
    const checks=view.selected.filter(r=>r.review).length;
    el('scanWarnings').textContent=[
      checks ? checks+' need review · skipped by default' : '',
      gaps.length ? 'Not scanned: '+gaps.slice(0,5).join(', ')+(gaps.length>5 ? '…' : '') : ''
    ].filter(Boolean).join(' · ');
    update();
    draw();
  }
  function changeMode() {
    const prior = target.value;
    const replace = mode.value==='replace';
    target.replaceChildren(new Option(replace ? 'Choose region' : 'All regions',''),...regions.map(v=>new Option(v,v)));
    target.value = prior || (replace && regions.length===1 ? regions[0] : '');
    subset.value=mode.value==='compare' ? 'diff' : '';
    refresh();
  }
  function close() {
    panel.hidden=true;
    el('tracker').hidden=false;
    el('estimates').replaceChildren();
    apply.onclick=el('discard').onclick=subset.onchange=mode.onchange=target.onchange=verified.onchange=null;
    el('scan').focus();
  }
  el('frames').textContent=report.analyzed+' analyzed'+(report.extra ? ' ('+report.extra+' extra)' : '')+' · '+report.duplicates+' duplicates · '+report.skipped+' unreadable';
  mode.value='merge';
  target.replaceChildren();
  mode.onchange=changeMode;
  target.onchange=refresh;
  subset.onchange=draw;
  verified.onchange=update;
  el('discard').onclick=close;
  apply.onclick=()=>{
    try {
      if (storageLocked) throw Error('Saved data needs recovery. No changes saved.');
      if (mode.value==='compare') return;
      if (mode.value==='replace') {
        if (!verified.checked || !target.value) return;
        const plan=Dex.repairPlan(rows,view.selected,target.value);
        if (!confirm('Repair '+plan.region+'?\n'+quantity(plan.changes.length,'change')+' including '+quantity(plan.added,'new entry','new entries')+'. '+
          quantity(plan.lost,'catch','catches')+' removed.\nAll changes in this region apply, including filtered rows. This replaces the previous undo copy.')) return;
        save(plan.next,'Region repair',plan);
        undo.hidden=false;
        hint(plan.region+' repaired. '+quantity(plan.changes.length,'entry','entries')+' changed.');
      } else {
        save(Dex.applyScan(rows,view.selected),'Scan');
        hint('Scan saved. '+rows.length+' entries in your collection.');
      }
      close();
    } catch(e) { el('scanError').textContent=e.message; }
  };
  el('tracker').hidden=true;
  panel.hidden=false;
  changeMode();
  el('discard').focus();
}

function renderHistory() {
  const empty=el('historyEmpty'), controls=el('historyControls');
  controls.hidden=true;
  empty.hidden=false;
  let points;
  try { points=ProgressHistory.read(localStorage); }
  catch { empty.textContent='History unavailable. Your collection is separate.'; return; }
  if (points.length<2) return;
  empty.hidden=true;
  controls.hidden=false;
  const from=el('historyFrom'), to=el('historyTo'), region=el('historyRegion');
  const option=(point,i)=>new Option((i+1)+' · '+point.source+' · '+new Date(point.time).toLocaleString(),i);
  to.replaceChildren(...points.map(option).slice(1).reverse());
  function setRange() {
    const end=Number(to.value);
    from.replaceChildren(...points.slice(0,end).map(option).reverse());
    showChanges();
  }
  function showChanges() {
    const a=points[Number(from.value)], b=points[Number(to.value)];
    const prior=region.value;
    const names=new Set([...a.data,...b.data].map(r=>r[2]));
    region.replaceChildren(new Option('All regions',''),...[...names].sort().map(name=>new Option(name,name)));
    if(names.has(prior)) region.value=prior;
    const {previous,current,changes}=ProgressHistory.compare(a,b,region.value);
    const delta=current-previous;
    el('historyCount').textContent=previous+' → '+current+' ('+(delta>0?'+':'')+delta+')';
    const gained=changes.filter(r=>r.status==='caught').length;
    const lost=changes.filter(r=>r.oldStatus==='caught').length;
    el('historyDelta').textContent=gained+' newly caught · '+lost+' removed · '+quantity(changes.length,'change');
    const list=el('historyChanges');
    list.replaceChildren();
    if(!changes.length) list.textContent='No status changes in this comparison.';
    for(const change of changes) {
      const item=document.createElement('article'), label=document.createElement('div');
      label.textContent='#'+String(change.id).padStart(4,'0')+' '+change.name;
      const note=document.createElement('small');
      note.textContent=change.region+' · '+change.oldStatus.replace('_',' ')+' → '+change.status.replace('_',' ');
      label.append(note);
      item.append(label);
      if(change.status==='caught') {
        const badge=document.createElement('b');
        badge.textContent='New catch';
        item.append(badge);
      }
      list.append(item);
    }
  }
  to.onchange=setRange;
  from.onchange=region.onchange=showChanges;
  setRange();
}

el('eventPeriod').onchange=el('eventStatus').onchange=renderEvents;
el('eventForm').onsubmit=event=>{
  event.preventDefault();
  try {
    const entry=Events.custom(el('eventName').value,el('eventStart').value,el('eventEnd').value,
      el('eventMethod').value,el('eventNumbers').value);
    const saved=Events.read(localStorage);
    Events.update(localStorage,saved,[...saved,entry]);
    el('eventForm').reset();
    el('addEvent').open=false;
    el('eventPeriod').value=Date.now()>=Date.parse(entry.end) ? 'Ended' : '';
    el('eventStatus').value='';
    renderEvents();
  } catch(error) {
    el('eventError').textContent=error.message;
  }
};

function renderEvents() {
  const list=el('eventList');
  list.replaceChildren();
  el('eventError').textContent='';
  let added=[];
  try { added=Events.read(localStorage); }
  catch { el('eventError').textContent='Local events could not be read. Showing bundled events.'; }
  const period=el('eventPeriod').value;
  const filter=el('eventStatus').value;
  const format=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
  for (const event of Events.calendar(rows,added)) {
    if (period ? event.phase!==period : event.phase==='Ended') continue;
    const header=document.createElement('section');
    const title=document.createElement('strong');
    const dates=document.createElement('small');
    header.textContent=event.phase;
    title.textContent=event.name;
    dates.textContent=format.format(new Date(event.start))+' – '+format.format(new Date(event.end));
    const counts=['Missing','Unrecorded','Caught'].map(status=>
      event.targets.filter(target=>target.status===status).length+' '+status.toLowerCase());
    header.append(title,counts.join(' · '),dates);
    if (event.index!==undefined) {
      const remove=document.createElement('button');
      remove.textContent='Remove local event';
      remove.onclick=()=>{
        if (!confirm('Remove '+event.name+' from this device?')) return;
        try {
          Events.update(localStorage,added,added.filter((_,index)=>index!==event.index));
          renderEvents();
        } catch(error) { el('eventError').textContent=error.message; }
      };
      header.append(remove);
    }
    list.append(header);
    const matches=event.targets.filter(target=>filter==='all' ||
      (filter ? target.status===filter : target.status!=='Caught'));
    if (!matches.length) list.append('No matching encounters.');
    for (const target of matches) {
      const article=document.createElement('article');
      const label=document.createElement('div');
      const method=document.createElement('small');
      const status=document.createElement('span');
      label.textContent='#'+String(target.id).padStart(4,'0')+'  '+target.name;
      method.textContent=target.methods.join(' · ');
      status.textContent=target.status;
      label.append(method);
      article.append(label,status);
      list.append(article);
    }
  }
  if (!list.childElementCount) list.textContent='No events for these dates. Add a local event or change the date filter.';
}
for (const tier of Events.raidMethods) {
  el('raidTier').append(new Option(tier==='Raids' ? 'Unspecified tier' : tier,tier));
  if (tier!=='Raids') el('eventMethod').append(new Option(tier,tier));
}
for (const id of ['raidPeriod','raidTier','raidStatus']) el(id).onchange=renderRaids;
el('addRaid').onclick=()=>{
  openPanel('events');
  el('addEvent').open=true;
  el('eventMethod').value=el('raidTier').value || 'Raids';
  el('eventName').focus();
};
function renderRaids() {
  const list=el('raidList');
  list.replaceChildren();
  let added=[];
  el('raidError').textContent='';
  try { added=Events.read(localStorage); }
  catch { el('raidError').textContent='Local events could not be read. Showing bundled rotations.'; }
  const now=Date.now();
  const format=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
  const end=new Date(Events.raidEnd);
  el('raidCoverage').textContent=now>=end.getTime() ? 'Bundled schedule ended '+format.format(end)+'. Add local rotations for newer dates.' :
    'Offline schedule through '+format.format(end);
  const period=el('raidPeriod').value;
  const tier=el('raidTier').value;
  const status=el('raidStatus').value;
  const rotations=Events.raids(rows,added,now).filter(boss=>boss.phase===period && (!tier || boss.tier===tier));
  const species=new Map(rotations.map(boss=>[boss.id,boss.status]));
  const statuses=[...species.values()];
  el('raidCounts').textContent=['Missing','Unrecorded','Caught'].map(value=>
    statuses.filter(item=>item===value).length+' '+value.toLowerCase()).join(' · ');
  for (const boss of rotations) {
    if (status && boss.status!==status) continue;
    const article=document.createElement('article');
    const title=document.createElement('b');
    const detail=document.createElement('small');
    const time=document.createElement('small');
    title.textContent=boss.name+' · '+boss.status;
    if (boss.status==='Missing') title.className='missing';
    detail.textContent=boss.tier+' · '+boss.source;
    time.textContent=(period==='Active' ? 'Ends ' : format.format(new Date(boss.start))+' – ')+format.format(new Date(boss.end));
    article.append(title,detail,time);
    list.append(article);
  }
  if (!list.childElementCount) list.textContent='No matching raids in this schedule.';
}
for (const method of Events.eggMethods) {
  el('eggDistance').append(new Option(method==='Eggs' ? 'Unspecified distance' : method,method));
  if (method!=='Eggs') el('eventMethod').append(new Option(method,method));
}
for (const id of ['eggPeriod','eggDistance','eggSource','eggStatus']) el(id).onchange=renderEggs;
el('addEggs').onclick=()=>{
  openPanel('events');
  el('addEvent').open=true;
  el('eventMethod').value=el('eggDistance').value || 'Eggs';
  el('eventName').focus();
};
function renderEggs() {
  const list=el('eggList');
  list.replaceChildren();
  let added=[];
  el('eggError').textContent='';
  try { added=Events.read(localStorage); }
  catch { el('eggError').textContent='Local events could not be read. Showing bundled pools.'; }
  const now=Date.now();
  const end=new Date(Events.eggEnd);
  el('eggCoverage').textContent=now>=end.getTime() ? 'Season ended. Add a local egg pool for newer dates.' :
    'Offline snapshot · Dec 24, 2026 · Season ends Mar 1, 2027 at 10 am local time';
  const distance=el('eggDistance').value;
  const status=el('eggStatus').value;
  const pools=Events.eggs(rows,added,now).filter(pool=>pool.phase===el('eggPeriod').value &&
    (!distance || distance===pool.method));
  const sources=new Set(pools.map(pool=>pool.source));
  const menu=el('eggSource');
  const previous=menu.value;
  menu.replaceChildren(new Option('All sources',''),...Array.from(sources,name=>new Option(name,name)));
  if (sources.has(previous)) menu.value=previous;
  const counts=new Map();
  for (const pool of pools) {
    if (menu.value && menu.value!==pool.source) continue;
    for (const target of pool.targets) counts.set(target.id,target.status);
    const matches=pool.targets.filter(target=>!status || target.status===status);
    if (!matches.length) continue;
    const article=document.createElement('article');
    const title=document.createElement('h3');
    title.textContent=pool.method+' · '+pool.name;
    article.append(title);
    if (pool.source==='Event' || pool.source==='Local') {
      const note=document.createElement('small');
      note.textContent=new Date(pool.start).toLocaleString()+' – '+new Date(pool.end).toLocaleString();
      article.append(note);
    }
    const group=document.createElement('ul');
    for (const target of matches) {
      const item=document.createElement('li');
      const state=document.createElement(target.status==='Missing' ? 'b' : 'span');
      state.textContent=target.status;
      item.append([target.form,target.name].filter(Boolean).join(' '),state);
      group.append(item);
    }
    article.append(group);
    list.append(article);
  }
  const values=[...counts.values()];
  el('eggCounts').textContent=['Missing','Unrecorded','Caught'].map(state=>
    values.filter(value=>value===state).length+' '+state.toLowerCase()).join(' · ');
  if (!list.childElementCount) list.textContent='No matching hatches in this schedule.';
}
function refreshEvents() {
  if (!document.hidden && !el('eggsPanel').hidden) renderEggs();
  if (!document.hidden && !el('raidsPanel').hidden) renderRaids();
  if (!document.hidden && !el('eventsPanel').hidden) renderEvents();
}
document.addEventListener('visibilitychange',refreshEvents);
setInterval(refreshEvents,60000);
