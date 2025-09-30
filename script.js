// >>> WEB APP URL iz Apps Scripta (onaj koji se završava na /exec)
const SHEET_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbx5RI4vYZoLdISgwNxa61kJKMGa8qY_b5H81K9VLdlg0wrH4RVrWA_gqPQ-4MKx8Mx2/exec';

// ===== DATUM ZA ODBROJAVANJE =====
const TARGET_DATE = new Date('2025-10-19T15:15:00+02:00');
const END_TIME    = new Date('2025-10-19T15:45:00+02:00');

// ===== MUZIKA =====
const audio = document.getElementById('bgmusic');
const musicToggle = document.getElementById('music-toggle');

function updateMusicUI(){
  if (!musicToggle || !audio) return;
  musicToggle.textContent = audio.paused ? '▶' : '❚❚';
  musicToggle.setAttribute('aria-label', audio.paused ? 'Pusti muziku' : 'Pauziraj muziku');
}
async function tryAutoPlay(){ if (!audio) return; audio.autoplay = true; audio.loop = true; try { await audio.play(); } catch(_) {} updateMusicUI(); }
document.addEventListener('DOMContentLoaded', tryAutoPlay);
window.addEventListener('load', tryAutoPlay);

// pokreni muziku na prvu interakciju VAN dugmeta
function ensurePlayFromGesture(e){
  if (!audio) return;
  if (e?.target?.closest?.('#music-toggle')) return;
  if (audio.paused){ audio.play().catch(()=>{}); updateMusicUI(); }
  window.removeEventListener('pointerdown', ensurePlayFromGesture, true);
  document.removeEventListener('touchstart', ensurePlayFromGesture, {capture:true});
  document.removeEventListener('keydown', ensurePlayFromGesture, true);
}
window.addEventListener('pointerdown', ensurePlayFromGesture, true);
document.addEventListener('touchstart', ensurePlayFromGesture, {capture:true, passive:true});
document.addEventListener('keydown', ensurePlayFromGesture, true);

if (musicToggle){
  musicToggle.addEventListener('click', () => {
    if (!audio) return;
    if (audio.paused){ audio.play().catch(()=>{}); } else { audio.pause(); }
    updateMusicUI();
  });
}
if (audio){
  audio.addEventListener('play',updateMusicUI);
  audio.addEventListener('pause',updateMusicUI);
  audio.addEventListener('canplay',updateMusicUI);
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') tryAutoPlay(); });
}

// ===== ODBROJAVANJE =====
const q = (id) => document.getElementById(id);
function pad2(n){ return String(n).padStart(2,'0'); }
function tick(){
  const now = new Date(); let diff = TARGET_DATE - now; if (diff < 0) diff = 0;
  const sec=Math.floor(diff/1000), days=Math.floor(sec/86400),
        hrs=Math.floor((sec%86400)/3600), mins=Math.floor((sec%3600)/60), secs=sec%60;
  const d=q('cd-dani'), h=q('cd-sati'), m=q('cd-min'), s=q('cd-sec');
  if(d) d.textContent=pad2(days); if(h) h.textContent=pad2(hrs);
  if(m) m.textContent=pad2(mins); if(s) s.textContent=pad2(secs);
}
setInterval(tick, 1000); tick();

// ===== RSVP — upis u Google Sheet (bez WhatsAppa / bez e-maila) =====
const form = document.getElementById('rsvp-form');
if (form){
  const btn = document.getElementById('posalji');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();

    const data = new FormData(form);
    const ime = (data.get('ime') || '').toString().trim();
    const odgovor = (data.get('dolazim') || '').toString(); // "Da" ili "Ne"

    if (!odgovor){ alert('Označi krug na slici (Da ili Ne).'); return; }
    if (!ime){ alert('Unesi ime i prezime.'); return; }

    // optimistično onemogući dugme da izbjegne dupli klik
    if (btn){ btn.disabled = true; btn.textContent = 'Slanje...'; }

    // simple POST ka Apps Script web app (no-cors)
    const body = new URLSearchParams({
      ime, odgovor,
      ref: location.href,
      ua: navigator.userAgent
    }).toString();

    fetch(SHEET_WEBAPP_URL, {
      method: 'POST',
      mode: 'no-cors', // ne čitamo odgovor, samo šaljemo
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    }).catch(()=>{/* ignoriši klijentsku grešku */})
      .finally(() => {
        // poruka korisniku + reset forme
        alert('Hvala! Vaš odgovor je zabilježen.');
        form.reset();
        if (btn){ btn.disabled = false; btn.textContent = 'Potvrdi'; }
      });
  });
}

/* ===== AUTO-FIT za print ===== */
function pxFromVarHeight() {
  const hVar = getComputedStyle(document.documentElement).getPropertyValue('--page-h').trim() || '1200mm';
  const probe = document.createElement('div');
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.height = hVar;
  document.body.appendChild(probe);
  const px = probe.getBoundingClientRect().height;
  document.body.removeChild(probe);
  return px;
}
function fitPageHeight(){
  const page = document.querySelector('.page');
  if (!page) return;
  page.style.setProperty('--page-scale', 1);
  const targetPx  = pxFromVarHeight();
  const contentPx = page.scrollHeight;
  const k = Math.min(1, targetPx / contentPx);
  page.style.setProperty('--page-scale', k);
}
window.addEventListener('load', fitPageHeight);
window.addEventListener('resize', fitPageHeight);
document.querySelectorAll('img').forEach(img=>{
  if (!img.complete) img.addEventListener('load', fitPageHeight, { once:true });
});
new ResizeObserver(fitPageHeight).observe(document.documentElement);
