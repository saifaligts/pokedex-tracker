// Both file types use the same validation, preview and single-key commit.
const Backup = (() => {
  const limit = 16 * 1024 * 1024;
  const required = ['dex_id','name','region','caught'];
  const flags = ['caught','seen','shiny','lucky','xxl','xxs','perfect_iv'];
  const fields = [...required,'seen','status','evolve_from','requirement','standard_candy',...flags.slice(2)];
  const extra = '_dex_extra_v1';
  function checkSize(bytes) {
    if (bytes > limit) throw Error('File exceeds 16 MiB. No changes saved.');
  }

  // Quoted fields can span physical lines. Reject unfinished quotes and ragged rows.
  function* records(text) {
    let row = [], i = 0;
    while (i < text.length) {
      let value = '';
      if (text[i] === '"') {
        i++;
        for (;;) {
          const end = text.indexOf('"',i);
          if (end < 0) throw Error('Unclosed CSV quote.');
          value += text.slice(i,end);
          i = end + 1;
          if (text[i] !== '"') break;
          value += '"';
          i++;
        }
      } else {
        const start = i;
        while (i < text.length && !',\r\n"'.includes(text[i])) i++;
        value = text.slice(start,i);
      }
      row.push(value);
      if (row.length > 256) throw Error('Too many CSV columns.');
      const separator = text[i++];
      if (separator === ',') {
        if (i === text.length) {
          if (row.length >= 256) throw Error('Too many CSV columns.');
          yield [...row,''];
        }
        continue;
      }
      if (separator === '\r' && text[i] === '\n') i++;
      if (separator && separator !== '\r' && separator !== '\n') throw Error('Invalid CSV quoting.');
      if (row.length > 1 || value.trim()) yield row;
      row = [];
    }
  }

  function parseCsv(text) {
    const entries = [];
    let headers;
    for (const cells of records(text)) {
      if (!headers) {
        headers = cells.map(s=>s.trim());
        if (new Set(headers).size !== headers.length || headers.includes('') ||
            !required.every(k=>headers.includes(k))) throw Error('CSV needs unique headers including dex_id, name, region and caught.');
        continue;
      }
      if (cells.length !== headers.length) throw Error('Wrong column count at CSV record '+(entries.length+2));
      const row = Object.create(null);
      let metadata = {};
      cells.forEach((raw,index)=>{
        const key = headers[index];
        if (raw === '') return;
        let value = raw;
        if (key === extra) {
          metadata = JSON.parse(raw);
          if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) throw Error('Invalid CSV metadata.');
          return;
        }
        if (flags.includes(key)) {
          if (!/^(true|false|1|0)$/i.test(raw.trim())) throw Error('Invalid boolean for '+key);
          value = /^(true|1)$/i.test(raw.trim());
        } else if (key === 'dex_id' || key === 'standard_candy') {
          if (!/^\d+$/.test(raw.trim()) || !Number.isSafeInteger(Number(raw))) throw Error('Invalid '+key);
          value = Number(raw);
        } else if (headers.includes(extra) && raw.startsWith("'")) value = raw.slice(1);
        row[key] = value;
      });
      for (const [key,value] of Object.entries(metadata)) {
        if (required.includes(key) || key in row) throw Error('Conflicting CSV metadata.');
        row[key] = value;
      }
      entries.push(row);
    }
    return {entries};
  }

  const quote = v => '"'+String(v).replace(/"/g,'""')+'"';
  function csvRow(row) {
    const metadata = Object.create(null);
    for (const [key,value] of Object.entries(row)) {
      const numeric = key === 'standard_candy' || key === 'dex_id';
      const plain = numeric ? Number.isSafeInteger(value) && value >= 0
        : flags.includes(key) ? typeof value === 'boolean' : typeof value === 'string';
      if (!fields.includes(key) || !plain || value === '') metadata[key] = value;
    }
    const cells = fields.map(k=>{
      if (!(k in row) || k in metadata) return '';
      const v = String(row[k]);
      // Protect spreadsheet readers and reversibly escape existing apostrophes.
      return quote(/^['\t\r\n]|^\s*[=+@-]/.test(v) ? "'"+v : v);
    });
    return [...cells,quote(JSON.stringify(metadata))].join(',');
  }

  function encode(rows, format) {
    if (!rows.length) throw Error('No saved entries to export.');
    const text = format === 'csv'
      ? '\uFEFF'+[fields.concat(extra).join(','),...rows.map(csvRow)].join('\r\n')
      : JSON.stringify({entries:rows});
    checkSize(new TextEncoder().encode(text).length);
    return text;
  }

  function preview(current, text, dex) {
    checkSize(new TextEncoder().encode(text).length);
    text = text.replace(/^\uFEFF/,'');
    const input = /^\s*[{[]/.test(text) ? JSON.parse(text) : parseCsv(text);
    const next = dex.merge(current,input);
    const old = new Map(current.map(r=>[r.dex_id,r]));
    // CSV columns can reorder keys without changing a saved entry.
    const updated = next.filter(r=>{
      const prior = old.get(r.dex_id);
      return prior && Object.keys(r).some(key=>JSON.stringify(prior[key]) !== JSON.stringify(r[key]));
    }).length;
    const added = next.length-current.length;
    return {next,added,updated,unchanged:input.entries.length-added-updated};
  }
  function commit(storage, next, baseline) {
    const text = JSON.stringify(next);
    // Keep the compact JSON backup within the same import limit.
    checkSize(new TextEncoder().encode(text).length + 12);
    if (storage.getItem('dex1') !== baseline) throw Error('Collection changed. Reload before saving.');
    try { storage.setItem('dex1',text); }
    catch { throw Error('Storage unavailable or full. No changes saved.'); }
    return text;
  }
  const undoKey = 'dexRepair1';
  function replaceRegion(storage, plan, baseline) {
    if (!plan.changes.length) throw Error('No changes selected.');
    if (storage.getItem('dex1') !== baseline) throw Error('Collection changed. Reload before saving.');
    const previous = storage.getItem(undoKey);
    const snapshot = JSON.stringify({region:plan.region,changes:plan.changes});
    try { storage.setItem(undoKey,snapshot); }
    catch { throw Error('Cannot save recovery copy. Collection unchanged.'); }
    try { return commit(storage,plan.next,baseline); }
    catch (error) {
      if (previous === null) storage.removeItem(undoKey);
      else storage.setItem(undoKey,previous);
      throw error;
    }
  }
  function clearData(storage, baseline, historyKey, eventsKey) {
    if (storage.getItem('dex1') !== baseline) throw Error('Collection changed. Reload before clearing.');
    if (eventsKey) storage.removeItem(eventsKey);
    storage.removeItem(historyKey);
    storage.removeItem(undoKey);
    storage.removeItem('dex1');
  }
  return {clearData,checkSize,encode,preview,commit,replaceRegion,undoKey};
})();
if (typeof module !== 'undefined') module.exports = Backup;
