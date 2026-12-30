'use strict';
const el = id => document.getElementById(id);
const storageKey = 'carnet-peche-v1';
let captures = [];
let editingId = null;
let photo = '';
let photoVersion = 0;
let photoLoading = false;
let storageOK = true;
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error('Format inconnu');
    captures = parsed;
  }
} catch (error) {
  storageOK = false;
  el('message').textContent = 'Impossible de lire les données locales. La sauvegarde est désactivée pour protéger les données existantes.';
}
function save(next) {
  if (!storageOK) return false;
  try { localStorage.setItem(storageKey, JSON.stringify(next)); captures = next; return true; }
  catch { el('message').textContent = 'Sauvegarde impossible. Vérifiez le stockage du navigateur.'; return false; }
}
function showPanel(history) {
  el('form-panel').hidden = history;
  el('history-panel').hidden = !history;
  el('tab-form').classList.toggle('active', !history);
  el('tab-history').classList.toggle('active', history);
  if (history) render();
}
el('tab-form').onclick = () => showPanel(false);
el('tab-history').onclick = () => showPanel(true);
function resetForm() {
  editingId = null;
  el('capture-form').reset();
  setPhoto('');
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString();
  el('date').value = local.slice(0, 10);
  el('time').value = local.slice(11, 16);
  el('form-title').textContent = 'Nouvelle capture';
  el('cancel').hidden = true;
  el('gps-status').textContent = 'Aucune position enregistrée.';
}
function setPhoto(data) {
  photoVersion++;
  photoLoading = false;
  photo = data;
  el('photo-preview').hidden = !data;
  el('photo-remove').hidden = !data;
  if (data) el('photo-preview').src = data;
  else el('photo-preview').removeAttribute('src');
}
el('photo-remove').onclick = () => { el('photo-input').value = ''; setPhoto(''); };
el('photo-input').onchange = async () => {
  const file = el('photo-input').files[0];
  if (!file) return;
  const version = ++photoVersion;
  photoLoading = true;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    if (version === photoVersion) setPhoto(canvas.toDataURL('image/jpeg', 0.72));
  } catch {
    if (version === photoVersion) { photoLoading = false; el('message').textContent = 'Photo illisible. Essayez une image JPEG.'; }
  }
};
el('cancel').onclick = resetForm;
el('gps').onclick = () => {
  if (!navigator.geolocation) { el('gps-status').textContent = 'GPS indisponible dans ce navigateur.'; return; }
  el('gps-status').textContent = 'Recherche de la position…';
  el('gps').disabled = true;
  navigator.geolocation.getCurrentPosition(pos => {
    el('lat').value = pos.coords.latitude.toFixed(6);
    el('lon').value = pos.coords.longitude.toFixed(6);
    el('gps-status').textContent = 'Position relevée, précision estimée à ' + Math.round(pos.coords.accuracy) + ' m.';
    el('gps').disabled = false;
  }, err => {
    el('gps-status').textContent = err.code === 1 ? 'Autorisation de localisation refusée. Vérifiez les réglages du navigateur et HTTPS.' : 'Position indisponible. Réessayez ou saisissez les coordonnées.';
    el('gps').disabled = false;
  }, {enableHighAccuracy: true, timeout: 15000, maximumAge: 0});
};
el('capture-form').onsubmit = event => {
  event.preventDefault();
  if (photoLoading) { el('message').textContent = 'La photo est en cours de préparation.'; return; }
  if (!!el('lat').value !== !!el('lon').value) { el('message').textContent = 'Renseignez la latitude et la longitude ensemble.'; return; }
  const item = {id: editingId || (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2))};
  for (const key of ['date','time','species','place','length','weight','lat','lon','notes']) item[key] = el(key).value.trim();
  item.disposition = document.querySelector('input[name="disposition"]:checked').value;
  item.photo = photo;
  const next = editingId ? captures.map(c => c.id === editingId ? item : c) : [item, ...captures];
  if (!save(next)) return;
  resetForm();
  showPanel(true);
  el('message').textContent = 'Capture enregistrée.';
};
function addText(parent, tag, content) {
  const node = document.createElement(tag); node.textContent = content; parent.append(node); return node;
}
function render() {
  el('entries').replaceChildren();
  const released = captures.filter(c => c.disposition === 'Remise à l’eau').length;
  const counts = new Map();
  for (const c of captures) {
    const species = c.species.trim().toLocaleLowerCase('fr');
    counts.set(species, (counts.get(species) || 0) + 1);
  }
  const bySpecies = [...counts.entries()].sort((a,b) => b[1]-a[1]).map(([name,n]) => name + ' (' + n + ')').join(' · ');
  el('stats').textContent = captures.length + ' capture(s) · ' + released + ' remise(s) à l’eau · ' + (captures.length-released) + ' gardée(s)' + (bySpecies ? ' — ' + bySpecies : '');
  el('export').disabled = captures.length === 0;
  if (!captures.length) addText(el('entries'), 'p', 'Aucune capture enregistrée.');
  for (const c of [...captures].sort((a,b) => (b.date+b.time).localeCompare(a.date+a.time))) {
    const article = document.createElement('article'); el('entries').append(article);
    addText(article, 'h3', c.species);
    addText(article, 'p', [c.date, c.time, c.disposition].filter(Boolean).join(' · '));
    if (c.place) addText(article, 'p', 'Lieu : ' + c.place);
    const measures = [c.length && c.length+' cm', c.weight && c.weight+' kg'].filter(Boolean).join(' · ');
    if (measures) addText(article, 'p', measures);
    if (c.lat && c.lon) {
      const link = addText(article, 'a', 'Voir le point GPS');
      link.href = 'https://www.google.com/maps?q=' + encodeURIComponent(c.lat + ',' + c.lon);
      link.target = '_blank'; link.rel = 'noopener noreferrer';
    }
    if (c.notes) addText(article, 'p', 'Notes : ' + c.notes);
    if (c.photo && /^data:image\/jpeg;base64,/.test(c.photo)) {
      const img = document.createElement('img'); img.src = c.photo; img.alt = 'Photo de la capture'; article.append(img);
    }
    const edit = addText(article, 'button', 'Modifier'); edit.className = 'secondary';
    edit.onclick = () => {
      resetForm(); editingId = c.id;
      setPhoto(c.photo || '');
      for (const key of ['date','time','species','place','length','weight','lat','lon','notes']) el(key).value = c[key] || '';
      for (const radio of document.querySelectorAll('input[name="disposition"]')) radio.checked = radio.value === c.disposition;
      el('form-title').textContent = 'Modifier la capture'; el('cancel').hidden = false;
      if (c.lat && c.lon) el('gps-status').textContent = 'Coordonnées enregistrées.';
      el('message').textContent = ''; showPanel(false);
    };
    const del = addText(article, 'button', 'Supprimer'); del.className = 'danger';
    del.onclick = () => {
      if (confirm('Supprimer définitivement cette capture ?') && save(captures.filter(x => x.id !== c.id))) {
        if (editingId === c.id) resetForm(); render(); el('message').textContent = 'Capture supprimée.';
      }
    };
  }
}
el('export').onclick = () => {
  if (!captures.length) return;
  try {
    const rows = [['Date','Heure','Espèce','Lieu','Longueur (cm)','Poids (kg)','Sort','Latitude','Longitude','Notes'],
      ...captures.map(c => [c.date,c.time,c.species,c.place,c.length === '' ? '' : Number(c.length),c.weight === '' ? '' : Number(c.weight),c.disposition,c.lat === '' ? '' : Number(c.lat),c.lon === '' ? '' : Number(c.lon),c.notes])];
    const url = URL.createObjectURL(makeWorkbook(rows));
    const a = document.createElement('a'); a.href = url; a.download = 'carnet-peche-' + new Date().toISOString().slice(0,10) + '.xlsx';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
    el('message').textContent = 'Fichier Excel préparé pour téléchargement.';
  } catch { el('message').textContent = 'Export impossible. Réessayez.'; }
};
resetForm(); render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
