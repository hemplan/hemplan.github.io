(() => {
'use strict';
// Which build this is. build.py replaces the object between the markers for each variant.
const VARIANT = /*@VARIANT*/{"id":"home","title":"Hemplan 3D","appUrl":"","storeKey":"hemplan3d.v1","idb":"hemplan3d","collapseKey":"hemplan3d.collapsed","templates":"templates.json"}/*@END*/;
// Extension points. The home build leaves them empty; the work build (src/work/work.js) adds cameras and alarm devices through them.
const HOOKS = { normalize:[], afterLoad:[], planUnder:[], planOver:[], hit:[], toolClick:[], inspector:[], field:[], act:[], del:[], dup:[], key:[], build:[], frame:[], view:[], tools:[], select:[], preframe:[], floor:[], floorVis:[], planBase:[], terrain:[], ground:[], imgLoaded:[], toolDown:[], tip:[] };
// Extra images a variant keeps in IndexedDB: functions st => [[keySuffix, holder]] where holder.src is a data URL
const IMG_SLOTS = [];
const runHooks = (k, ...a) => { for (const f of HOOKS[k]) f(...a); };
const firstHook = (k, ...a) => { for (const f of HOOKS[k]){ const r = f(...a); if (r) return r; } return null; };
/* ============================== helpers ============================== */
const $ = (s, r = document) => r.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const r1 = v => Math.round(v * 10) / 10;
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const fmt = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
const num = (v, d = 0) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
const isHex = c => typeof c === 'string' && /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.test(c.trim());
const normHex = c => { c = c.trim().toLowerCase(); return c.length === 4 ? '#' + c[1]+c[1]+c[2]+c[2]+c[3]+c[3] : c; };

const COLORS = {
  'vit':'#f4f4f1','benvit':'#eee8dc','offwhite':'#eee8dc','krämvit':'#efe7d6','svart':'#1f1f1f','grå':'#8c8d8a','ljusgrå':'#c8c9c5','mörkgrå':'#4a4c4b','antracit':'#383b3d',
  'beige':'#d6c6aa','sand':'#cdb994','brun':'#6b4a33','mörkbrun':'#4a3324','cognac':'#8e4f26','ek':'#c19a6b','ljus ek':'#d4b48a','ljusek':'#d4b48a','vitpigmenterad ek':'#ddcdb4',
  'valnöt':'#5d4030','björk':'#e0c9a0','furu':'#d9b27c','teak':'#9a6a3c','natur':'#d6bf98','bok':'#d8b48c','blå':'#3f5f8a','mörkblå':'#24344f','marinblå':'#22304a','ljusblå':'#9bb7d4',
  'grön':'#4f6b4a','mörkgrön':'#2f4434','olivgrön':'#6b6b3f','salvia':'#9aa88f','röd':'#9e3a32','rosa':'#d9a3a8','gul':'#d8b445','orange':'#d0752e','senap':'#c49a2c','terrakotta':'#b4623f',
  'lila':'#6c5683','turkos':'#3f8f8c','silver':'#bfc3c7','guld':'#c9a54a','mässing':'#b5964f','krom':'#d6d9dc','petrol':'#2f5a62','vinröd':'#6a2430','grafit':'#3c3f41','taupe':'#8b7d6f'
};
function parseColor(text){
  const h = text.match(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i); if (h) return normHex(h[0]);
  const t = text.toLowerCase();
  const names = Object.keys(COLORS).sort((a,b)=>b.length-a.length);
  for (const n of names) if (new RegExp('(^|[^a-zåäö])' + n + '(a|t)?([^a-zåäö]|$)').test(t)) return COLORS[n];
  return null;
}

/* ============================== furniture generators ============================== */
const B = (x, y0, z, w, h, d, ex) => Object.assign({ s:'box', x, y:y0 + h/2, z, w, h, d }, ex || {});
const C = (x, y0, z, dia, h, ex) => Object.assign({ s:'cyl', x, y:y0 + h/2, z, w:dia, h, d:dia }, ex || {});
const DARKWOOD = '#4a3a2c', METAL = '#2e2e2e', LINEN = '#f3f1ec', WARM = '#ffd29a';
const corners = (fn) => [[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b]) => fn(a,b));

function genSofa(W=218, D=90, H=82, seats=3, armW=14, color='#696964', name){
  const legH = 12, baseTop = 40, cushT = 12, seatTop = baseTop + cushT, backD = 18;
  const armH = Math.min(H - 8, 64), iw = W - 2*armW, p = [];
  corners((a,b) => p.push(C(a*(W/2-7), 0, b*(D/2-7), 5, legH, {c:DARKWOOD})));
  p.push(B(0, legH, 0, W, baseTop-legH, D));
  p.push(B(-W/2+armW/2, legH, 0, armW, armH-legH, D), B(W/2-armW/2, legH, 0, armW, armH-legH, D));
  p.push(B(0, baseTop, -D/2+backD/2, iw, Math.max(10, H-6-baseTop), backD));
  const cd = D - backD - 1, cz = -D/2 + backD + cd/2, cw = iw/seats;
  for (let i = 0; i < seats; i++){
    const x = -iw/2 + cw*(i+.5);
    p.push(B(x, baseTop, cz, cw-1.4, cushT, cd));
    p.push(B(x, seatTop, -D/2+backD+7, cw-1.4, Math.max(8, H-seatTop-1), 14));
  }
  return { name: name || (seats===1?'Fåtölj':seats===2?'Tvåsitssoffa':seats===3?'Tresitssoffa':seats+'-sitssoffa'), w:W, d:D, h:H, color, parts:p, joints:[] };
}
function genBed(W=160, L=200, color='#d9d4ca', name){
  const fw = W+6, D = L+10, hb = 5, frameD = D-hb, fz = -D/2+hb+frameD/2, p = [];
  p.push(B(0, 0, -D/2+hb/2, fw, 100, hb));
  p.push(B(0, 14, fz, fw, 20, frameD));
  corners((a,b) => p.push(C(a*(fw/2-5), 0, b<0 ? -D/2+hb+5 : D/2-5, 5, 14, {c:DARKWOOD})));
  p.push(B(0, 34, fz, W, 20, frameD-4, {c:LINEN}));
  const n = W >= 120 ? 2 : 1, pw = W/n - 14;
  for (let i = 0; i < n; i++) p.push(B(-W/2 + (W/n)*(i+.5), 54, -D/2+hb+28, pw, 12, 40, {c:'#ffffff'}));
  p.push(B(0, 54, fz+22, W+2, 6, frameD-56, {c:'#c9d3dc'}));
  return { name: name || (W>=140?'Dubbelsäng '+W:'Säng '+W), w:fw, d:D, h:100, color, parts:p, joints:[] };
}
function genWallBed(W=160, D=45, H=225, color='#f2f1ec', name){
  const py = 15, pz = D/2-3, L = H - py - 8, j = 'bed', p = [];
  p.push(B(-W/2+1.5, 0, 0, 3, H, D), B(W/2-1.5, 0, 0, 3, H, D), B(0, H-3, 0, W-6, 3, D), B(0, 0, -D/2+1, W-6, H-3, 2), B(0, 0, -2, W-6, py-1, D-8));
  p.push(B(0, py, pz+L/2, W-8, 3, L, {j}));
  p.push(B(-(W/2-7), py+3, pz+L/2, 4, 18, L, {j}), B(W/2-7, py+3, pz+L/2, 4, 18, L, {j}));
  p.push(B(0, py+3, pz+L-2, W-18, 18, 4, {j}), B(0, py+3, pz+2, W-18, 18, 4, {j}));
  p.push(B(0, py+4, pz+L/2, W-18, 18, L-8, {c:LINEN, j}));
  p.push(B(0, py+22, pz+25, W-50, 10, 35, {c:'#ffffff', j}));
  p.push(B(0, py-2, pz+L-25, 40, 2, 3, {c:'#555555', j}));
  p.push(B(-(W/2-14), 0, pz+L-10, 4, py, 4, {c:'#666666', j:'legs'}), B(W/2-14, 0, pz+L-10, 4, py, 4, {c:'#666666', j:'legs'}));
  return { name: name || 'Sängskåp', w:W, d:D, h:H, color, parts:p, joints:[
    {id:'bed', label:'Säng', type:'rotate', axis:'x', pivot:[0,py,pz], from:-90, to:0},
    {id:'legs', label:'Sängben', type:'rotate', axis:'x', pivot:[0,py,pz+L-10], from:90, to:0, parent:'bed'} ] };
}
function genDropLeaf(W=130, D=80, H=74, color='#b88a5a', name){
  const cw = Math.round(W*0.36), lw = (W-cw)/2, p = [];
  p.push(B(0, H-3, 0, cw, 3, D), B(0, H-12, 0, cw-4, 9, D-12));
  corners((a,b) => p.push(B(a*(cw/2-4), 0, b*(D/2-6), 4, H-3, 4)));
  p.push(B(-cw/2-lw/2, H-3, 0, lw, 3, D, {j:'vk'}), B(cw/2+lw/2, H-3, 0, lw, 3, D, {j:'hk'}));
  return { name: name || 'Fällbord', w:W, d:D, h:H, color, parts:p, joints:[
    {id:'vk', label:'Vänster klaff', type:'rotate', axis:'z', pivot:[-cw/2,H-3,0], from:90, to:0},
    {id:'hk', label:'Höger klaff', type:'rotate', axis:'z', pivot:[cw/2,H-3,0], from:-90, to:0} ] };
}
function genWardrobe(W=100, D=60, H=200, color='#ffffff', name){
  const n = W >= 90 ? 2 : 1, dw = W/n, p = [], joints = [];
  p.push(B(0, 0, -1, W, H, D-2));
  for (let i = 0; i < n; i++){
    const x0 = -W/2 + dw*i, j = 'd'+i, right = (n===2 && i===1);
    p.push(B(x0+dw/2, 1, D/2-1, dw-0.6, H-2, 2, {j}));
    p.push(B(right ? x0+5 : x0+dw-5, H*0.42, D/2+1.5, 1.5, 25, 2, {c:METAL, j}));
    joints.push(right ? {id:j, label:'Höger dörr', type:'rotate', axis:'y', pivot:[W/2,0,D/2], from:0, to:100}
                      : {id:j, label:n===1?'Dörr':'Vänster dörr', type:'rotate', axis:'y', pivot:[x0,0,D/2], from:0, to:-100});
  }
  return { name: name || 'Garderob', w:W, d:D, h:H, color, parts:p, joints };
}
function genDresser(W=80, D=48, H=90, color='#ffffff', name){
  const n = Math.max(2, Math.round((H-10)/22)), dh = (H-10)/n, p = [], joints = [];
  p.push(B(-(W/2-1), 0, 0, 2, H, D), B(W/2-1, 0, 0, 2, H, D), B(0, H-2, 0, W, 2, D), B(0, 0, -D/2+0.5, W-4, H-2, 1), B(0, 0, 0, W-4, 8, D-2));
  for (let i = 0; i < n; i++){
    const y0 = 8 + dh*i, j = 'l'+i;
    p.push(B(0, y0+0.3, D/2-1, W-4.6, dh-0.6, 2, {j}));
    p.push(B(0, y0+2, -1, W-8, dh-6, D-6, {c:'#e6dfd2', j}));
    p.push(B(0, y0+dh/2-1, D/2+1, 20, 2, 2, {c:METAL, j}));
    joints.push({id:j, label:'Låda '+(n-i), type:'slide', axis:'z', pivot:[0,0,0], from:0, to:Math.round(D*0.7)});
  }
  return { name: name || 'Byrå', w:W, d:D, h:H, color, parts:p, joints };
}
function genTable(W=180, D=90, H=74, color='#b88a5a', name){
  const p = [B(0, H-3, 0, W, 3, D)];
  corners((a,b) => p.push(B(a*(W/2-6), 0, b*(D/2-6), 5, H-3, 5)));
  return { name: name || 'Bord', w:W, d:D, h:H, color, parts:p, joints:[] };
}
function genChair(W=45, D=50, H=82, color='#3a3a3a', name){
  const p = [];
  corners((a,b) => p.push(C(a*(W/2-3), 0, b*(D/2-3), 3, 44)));
  p.push(B(0, 44, 0, W, 4, D), B(0, 48, -D/2+1.5, W, H-48, 3));
  return { name: name || 'Stol', w:W, d:D, h:H, color, parts:p, joints:[] };
}
function genShelf(W=80, D=30, H=200, color='#ffffff', name){
  const p = [B(-(W/2-1), 0, 0, 2, H, D), B(W/2-1, 0, 0, 2, H, D), B(0, H-2, 0, W-4, 2, D), B(0, 0, 0, W-4, 6, D), B(0, 0, -D/2+0.5, W-4, H, 1)];
  const n = Math.max(1, Math.round(H/38) - 1);
  for (let i = 1; i <= n; i++) p.push(B(0, 6 + (H-8)*i/(n+1), 0.5, W-4, 2, D-1));
  return { name: name || 'Bokhylla', w:W, d:D, h:H, color, parts:p, joints:[] };
}
function genDesk(W=120, D=60, H=74, color='#ffffff', name){
  return { name: name || 'Skrivbord', w:W, d:D, h:H, color, joints:[], parts:[
    B(0, H-3, 0, W, 3, D), B(-(W/2-1.5), 0, 0, 3, H-3, D), B(W/2-1.5, 0, 0, 3, H-3, D), B(0, H-30, -D/2+4, W-6, 25, 2) ] };
}
function genTv(W=160, D=40, H=50, color='#ffffff', name){
  return { name: name || 'TV-bänk', w:W, d:D, h:H, color, joints:[], parts:[
    B(0, 8, 0, W, H-8, D), B(0, 0, 0, W-12, 8, D-8, {c:METAL}), B(0, H-2, D/2+0.2, W-4, 0.6, 0.4, {c:'#c9c9c5'}) ] };
}
function genRug(W=200, D=300, color='#cfc6b8', name){
  return { name: name || 'Matta', w:W, d:D, h:1, color, joints:[], parts:[B(0, 0, 0, W, 1, D)] };
}
function genFloorLamp(W=42, H=160, color='#2e2e2e', name, shade='#f1ead9'){
  return { name: name || 'Golvlampa', w:W, d:W, h:H, color, joints:[], parts:[
    C(0, 0, 0, W*0.65, 3), C(0, 3, 0, 2.5, H-33), C(0, H-32, 0, W, 30, { c:shade, e:1 }), C(0, H-33, 0, 6, 2) ],
    lights:[{ x:0, y:H-20, z:0, c:WARM, i:1.1, r:550 }] };
}
function genTableLamp(W=30, H=50, color='#c9b79c', name, shade='#f4efe4'){
  return { name: name || 'Bordslampa', w:W, d:W, h:H, color, joints:[], parts:[
    C(0, 0, 0, 14, 3), C(0, 3, 0, 10, H-26), C(0, H-23, 0, W, 22, { c:shade, e:1 }) ],
    lights:[{ x:0, y:H-13, z:0, c:WARM, i:0.6, r:350 }] };
}
function genPendant(W=40, H=250, color='#2b2b2b', name){
  const y0 = Math.max(120, H-85);
  return { name: name || 'Taklampa', w:W, d:W, h:H, color, joints:[], parts:[
    C(0, H-2, 0, 10, 2), C(0, y0+22, 0, 0.8, H-2-(y0+22), { c:'#111111' }), C(0, y0, 0, W, 22), C(0, y0-1, 0, W*0.4, 3, { c:'#fff6e0', e:1 }) ],
    lights:[{ x:0, y:y0+4, z:0, c:WARM, i:1.4, r:650 }] };
}
function genCeilingLamp(W=35, H=250, color='#ffffff', name){
  return { name: name || 'Plafond', w:W, d:W, h:H, color, joints:[], parts:[ C(0, H-10, 0, W, 10, { e:1 }) ],
    lights:[{ x:0, y:H-16, z:0, c:'#ffe4bd', i:1.4, r:650 }] };
}
function genWallLamp(W=18, D=22, H=30, color='#2e2e2e', name){
  return { name: name || 'Vägglampa', w:W, d:D, h:H, color, elev:150, joints:[], parts:[
    B(0, 6, -D/2+1, 10, 16, 2), B(0, 12, -D/2+6, 2, 2, 10), C(0, 4, D/2-W/2, W, 22, { c:'#f2ece0', e:1 }) ],
    lights:[{ x:0, y:14, z:D/2-W/2, c:WARM, i:0.6, r:400 }] };
}
// Straight stair: the bottom step is at the front (+z), the top at the back (-z). h = floor-to-floor height.
function genStairs(W=90, L=270, H=280, color='#b98f62', name){
  const n = Math.max(3, Math.round(H/18)), r = H/n, g = L/n, p = [];
  for (let i = 0; i < n; i++) p.push(B(0, 0, L/2 - g*(i + 0.5), W, r*(i + 1), g));
  return { name: name || 'Trappa', w:W, d:L, h:H, color, parts:p, joints:[], stair:{ n } };
}
function genBox(W=60, D=60, H=60, color='#bbbbbb', name){
  return { name: name || 'Möbel', w:W, d:D, h:H, color, joints:[], parts:[B(0, 0, 0, W, H, D)] };
}

const BUILTINS = [
  { label:'Tresitssoffa', make:() => genSofa(218, 90, 82, 3, 14, '#696964') },
  { label:'Tvåsitssoffa, breda armstöd', make:() => genSofa(180, 92, 80, 2, 26, '#8a8f86') },
  { label:'Fåtölj', make:() => genSofa(86, 84, 80, 1, 15, '#b7a07e', 'Fåtölj') },
  { label:'Dubbelsäng 160', make:() => genBed(160, 200, '#d9d4ca') },
  { label:'Sängskåp 140', make:() => genWallBed(160, 45, 225, '#f2f1ec'), moving:true },
  { label:'Fällbord', make:() => genDropLeaf(130, 80, 74, '#b88a5a'), moving:true },
  { label:'Garderob', make:() => genWardrobe(100, 60, 200, '#ffffff'), moving:true },
  { label:'Byrå', make:() => genDresser(80, 48, 90, '#ffffff'), moving:true },
  { label:'Matbord', make:() => genTable(180, 90, 74, '#b88a5a') },
  { label:'Stol', make:() => genChair(45, 50, 82, '#3a3a3a') },
  { label:'Bokhylla', make:() => genShelf(80, 30, 200, '#ffffff') },
  { label:'Skrivbord', make:() => genDesk(120, 60, 74, '#ffffff') },
  { label:'TV-bänk', make:() => genTv(160, 40, 50, '#ffffff') },
  { label:'Matta', make:() => genRug(200, 300, '#cfc6b8') },
  { label:'Golvlampa', make:() => genFloorLamp() },
  { label:'Bordslampa', make:() => genTableLamp() },
  { label:'Taklampa', make:() => genPendant() },
  { label:'Plafond', make:() => genCeilingLamp() },
  { label:'Vägglampa', make:() => genWallLamp() },
  { label:'Trappa (rak)', make:() => genStairs() },
];

function parseLocal(text){
  const t = text.toLowerCase();
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)(?:\s*[x×*]\s*(\d+(?:[.,]\d+)?))?/);
  const W = m ? num(m[1]) : null, D = m ? num(m[2]) : null, H = m && m[3] ? num(m[3]) : null;
  const color = parseColor(text);
  let name = text.replace(m ? m[0] : '', '').replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i, '').replace(/\b(i färgen|färg|i|cm)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  for (const n of Object.keys(COLORS)) name = name.replace(new RegExp('(^|\\s)' + n + '(a|t)?(?=\\s|$)', 'i'), ' ').trim();
  name = name ? name[0].toUpperCase() + name.slice(1) : '';
  const nm = name || undefined, c = (d) => color || d;
  const has = (...k) => k.some(x => t.includes(x));
  if (has('trappa')) return genStairs(W||90, D||270, H||280, c('#b98f62'), nm);
  if (has('golvlampa','läslampa','stålampa')) return genFloorLamp(W||42, H||160, c('#2e2e2e'), nm);
  if (has('bordslampa','fönsterlampa','sänglampa')) return genTableLamp(W||30, H||50, c('#c9b79c'), nm);
  if (has('plafond')) return genCeilingLamp(W||35, H||250, c('#ffffff'), nm);
  if (has('vägglampa')) return genWallLamp(W||18, D||22, H||30, c('#2e2e2e'), nm);
  if (has('taklampa','pendel','lampa')) return genPendant(W||40, H||250, c('#2b2b2b'), nm);
  if (has('sängskåp','väggsäng','bäddskåp','fällsäng','murphy')) return genWallBed(W||160, D||45, H||225, c('#f2f1ec'), nm);
  if (has('fällbord','klaffbord','klaff')) return genDropLeaf(W||130, D||80, H||74, c('#b88a5a'), nm);
  if (has('soffa','fåtölj','sits')){
    let seats = /\b(tre|3)[- ]?sits|tresits/.test(t) ? 3 : /\b(två|2)[- ]?sits|tvåsits/.test(t) ? 2 : /\b(fyr|4)[- ]?sits|fyrsits/.test(t) ? 4 : has('fåtölj') ? 1 : ((W||200) > 195 ? 3 : 2);
    const kud = t.match(/(\d)\s*(sitt)?kuddar/); if (kud) seats = clamp(+kud[1], 1, 6);
    const arm = has('breda arm','bred arm','breda armstöd','tjocka arm') ? 26 : has('smala arm','smal arm','tunna arm') ? 10 : 14;
    return genSofa(W||(seats*70+30), D||90, H||82, seats, arm, c('#8a8a86'), nm);
  }
  if (has('säng')) return genBed(Math.max(60, (W||166)-6), Math.max(150, (D||210)-10), c('#d9d4ca'), nm);
  if (has('garderob','skåp')) return genWardrobe(W||100, D||60, H||200, c('#ffffff'), nm);
  if (has('byrå','lådor','låd')) return genDresser(W||80, D||48, H||90, c('#ffffff'), nm);
  if (has('skrivbord')) return genDesk(W||120, D||60, H||74, c('#ffffff'), nm);
  if (has('tv')) return genTv(W||160, D||40, H||50, c('#ffffff'), nm);
  if (has('matta')) return genRug(W||200, D||300, c('#cfc6b8'), nm);
  if (has('stol')) return genChair(W||45, D||50, H||82, c('#3a3a3a'), nm);
  if (has('bord')) return genTable(W||120, D||80, H||74, c('#b88a5a'), nm);
  if (has('hylla')) return genShelf(W||80, D||30, H||200, c('#ffffff'), nm);
  return genBox(W||60, D||60, H||60, c('#bbbbbb'), nm);
}

function sanitizeDef(d){
  if (!d || typeof d !== 'object') throw new Error('Svaret var inte en möbel.');
  const N = (v, def) => Number.isFinite(+v) ? +v : def;
  const joints = (Array.isArray(d.joints) ? d.joints : []).slice(0, 12).map((j, i) => ({
    id: String(j.id ?? ('j'+i)).slice(0, 24), label: String(j.label ?? ('Del '+(i+1))).slice(0, 40),
    type: j.type === 'slide' ? 'slide' : 'rotate', axis: ['x','y','z'].includes(j.axis) ? j.axis : 'y',
    pivot: Array.isArray(j.pivot) ? [0,1,2].map(k => N(j.pivot[k], 0)) : [0,0,0],
    from: N(j.from, 0), to: N(j.to, 90), parent: j.parent ? String(j.parent) : undefined }));
  const ids = new Set(joints.map(j => j.id));
  joints.forEach(j => { if (j.parent && (!ids.has(j.parent) || j.parent === j.id)) delete j.parent; });
  const parts = (Array.isArray(d.parts) ? d.parts : []).slice(0, 160).map(p => {
    const q = { s: ['box','cyl','sph'].includes(p.s) ? p.s : 'box', x:N(p.x,0), y:N(p.y,0), z:N(p.z,0),
      w: clamp(N(p.w,10), 0.2, 2000), h: clamp(N(p.h,10), 0.2, 2000), d: clamp(N(p.d,10), 0.2, 2000) };
    if (isHex(p.c)) q.c = normHex(p.c);
    if (Number.isFinite(+p.o) && +p.o < 1) q.o = clamp(+p.o, 0.05, 1);
    if (q.s === 'cyl' && ['x','z'].includes(p.axis)) q.axis = p.axis;
    if (p.j && ids.has(String(p.j))) q.j = String(p.j);
    if (p.e) q.e = 1;
    return q;
  });
  if (!parts.length) throw new Error('Modellen saknade delar.');
  const lights = (Array.isArray(d.lights) ? d.lights : []).slice(0, 4).map(L => {
    const q = { x:N(L.x,0), y:N(L.y,100), z:N(L.z,0), c: isHex(L.c) ? normHex(L.c) : WARM, i: clamp(N(L.i,1), 0.05, 4), r: clamp(N(L.r,500), 50, 2000) };
    if (L.j && ids.has(String(L.j))) q.j = String(L.j); return q; });
  let minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9,minz=1e9,maxz=-1e9;
  parts.forEach(p => { minx=Math.min(minx,p.x-p.w/2); maxx=Math.max(maxx,p.x+p.w/2); miny=Math.min(miny,p.y-p.h/2); maxy=Math.max(maxy,p.y+p.h/2); minz=Math.min(minz,p.z-p.d/2); maxz=Math.max(maxz,p.z+p.d/2); });
  return { name: String(d.name || 'Möbel').slice(0, 60), w: clamp(N(d.w, maxx-minx), 1, 3000), d: clamp(N(d.d, maxz-minz), 1, 3000),
    h: clamp(N(d.h, maxy), 0.5, 1000), color: isHex(d.color) ? normHex(d.color) : '#b5b5b0', parts, joints,
    ...(d.stair ? { stair:{ n:clamp(Math.round(N(d.stair.n, 15)), 2, 60) } } : {}),
    ...(lights.length ? { lights } : {}), ...(typeof d.src === 'string' && /^https?:\/\//.test(d.src) ? { src:d.src.slice(0, 500) } : {}), ...(N(d.elev, 0) > 0 ? { elev: clamp(N(d.elev, 0), 0, 400) } : {}) };
}

/* ============================== state ============================== */
const STORE_KEY = VARIANT.storeKey;
const APP_URL = VARIANT.appUrl;
let S, sharedMode = null;
function defaultState(){
  const W = (ax, ay, bx, by, t, h = 250) => ({ id:uid(), a:{x:ax,y:ay}, b:{x:bx,y:by}, t, h });
  const walls = [W(0,0,900,0,25), W(900,0,900,700,25), W(900,700,0,700,25), W(0,700,0,0,25),
    W(550,0,550,400,10), W(550,400,900,400,10), W(0,450,250,450,10), W(250,450,250,700,10)];
  const O = (wi, type, off, w, h, sill) => ({ id:uid(), wall:walls[wi].id, type, off, w, h, sill, hinge:0, side:0, open:1 });
  const openings = [O(0,'window',230,160,140,80), O(0,'window',725,120,140,80), O(1,'window',560,120,140,80),
    O(3,'window',550,120,140,80), O(2,'door',300,100,210,0), O(4,'door',330,80,205,0), O(6,'door',150,80,205,0)];
  openings[6].side = 1;
  const st = { app:'hemplan3d', version:1, name:'Exempellägenhet', walls, openings, furniture:[], library:[],
    viewer:{ x:400, y:580, a:-90 },
    settings:{ height:179, snap:5, floor:'#c8a273', wall:'#f3f1ec', ceiling:true, collide:true, dims:true, defT:12, defH:250 },
    underlay:null, north:0, floorPaint:[], views:[], sun:defaultSun() };
  const add = (def, x, y, rot, j) => { const f = makeInstance(def, x, y, rot); if (j) f.j = j; st.furniture.push(f); };
  add(genSofa(218,90,82,3,14,'#696964'), 240, 58, 0);
  add(genRug(200,140,'#d8cfc0'), 240, 175, 0);
  add(genShelf(80,30,200,'#ffffff'), 470, 28, 0);
  add(genDropLeaf(130,80,74,'#b88a5a'), 400, 300, 0, { vk:1, hk:0 });
  add(genWallBed(160,45,225,'#f2f1ec'), 35, 330, 270);
  add(genBed(160,200,'#d9d4ca'), 725, 118, 0);
  add(genWardrobe(100,60,200,'#ffffff'), 857, 320, 90);
  runHooks('normalize', st);
  return st;
}
function makeInstance(def, x, y, rot = 0){
  return { id:uid(), def:clone(def), name:def.name, w:def.w, d:def.d, h:def.h, color:def.color, x:r1(x), y:r1(y), rot, elev:def.elev || 0, j:{}, ...((def.lights || []).length ? { on:true } : {}) };
}
const serialize = (withSrc = true) => JSON.stringify(S, (k, v) => (k.startsWith('_') || (!withSrc && k === 'src')) ? undefined : v);
/* ---------- floors ----------
   Everything that belongs to one floor lives in S.floors[i]. S.walls, S.furniture etc. are
   accessors that point at the floor being edited (S.curFloor), so 2D code works per floor. */
const FLOOR_KEYS = ['walls', 'openings', 'furniture', 'floorPaint', 'underlay'];
const curFl = (o = S) => o.floors.find(f => f.id === o.curFloor) || o.floors[0];
function attachFloors(o){ FLOOR_KEYS.forEach(k => Object.defineProperty(o, k, { configurable:true, enumerable:false, get(){ return curFl(o)[k]; }, set(v){ curFl(o)[k] = v; } })); }
function withFloor(fl, fn){ const prev = S.curFloor; S.curFloor = fl.id; try { return fn(fl); } finally { S.curFloor = prev; } }
const floorsSorted = () => [...S.floors].sort((a, b) => a.elev - b.elev);
const allFurniture = () => S.floors.flatMap(f => f.furniture);
const furnFloor = f => S.floors.find(fl => fl.furniture.includes(f));
function validState(o){ return !!o && (Array.isArray(o.floors) && o.floors.length > 0 || (Array.isArray(o.walls) && Array.isArray(o.furniture))); }
function normalizeState(o){
  const d = defaultState();
  const own = k => { const ds = Object.getOwnPropertyDescriptor(o, k); return ds && 'value' in ds ? ds : null; };
  if (!Array.isArray(o.floors) || !o.floors.length){
    const f0 = { id:'f0', name:'Plan 1', elev:0 };
    FLOOR_KEYS.forEach(k => { const ds = own(k); if (ds) f0[k] = ds.value; delete o[k]; });
    o.floors = [f0];
  } else FLOOR_KEYS.forEach(k => { if (own(k)) delete o[k]; });
  o.floors.forEach((f, i) => {
    f.id = f.id || ('f' + i); f.name = f.name || ('Plan ' + (i + 1)); f.elev = Number.isFinite(+f.elev) ? +f.elev : 0;
    FLOOR_KEYS.forEach(k => { if (k === 'underlay'){ if (f[k] === undefined) f[k] = null; } else if (!Array.isArray(f[k])) f[k] = []; });
    f.furniture.forEach(x => { x.j = x.j || {}; x.elev = x.elev || 0; });
  });
  if (!o.floors.some(f => f.id === o.curFloor)) o.curFloor = o.floors[0].id;
  attachFloors(o);
  o.views = Array.isArray(o.views) ? o.views : [];
  o.meta = Object.assign({ id:newPid(), created:Date.now(), modified:Date.now(), rev:1 }, o.meta || {});
  o.library = Array.isArray(o.library) ? o.library : [];
  const hadHeight = o.settings && o.settings.height;
  o.settings = Object.assign({}, d.settings, o.settings || {});
  if (!hadHeight && o.settings.eye) o.settings.height = Math.round(o.settings.eye * 179/166);
  delete o.settings.eye;
  o.viewer = Object.assign({}, d.viewer, o.viewer || {});
  o.sun = Object.assign(defaultSun(), o.sun || {}); o.north = Number.isFinite(+o.north) ? +o.north : 0;
  runHooks('normalize', o);
  return o;
}

/* ---------- projects: several plans saved in this browser ----------
   localStorage: <key>.index = list of projects, <key>.current = open project, <key>.p.<id> = the plan.
   IndexedDB: large images, keyed <project id>:ul and <project id>:v:<view id>. */
const IDX_KEY = STORE_KEY + '.index', CUR_KEY = STORE_KEY + '.current', PKEY = id => STORE_KEY + '.p.' + id;
function newPid(){ return uid() + uid(); }
let projects = [], saveTimer = 0, saveWarned = false, lastSig = null;
function loadIndex(){ try { projects = JSON.parse(localStorage.getItem(IDX_KEY) || '[]'); if (!Array.isArray(projects)) projects = []; } catch { projects = []; } }
function saveIndex(){ try { localStorage.setItem(IDX_KEY, JSON.stringify(projects)); } catch {} }
const entryOf = st => ({ id:st.meta.id, name:st.name || 'Namnlöst', created:st.meta.created, modified:st.meta.modified, rev:st.meta.rev, exportedAt:st.meta.exportedAt || null, exportedRev:st.meta.exportedRev || null });
function updateIndex(){ const e = entryOf(S), i = projects.findIndex(p => p.id === e.id); if (i >= 0) projects[i] = e; else projects.push(e); saveIndex(); }
// What counts as a change: everything except where you stand and look, and the time of day
const contentSig = () => JSON.stringify(S, (k, v) => (k.startsWith('_') || k === 'src' || k === 'viewer' || k === 'meta' || k === 'curFloor') ? undefined : v);
async function persist(){
  if (sharedMode || !S) return;
  const sig = contentSig();
  if (lastSig !== null && sig !== lastSig){ S.meta.rev++; S.meta.modified = Date.now(); }
  lastSig = sig;
  const idbOk = await saveImages();
  try { localStorage.setItem(PKEY(S.meta.id), serialize(!idbOk)); }
  catch (e) {
    try { localStorage.setItem(PKEY(S.meta.id), serialize(false)); if (!saveWarned){ toast('Bilderna är för stora för att sparas i webbläsaren. Exportera för att behålla dem.'); saveWarned = true; } } catch {}
  }
  try { localStorage.setItem(CUR_KEY, S.meta.id); } catch {}
  updateIndex(); projMeta();
}
function scheduleSave(){
  if (sharedMode) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 400);
}
async function flushSave(){ clearTimeout(saveTimer); await persist(); }
// Large images (floor plan, window views) are kept in IndexedDB; the plan itself in localStorage.
const IMGDB = {};
function idbOpen(){
  if (IMGDB.p) return IMGDB.p;
  return (IMGDB.p = new Promise(res => { try { const r = indexedDB.open(VARIANT.idb, 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch { res(null); } }));
}
async function idbPut(k, v){ const db = await idbOpen(); if (!db) throw new Error('no idb'); await new Promise((res, rej) => { const t = db.transaction('img', 'readwrite'), st = t.objectStore('img'); if (v == null) st.delete(k); else st.put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function idbGet(k){ const db = await idbOpen(); if (!db) return null; return new Promise(res => { try { const r = db.transaction('img').objectStore('img').get(k); r.onsuccess = () => res(r.result ?? null); r.onerror = () => res(null); } catch { res(null); } }); }
const savedImgs = new Map();
const imgKeys = st => { const pid = st.meta.id, m = new Map(); (st.floors || [{ id:'f0', underlay:st.underlay }]).forEach(f => { if (f.underlay) m.set(pid + ':ul:' + f.id, f.underlay.src || null); }); (st.views || []).forEach(v => m.set(pid + ':v:' + v.id, v.src || null)); IMG_SLOTS.forEach(sl => sl(st).forEach(([k, h]) => m.set(pid + ':' + k, h.src || null))); return m; };
async function saveImages(){
  let ok = true; const imgs = imgKeys(S);
  for (const [k, src] of imgs){ if (src && savedImgs.get(k) !== src){ try { await idbPut(k, src); savedImgs.set(k, src); } catch { ok = false; } } }
  for (const k of [...savedImgs.keys()]) if (!imgs.has(k)){ savedImgs.delete(k); idbPut(k, null).catch(() => {}); }
  return ok;
}
// Images of plans saved before projects existed live under the old keys ('ul', 'v:<id>')
async function hydrateImages(){
  const pid = S.meta.id, legacy = S.meta.legacyImages; let changed3 = false;
  for (const fl of S.floors){
    const k = pid + ':ul:' + fl.id;
    if (fl.underlay && !fl.underlay.src){
      let v = await idbGet(k); const fromNew = !!v;
      if (!v && fl.id === 'f0') v = await idbGet(pid + ':ul'); // saved before floors existed
      if (!v && legacy && fl.id === 'f0') v = await idbGet('ul');
      if (v){ fl.underlay.src = v; if (fromNew) savedImgs.set(k, v); reqPlan(); syncSettingsUI(); renderTools(); }
    } else if (fl.underlay?.src) savedImgs.set(k, fl.underlay.src);
  }
  for (const v of S.views || []){
    const k = pid + ':v:' + v.id;
    if (!v.src){ let d = await idbGet(k); const fromNew = !!d; if (!d && legacy) d = await idbGet('v:' + v.id); if (d){ v.src = d; if (fromNew) savedImgs.set(k, d); changed3 = true; } }
    else savedImgs.set(k, v.src);
  }
  for (const sl of IMG_SLOTS) for (const [suf, h] of sl(S)){
    const k = pid + ':' + suf;
    if (!h.src){ const d = await idbGet(k); if (d){ h.src = d; savedImgs.set(k, d); runHooks('imgLoaded'); } } else savedImgs.set(k, h.src);
  }
  renderViews(); if (changed3) buildViews();
  if (legacy){ delete S.meta.legacyImages; scheduleSave(); }
}
function readProject(id){ try { const o = JSON.parse(localStorage.getItem(PKEY(id)) || 'null'); return validState(o) ? o : null; } catch { return null; } }
// Load a plan as the open project
function useState(st, fit = true){
  S = normalizeState(st); sel = null; undoStack.length = 0; redoStack.length = 0; savedImgs.clear(); lastSig = contentSig(); ulBlob = null;
  afterLoad(fit); hydrateImages(); projMeta();
}
async function openProject(id){
  if (S && !sharedMode) await flushSave();
  const st = readProject(id); if (!st){ toast('Projektet kunde inte läsas.'); return; }
  useState(st); try { localStorage.setItem(CUR_KEY, id); } catch {}
}
async function newProject(example){
  if (S && !sharedMode) await flushSave();
  const st = defaultState(); st.meta = { id:newPid(), created:Date.now(), modified:Date.now(), rev:1 };
  if (!example){ st.walls = []; st.openings = []; st.furniture = []; st.name = 'Nytt projekt'; st.viewer = { x:200, y:200, a:-90 }; }
  st.library = S ? S.library : []; // your own furniture follows along
  useState(st); await persist();
  if (!example){ setTool('room'); toast('Nytt projekt. Rita rum med verktyget Rum eller ladda upp en planritning.'); }
}
async function deleteProject(id){
  const st = id === S.meta.id ? S : readProject(id);
  if (st) for (const k of imgKeys(Object.assign({}, st, { meta:Object.assign({}, st.meta || {}, { id }) })).keys()) idbPut(k, null).catch(() => {});
  try { localStorage.removeItem(PKEY(id)); } catch {}
  projects = projects.filter(p => p.id !== id); saveIndex();
  if (id === S.meta.id){ if (projects.length) await openProjectNoSave(projects[0].id); else await newProject(true); }
}
async function openProjectNoSave(id){ const st = readProject(id); if (st){ useState(st); try { localStorage.setItem(CUR_KEY, id); } catch {} } }
async function duplicateProject(id){
  await flushSave();
  const st = id === S.meta.id ? JSON.parse(serialize(true)) : readProject(id); if (!st) return;
  const old = st.meta.id; st.meta = { id:newPid(), created:Date.now(), modified:Date.now(), rev:1 }; st.name = (st.name || 'Projekt') + ' (kopia)';
  // copy images that only exist in IndexedDB
  if (st.underlay && !st.underlay.src) st.underlay.src = await idbGet(old + ':ul');
  for (const v of st.views || []) if (!v.src) v.src = await idbGet(old + ':v:' + v.id);
  useState(st); await persist();
}
const fmtTime = t => t ? new Date(t).toLocaleString('sv-SE', { year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' }) : '–';
function projMeta(){
  const el = $('#projMeta'); if (!el || !S) return;
  const m = S.meta, exp = m.exportedRev ? (m.exportedRev === m.rev ? ' · exporterad' : ` · ändrad efter export (v${m.exportedRev})`) : '';
  el.textContent = sharedMode ? 'delad, sparas inte' : `v${m.rev}${exp}`;
  el.title = sharedMode ? '' : `Version ${m.rev}. Senast ändrad ${fmtTime(m.modified)}. ${m.exportedAt ? 'Senast exporterad ' + fmtTime(m.exportedAt) + ' (version ' + m.exportedRev + ').' : 'Aldrig exporterad.'}`;
}
function openProjects(){
  const rows = () => [...projects].sort((a, b) => b.modified - a.modified).map(p => `<div class="prow ${p.id === S.meta.id ? 'cur' : ''}" data-pid="${p.id}">
      <div class="pinfo"><b>${esc(p.name)}</b>${p.id === S.meta.id ? ' <span class="pill on">öppet</span>' : ''}
        <span class="hint">Version ${p.rev} · ändrad ${fmtTime(p.modified)} · ${p.exportedAt ? `exporterad ${fmtTime(p.exportedAt)} (v${p.exportedRev})` : 'aldrig exporterad'}</span></div>
      <div class="row">${p.id === S.meta.id ? '' : '<button class="btn small" data-pa="open">Öppna</button>'}<button class="btn small" data-pa="dup">Duplicera</button><button class="btn small danger" data-pa="del">Ta bort</button></div></div>`).join('');
  const m = modal(`<b>Projekt i den här webbläsaren</b>
    <div class="plist" id="plist">${rows()}</div>
    <div class="row"><button class="btn primary" id="pNew">Nytt tomt projekt</button><button class="btn" id="pNewEx">Nytt från exempel</button><button class="btn" data-close>Stäng</button></div>
    <div class="hint">Projekten sparas bara i den här webbläsaren. Exportera för att flytta dem till en annan enhet eller ha en säkerhetskopia. Versionsnumret ökar för varje ändring, så du kan jämföra en exporterad fil med det som finns här.</div>`);
  m.querySelector('.card').style.width = 'min(680px, 100%)';
  $('#plist', m).addEventListener('click', async e => {
    const b = e.target.closest('[data-pa]'); if (!b) return; const id = b.closest('[data-pid]').dataset.pid;
    if (b.dataset.pa === 'open'){ m.remove(); await openProject(id); toast('Öppnade ' + (S.name || 'projektet') + '.'); }
    if (b.dataset.pa === 'dup'){ m.remove(); await duplicateProject(id); toast('Kopian är öppen.'); }
    if (b.dataset.pa === 'del') confirmBtn(b, 'Ta bort för gott?', async () => { await deleteProject(id); $('#plist', m).innerHTML = rows(); });
  });
  $('#pNew', m).addEventListener('click', async () => { m.remove(); await newProject(false); });
  $('#pNewEx', m).addEventListener('click', async () => { m.remove(); await newProject(true); });
}

/* undo */
const undoStack = [], redoStack = [];
function pushUndo(){ undoStack.push(serialize(false)); if (undoStack.length > 120) undoStack.shift(); redoStack.length = 0; updUndo(); }
function restoreSnap(json){ const slotSrc = new Map(); IMG_SLOTS.forEach(sl => sl(S).forEach(([k, h]) => slotSrc.set(k, h.src))); const uls = new Map(S.floors.map(f => [f.id, f.underlay?.src])), vs = new Map((S.views || []).map(v => [v.id, v.src])), meta = S.meta, cf = S.curFloor; S = normalizeState(JSON.parse(json)); S.meta = meta; if (S.floors.some(f => f.id === cf)) S.curFloor = cf; S.floors.forEach(f => { if (f.underlay && !f.underlay.src && uls.get(f.id)) f.underlay.src = uls.get(f.id); }); S.views.forEach(v => { if (!v.src && vs.get(v.id)) v.src = vs.get(v.id); }); IMG_SLOTS.forEach(sl => sl(S).forEach(([k, h]) => { if (!h.src && slotSrc.get(k)) h.src = slotSrc.get(k); })); afterLoad(false); }
function undo(){ if (!undoStack.length) return; redoStack.push(serialize(false)); restoreSnap(undoStack.pop()); updUndo(); scheduleSave(); }
function redo(){ if (!redoStack.length) return; undoStack.push(serialize(false)); restoreSnap(redoStack.pop()); updUndo(); scheduleSave(); }
function updUndo(){ $('#bUndo').disabled = !undoStack.length; $('#bRedo').disabled = !redoStack.length; }

/* ============================== geometry helpers ============================== */
const wallById = id => S.walls.find(w => w.id === id);
const furnById = id => allFurniture().find(f => f.id === id);
const openById = id => S.floors.flatMap(f => f.openings).find(o => o.id === id);
function wg(w){ const dx = w.b.x-w.a.x, dy = w.b.y-w.a.y, len = Math.hypot(dx,dy) || 1e-6, ux = dx/len, uy = dy/len; return { dx, dy, len, ux, uy, nx:-uy, ny:ux }; }
function endsAt(p, excludeWall){ const r = []; S.walls.forEach(w => { if (w === excludeWall) return; if (dist(w.a,p) < 1) r.push(w.a); if (dist(w.b,p) < 1) r.push(w.b); }); return r; }
function wallExt(w){
  const e = p => { let m = 0; S.walls.forEach(o => { if (o !== w && (dist(o.a,p) < 1 || dist(o.b,p) < 1)) m = Math.max(m, o.t/2); }); return m; };
  return { a:e(w.a), b:e(w.b) };
}
function segDist(p, a, b){ const dx=b.x-a.x, dy=b.y-a.y, L2=dx*dx+dy*dy||1e-9; let t=((p.x-a.x)*dx+(p.y-a.y)*dy)/L2; const tc=clamp(t,0,1); return { d:Math.hypot(p.x-(a.x+dx*tc), p.y-(a.y+dy*tc)), t, s:t*Math.sqrt(L2) }; }
function clampOpenings(w){ const g = wg(w); S.openings.filter(o => o.wall === w.id).forEach(o => { o.w = Math.min(o.w, g.len); o.off = r1(clamp(o.off, o.w/2, g.len - o.w/2)); }); }
function openingWorld(o){ const w = wallById(o.wall); if (!w) return null; const g = wg(w); return { x: w.a.x + g.ux*o.off, y: w.a.y + g.uy*o.off }; }
function hull(pts){
  pts = pts.slice().sort((a,b) => a[0]-b[0] || a[1]-b[1]);
  if (pts.length < 3) return pts;
  const cr = (o,a,b) => (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]);
  const lo = [], up = [];
  for (const p of pts){ while (lo.length >= 2 && cr(lo[lo.length-2], lo[lo.length-1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length-1; i >= 0; i--){ const p = pts[i]; while (up.length >= 2 && cr(up[up.length-2], up[up.length-1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
function wallsBBox(){
  let minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;
  S.walls.forEach(w => [w.a,w.b].forEach(p => { minx=Math.min(minx,p.x-w.t); maxx=Math.max(maxx,p.x+w.t); miny=Math.min(miny,p.y-w.t); maxy=Math.max(maxy,p.y+w.t); }));
  S.furniture.forEach(f => { minx=Math.min(minx,f.x-f.w); maxx=Math.max(maxx,f.x+f.w); miny=Math.min(miny,f.y-f.w); maxy=Math.max(maxy,f.y+f.w); });
  if (minx > maxx) return { minx:0, miny:0, maxx:600, maxy:400 };
  return { minx, miny, maxx, maxy };
}

/* ============================== 3D ============================== */
let viewsG = null;
let floorsG = null;
let renderer = null, scene, cam, wallsG, furnG, ceilMesh, hemi, dirL, ambientL, ok3d = true;
const furnObjs = new Map();
const matCache = new Map();
const MAX_SHADOW_LAMPS = 6;
function countShadowLights(){ let n = 0; furnG.traverse(o => { if (o.isPointLight && o.castShadow) n++; }); return n; }
const glowCache = new Map();
function glowMat(hex, on){
  const k = hex + '|' + on;
  if (!glowCache.has(k)){
    const c = new THREE.Color(hex).convertSRGBToLinear();
    glowCache.set(k, new THREE.MeshStandardMaterial({ color:c, roughness:0.9, emissive: on ? c.clone().lerp(new THREE.Color(1, 0.85, 0.6), 0.35) : new THREE.Color(0), emissiveIntensity: on ? 1.0 : 0 }));
  }
  return glowCache.get(k);
}
const isLampF = f => (f.def.lights || []).length > 0;
function applyLight(f, root){
  if (!root) return;
  const on = f.on !== false, lvl = f.lightLevel ?? 1;
  root.traverse(o => {
    if (o.isPointLight){ o.intensity = on ? o.userData.base * lvl * 1.6 : 0; o.color.set(f.lightColor || o.userData.c).convertSRGBToLinear(); }
    else if (o.isMesh && o.userData.glow) o.material = glowMat(o.userData.col, on);
  });
}
function mat(hex, o = 1){
  const k = hex + '|' + o;
  if (!matCache.has(k)){
    const c = new THREE.Color(hex).convertSRGBToLinear();
    matCache.set(k, new THREE.MeshStandardMaterial({ color:c, roughness:0.82, metalness:0.02, transparent:o<1, opacity:o, depthWrite:o>=1 }));
  }
  return matCache.get(k);
}
function disposeChildren(g){ g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); while (g.children.length) g.remove(g.children[0]); }

function init3D(){
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $('#c3d'), antialias:true });
  } catch (e) { ok3d = false; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(60, 1, 5, 30000);
  hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a66, 0.75); scene.add(hemi);
  ambientL = new THREE.AmbientLight(0xffffff, 0.18); scene.add(ambientL);
  dirL = new THREE.DirectionalLight(0xffffff, 0.55);
  dirL.castShadow = true; dirL.shadow.mapSize.set(2048, 2048); dirL.shadow.bias = -0.0005;
  scene.add(dirL); scene.add(dirL.target);
  wallsG = new THREE.Group(); furnG = new THREE.Group(); viewsG = new THREE.Group(); viewsG.visible = false; scene.add(wallsG, furnG, viewsG);
  floorsG = new THREE.Group(); scene.add(floorsG);
  ceilMesh = new THREE.Mesh(new THREE.BoxGeometry(1,10,1), mat('#fbfaf7')); scene.add(ceilMesh);
  dirL.shadow.normalBias = 0.6;
}
function setSky(){ if (scene && !S?.sun?.on) scene.background = new THREE.Color(css('--sky') || '#dce3e6'); }
let scene3d = { cx:450, cy:350, W:900, H:700 };

const doorGroups = new Map();
function buildWalls(){
  if (!ok3d){ scheduleFloor(); return; }
  disposeChildren(wallsG); doorGroups.clear();
  const wm = mat(S.settings.wall), frameM = mat('#f7f7f4'), glassM = mat('#a9c7d8', 0.22), doorM = mat('#ecebe6'), metalM = mat('#9a9a96');
  let tgt = wallsG;
  const addBox = (w, len, s0, y0, y1, thick, m, cast = true) => {
    const g = wg(w), mid = (s0 + len/2);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.1,len), Math.max(0.1, y1-y0), thick), m);
    mesh.position.set(w.a.x + g.ux*mid, (y0+y1)/2, w.a.y + g.uy*mid);
    mesh.rotation.y = -Math.atan2(g.uy, g.ux);
    mesh.castShadow = cast; mesh.receiveShadow = true; tgt.add(mesh); return mesh;
  };
  let ub = null, top = null;
  floorsSorted().forEach(fl => withFloor(fl, () => {
  tgt = new THREE.Group(); tgt.position.y = fl.elev; tgt.userData.fl = fl.id; wallsG.add(tgt);
  let maxH = 0;
  S.walls.forEach(w => {
    const g = wg(w), ext = wallExt(w); maxH = Math.max(maxH, w.h);
    // box faces: +x, -x, +y, -y, +z (side A), -z (side B)
    const fa = w.colA ? mat(w.colA) : wm, fb = w.colB ? mat(w.colB) : wm, wmats = [wm, wm, wm, wm, fa, fb];
    const seg = (len, s0, y0, y1) => { const m = addBox(w, len, s0, y0, y1, w.t, wmats); m.userData.wid = w.id; };
    const ops = S.openings.filter(o => o.wall === w.id).map(o => ({ o, s0:clamp(o.off-o.w/2,0,g.len), s1:clamp(o.off+o.w/2,0,g.len) })).sort((a,b) => a.s0-b.s0);
    let cur = -ext.a;
    ops.forEach(({o, s0, s1}) => {
      if (s0 > cur) seg(s0-cur, cur, 0, w.h);
      const top = Math.min(w.h, o.sill + o.h);
      if (o.sill > 0) seg(s1-s0, s0, 0, o.sill);
      if (top < w.h) seg(s1-s0, s0, top, w.h);
      cur = Math.max(cur, s1);
      const L = s1 - s0;
      if (o.type === 'window'){
        const fr = 5, fd = Math.min(8, w.t);
        addBox(w, L, s0, o.sill, o.sill+fr, fd, frameM); addBox(w, L, s0, top-fr, top, fd, frameM);
        addBox(w, fr, s0, o.sill, top, fd, frameM); addBox(w, fr, s1-fr, o.sill, top, fd, frameM);
        if (L > 100) addBox(w, 4, s0 + L/2 - 2, o.sill, top, fd, frameM);
        addBox(w, L-2*fr, s0+fr, o.sill+fr, top-fr, 1, glassM, false);
        if (o.sill > 0) { const sb = addBox(w, L+6, s0-3, o.sill-2, o.sill, w.t+4, frameM); sb.castShadow = false; }
      } else {
        const fd = w.t + 1;
        addBox(w, 4, s0, 0, top, fd, frameM); addBox(w, 4, s1-4, 0, top, fd, frameM); addBox(w, L, s0, top-4, top, fd, frameM);
        if (o.type === 'door' && L > 12){
          const side = o.side ? -1 : 1, hs = o.hinge ? s1 - 4 : s0 + 4, k = side*(w.t/2 - 2.5);
          const grp = new THREE.Group(); grp.position.set(w.a.x + g.ux*hs + g.nx*k, 0, w.a.y + g.uy*hs + g.ny*k);
          const leafLen = L - 8, lh = top - 6;
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafLen, lh, 4), doorM);
          leaf.position.set(leafLen/2, lh/2 + 1, 0); leaf.castShadow = leaf.receiveShadow = true; leaf.userData.oid = o.id;
          grp.add(leaf);
          [-3.5, 3.5].forEach(z => { const hd = new THREE.Mesh(new THREE.BoxGeometry(12, 2, 2), metalM); hd.position.set(leafLen - 10, Math.min(105, lh*0.5), z); hd.userData.oid = o.id; grp.add(hd); });
          tgt.add(grp);
          doorGroups.set(o.id, { grp, w, side, along:o.hinge ? -1 : 1 });
          setDoorAngle(o);
        }
      }
    });
    if (cur < g.len + ext.b) seg(g.len + ext.b - cur, cur, 0, w.h);
  });
  fl._maxH = maxH || S.settings.defH; top = fl;
  if (S.walls.length){ const b = wallsBBox(); ub = ub ? { minx:Math.min(ub.minx, b.minx), miny:Math.min(ub.miny, b.miny), maxx:Math.max(ub.maxx, b.maxx), maxy:Math.max(ub.maxy, b.maxy) } : b; }
  }));
  const bb = ub || wallsBBox(), cx = (bb.minx+bb.maxx)/2, cy = (bb.miny+bb.maxy)/2, W = bb.maxx-bb.minx, H = bb.maxy-bb.miny;
  ceilMesh.scale.set(W, 1, H); ceilMesh.position.set(cx, (top ? top.elev + top._maxH : 250) + 3, cy);
  scene3d = { cx, cy, W, H };
  updateSun(); buildViews();
  scheduleFloor();
  runHooks('build');
}
const doorDir = (w, side, along, open) => { const g = wg(w), th = clamp(open ?? 1, 0, 1)*Math.PI/2; return { x: Math.cos(th)*g.ux*along + Math.sin(th)*g.nx*side, y: Math.cos(th)*g.uy*along + Math.sin(th)*g.ny*side }; };
function setDoorAngle(o){ const e = doorGroups.get(o.id); if (!e) return; const d = doorDir(e.w, e.side, e.along, o.open); e.grp.rotation.y = -Math.atan2(d.y, d.x); }

/* ---------- floor raster: rooms are found by flood fill between walls ---------- */
let rasters = {}, floorTimer = 0, floorPlanCanvases = {};
function scheduleFloor(){ rasters = {}; clearTimeout(floorTimer); floorTimer = setTimeout(rebuildFloor, drag ? 150 : 0); }
function wallOnlyBBox(){
  let minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;
  S.walls.forEach(w => [w.a,w.b].forEach(p => { minx=Math.min(minx,p.x-w.t); maxx=Math.max(maxx,p.x+w.t); miny=Math.min(miny,p.y-w.t); maxy=Math.max(maxy,p.y+w.t); }));
  if (minx > maxx) return null;
  return { minx:minx-40, miny:miny-40, maxx:maxx+40, maxy:maxy+40 };
}
function getRaster(){
  if (rasters[S.curFloor]) return rasters[S.curFloor];
  const bb = wallOnlyBBox(); if (!bb) return null;
  const W = bb.maxx-bb.minx, H = bb.maxy-bb.miny, cell = Math.max(2, Math.ceil(Math.max(W, H)/1200));
  const nx = Math.ceil(W/cell), ny = Math.ceil(H/cell), blk = new Uint8Array(nx*ny);
  S.walls.forEach(w => {
    const g = wg(w), e = wallExt(w), t2 = Math.max(w.t/2, cell*0.8);
    const xs = [w.a.x, w.b.x], ys = [w.a.y, w.b.y], m = Math.max(e.a, e.b) + t2 + cell;
    const i0 = Math.max(0, Math.floor((Math.min(...xs)-m-bb.minx)/cell)), i1 = Math.min(nx-1, Math.ceil((Math.max(...xs)+m-bb.minx)/cell));
    const j0 = Math.max(0, Math.floor((Math.min(...ys)-m-bb.miny)/cell)), j1 = Math.min(ny-1, Math.ceil((Math.max(...ys)+m-bb.miny)/cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++){
      const px = bb.minx + (i+.5)*cell - w.a.x, py = bb.miny + (j+.5)*cell - w.a.y, sA = px*g.ux + py*g.uy, k = px*g.nx + py*g.ny;
      if (sA >= -e.a - cell*0.5 && sA <= g.len + e.b + cell*0.5 && Math.abs(k) <= t2) blk[j*nx+i] = 1;
    }
  });
  // cells outside the building: everything connected to the border
  const out = new Uint8Array(nx*ny), st = [];
  for (let i = 0; i < nx; i++) for (const j of [0, ny - 1]){ const c = j*nx + i; if (!blk[c] && !out[c]){ out[c] = 1; st.push(c); } }
  for (let j = 0; j < ny; j++) for (const i of [0, nx - 1]){ const c = j*nx + i; if (!blk[c] && !out[c]){ out[c] = 1; st.push(c); } }
  while (st.length){ const c = st.pop(), ci = c % nx, cj = (c - ci)/nx; for (const q of [ci > 0 ? c-1 : -1, ci < nx-1 ? c+1 : -1, cj > 0 ? c-nx : -1, cj < ny-1 ? c+nx : -1]) if (q >= 0 && !out[q] && !blk[q]){ out[q] = 1; st.push(q); } }
  return (rasters[S.curFloor] = { ...bb, cell, nx, ny, blk, outMask:out });
}
function regionAt(p){
  const r = getRaster(); if (!r) return null;
  const i = Math.floor((p.x - r.minx)/r.cell), j = Math.floor((p.y - r.miny)/r.cell);
  if (i < 0 || j < 0 || i >= r.nx || j >= r.ny || r.blk[j*r.nx+i]) return null;
  const mask = new Uint8Array(r.nx*r.ny), st = [j*r.nx+i]; mask[st[0]] = 1; let n = 0, edge = false;
  while (st.length){
    const c = st.pop(), ci = c % r.nx, cj = (c - ci)/r.nx; n++;
    if (ci === 0 || cj === 0 || ci === r.nx-1 || cj === r.ny-1) edge = true;
    const nb = [ci > 0 ? c-1 : -1, ci < r.nx-1 ? c+1 : -1, cj > 0 ? c-r.nx : -1, cj < r.ny-1 ? c+r.nx : -1];
    for (const q of nb) if (q >= 0 && !mask[q] && !r.blk[q]){ mask[q] = 1; st.push(q); }
  }
  return { mask, n, edge, r };
}
const inMask = (reg, x, y) => { const r = reg.r, i = Math.floor((x - r.minx)/r.cell), j = Math.floor((y - r.miny)/r.cell); return i >= 0 && j >= 0 && i < r.nx && j < r.ny && reg.mask[j*r.nx+i] === 1; };
// Footprint of a stair (or any furniture) as a polygon in plan coordinates
function footprint(f){ const a = rad(f.rot), c = Math.cos(a), s2 = Math.sin(a); return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u, v]) => { const lx = u*f.w/2, lz = v*f.d/2; return { x:f.x + lx*c - lz*s2, y:f.y + lx*s2 + lz*c }; }); }
function inFootprint(f, x, y, m = 0){ const a = rad(f.rot), dx = x - f.x, dy = y - f.y, lx = dx*Math.cos(a) + dy*Math.sin(a), lz = -dx*Math.sin(a) + dy*Math.cos(a); return Math.abs(lx) <= f.w/2 + m && Math.abs(lz) <= f.d/2 + m ? { lx, lz } : null; }
const isStair = f => !!f.def?.stair;
// Stairs that start on a lower floor and end at this floor (they need a hole in this floor)
function stairsInto(fl){ return S.floors.filter(b => b.elev < fl.elev).flatMap(b => b.furniture.filter(f => isStair(f) && Math.abs(b.elev + (f.elev || 0) + f.h - fl.elev) < 60)); }
function stairsUp(fl){ const above = floorsSorted().find(f => f.elev > fl.elev); return above ? fl.furniture.filter(f => isStair(f) && Math.abs(fl.elev + (f.elev || 0) + f.h - above.elev) < 60) : []; }
function canvasTex(cv){ const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
function rebuildFloor(){
  floorPlanCanvases = {};
  if (ok3d){ floorsG.traverse(o => { if (o.isMesh){ o.geometry.dispose(); ['map', 'alphaMap'].forEach(k => o.material[k]?.dispose()); o.material.dispose(); } }); while (floorsG.children.length) floorsG.remove(floorsG.children[0]); }
  const sorted = floorsSorted(), minE = sorted.length ? sorted[0].elev : 0;
  sorted.forEach((fl, idx) => withFloor(fl, () => {
    const r = getRaster(); if (!r) return;
    const N = r.nx*r.ny, upper = fl.elev > minE + 1 || !!firstHook('terrain'), above = sorted[idx + 1];
    const out = r.outMask;
    const holeIn = stairsInto(fl), holeUp = stairsUp(fl);
    fl._holes = holeIn;
    const mark = (list) => { const m = new Uint8Array(N); list.forEach(f => { for (let j = 0; j < r.ny; j++) for (let i = 0; i < r.nx; i++){ if (inFootprint(f, r.minx + (i+.5)*r.cell, r.miny + (j+.5)*r.cell)) m[j*r.nx+i] = 1; } }); return m; };
    const hIn = mark(holeIn), hUp = mark(holeUp);
    const base = new THREE.Color(S.settings.floor), b = [base.r*255, base.g*255, base.b*255];
    const mk = () => { const c = document.createElement('canvas'); c.width = r.nx; c.height = r.ny; const x = c.getContext('2d'); return { c, x, im:x.createImageData(r.nx, r.ny) }; };
    const C3 = mk(), CP = mk(), CA = mk(), CC = mk();
    const d3 = C3.im.data, dp = CP.im.data, da = CA.im.data, dc = CC.im.data;
    for (let k = 0; k < N; k++){
      d3[k*4] = b[0]; d3[k*4+1] = b[1]; d3[k*4+2] = b[2]; d3[k*4+3] = 255;
      const fa = upper && (out[k] || hIn[k]) ? 0 : 255; da[k*4] = da[k*4+1] = da[k*4+2] = fa; da[k*4+3] = 255;
      const ca = out[k] || hUp[k] ? 0 : 255; dc[k*4] = dc[k*4+1] = dc[k*4+2] = ca; dc[k*4+3] = 255;
    }
    let painted = 0;
    S.floorPaint.forEach(sd => {
      const reg = regionAt(sd); if (!reg) return; painted++;
      const c = new THREE.Color(sd.c), cc = [c.r*255, c.g*255, c.b*255];
      for (let k = 0; k < reg.mask.length; k++) if (reg.mask[k]){ d3[k*4] = dp[k*4] = cc[0]; d3[k*4+1] = dp[k*4+1] = cc[1]; d3[k*4+2] = dp[k*4+2] = cc[2]; dp[k*4+3] = 255; }
    });
    [C3, CP, CA, CC].forEach(o => o.x.putImageData(o.im, 0, 0));
    if (painted) floorPlanCanvases[fl.id] = CP.c;
    if (ok3d){
      const W = r.nx*r.cell, H = r.ny*r.cell, cx = r.minx + W/2, cz = r.miny + H/2;
      const floorM = new THREE.MeshStandardMaterial({ color:0xffffff, roughness:0.8, map:canvasTex(C3.c), alphaMap:upper ? new THREE.CanvasTexture(CA.c) : null, alphaTest:upper ? 0.5 : 0 });
      const fm = new THREE.Mesh(new THREE.PlaneGeometry(W, H), floorM); fm.rotation.x = -Math.PI/2; fm.position.set(cx, fl.elev + (upper ? 0.3 : 0), cz);
      fm.receiveShadow = true; fm.castShadow = upper; fm.userData = { fl:fl.id, isFloor:true }; floorsG.add(fm);
      if (above){ // the ceiling of this floor, with holes for stairs going up
        const ceilM = new THREE.MeshStandardMaterial({ color:new THREE.Color('#fbfaf7').convertSRGBToLinear(), roughness:0.95, alphaMap:new THREE.CanvasTexture(CC.c), alphaTest:0.5, side:THREE.BackSide });
        const cm = new THREE.Mesh(new THREE.PlaneGeometry(W, H), ceilM); cm.rotation.x = -Math.PI/2; cm.position.set(cx, fl.elev + (fl._maxH || S.settings.defH), cz);
        cm.castShadow = true; cm.receiveShadow = true; cm.userData = { fl:fl.id, ceil:true }; floorsG.add(cm);
      }
    }
  }));
  applyFloorVis(); reqPlan();
}
// In the 3D overview, floors above the one you are editing are hidden so you can look in from above
function applyFloorVis(){
  if (!ok3d || !S) return;
  const cur = curFl(), limit = view === '3d' ? cur.elev + 1 : Infinity, fe = id => S.floors.find(f => f.id === id)?.elev ?? 0;
  wallsG.children.forEach(g => { g.visible = fe(g.userData.fl) <= limit; });
  floorsG.children.forEach(m => { const e = fe(m.userData.fl); m.visible = e <= limit && !(m.userData.ceil && view === '3d' && e >= cur.elev - 1); });
  furnG.children.forEach(r => { r.visible = fe(r.userData.fl) <= limit; });
  runHooks('floorVis', limit, fe);
}

function scaledDef(f){
  const d = f.def, sx = f.w/(d.w||1), sy = f.h/(d.h||1), sz = f.d/(d.d||1);
  const parts = d.parts.map(p => {
    const q = Object.assign({}, p, { x:p.x*sx, y:p.y*sy, z:p.z*sz });
    if (p.s === 'cyl'){
      const ax = p.axis || 'y';
      if (ax === 'y'){ q.w = p.w*Math.min(sx,sz); q.h = p.h*sy; }
      else if (ax === 'x'){ q.w = p.w*Math.min(sy,sz); q.h = p.h*sx; }
      else { q.w = p.w*Math.min(sx,sy); q.h = p.h*sz; }
    } else { q.w = p.w*sx; q.h = p.h*sy; q.d = p.d*sz; }
    return q;
  });
  const sc = { x:sx, y:sy, z:sz };
  const joints = (d.joints || []).map(j => Object.assign({}, j, { pivot:[j.pivot[0]*sx, j.pivot[1]*sy, j.pivot[2]*sz],
    from: j.type === 'slide' ? j.from*sc[j.axis] : j.from, to: j.type === 'slide' ? j.to*sc[j.axis] : j.to }));
  const lights = (d.lights || []).map(L => Object.assign({}, L, { x:L.x*sx, y:L.y*sy, z:L.z*sz, r:L.r*Math.max(1, (sx+sy+sz)/3) }));
  return { parts, joints, lights };
}
function partGeom(p){
  if (p.s === 'cyl'){ const g = new THREE.CylinderGeometry(p.w/2, p.w/2, p.h, 18); if (p.axis === 'x') g.rotateZ(Math.PI/2); else if (p.axis === 'z') g.rotateX(Math.PI/2); return g; }
  if (p.s === 'sph'){ const g = new THREE.SphereGeometry(0.5, 20, 14); g.scale(p.w, p.h, p.d); return g; }
  return new THREE.BoxGeometry(p.w, p.h, p.d);
}
function buildFurniture(f){
  const root = new THREE.Group(); root.userData.fid = f.id;
  const { parts, joints, lights } = scaledDef(f);
  const isLamp = lights.length > 0;
  const byId = Object.fromEntries(joints.map(j => [j.id, j])), jmap = {};
  const getG = (id, depth = 0) => {
    if (!id || !byId[id] || depth > 8) return { g:root, pv:[0,0,0] };
    if (jmap[id]) return jmap[id];
    const j = byId[id], par = getG(j.parent, depth+1), g = new THREE.Group();
    g.position.set(j.pivot[0]-par.pv[0], j.pivot[1]-par.pv[1], j.pivot[2]-par.pv[2]); par.g.add(g);
    return (jmap[id] = { g, pv:j.pivot, j, base:g.position.clone() });
  };
  joints.forEach(j => getG(j.id));
  parts.forEach(p => {
    const e = getG(p.j), col = p.c || f.color;
    const m = new THREE.Mesh(partGeom(p), p.e ? glowMat(col, false) : mat(col, p.o || 1));
    m.position.set(p.x-e.pv[0], p.y-e.pv[1], p.z-e.pv[2]);
    // a lamp's own parts must not block its light
    m.castShadow = !(p.o < 1) && !p.e && !isLamp; m.receiveShadow = true; m.userData.fid = f.id; m.userData.col = col; m.userData.o = p.o || 1; if (p.e) m.userData.glow = 1;
    e.g.add(m);
  });
  lights.forEach(L => {
    const e = getG(L.j), pl = new THREE.PointLight(new THREE.Color(L.c).convertSRGBToLinear(), 0, L.r, 2);
    pl.position.set(L.x-e.pv[0], L.y-e.pv[1], L.z-e.pv[2]); pl.userData.base = L.i; pl.userData.c = L.c;
    if (countShadowLights() < MAX_SHADOW_LAMPS){ pl.castShadow = true; pl.shadow.mapSize.set(256, 256); pl.shadow.bias = -0.004; pl.shadow.camera.near = 4; pl.shadow.camera.far = L.r; }
    e.g.add(pl);
  });
  root.userData.jmap = jmap;
  return root;
}
function applyJoints(f, root){
  const jm = root.userData.jmap;
  for (const id in jm){
    const e = jm[id], t = clamp(f.j?.[id] ?? 0, 0, 1), v = e.j.from + (e.j.to - e.j.from)*t;
    e.g.position.copy(e.base); e.g.rotation.set(0,0,0);
    if (e.j.type === 'slide') e.g.position[e.j.axis] += v; else e.g.rotation[e.j.axis] = rad(v);
  }
}
function placeRoot(f, root){ const fl = furnFloor(f); root.position.set(f.x, (f.elev || 0) + (fl?.elev || 0), f.y); root.rotation.set(0, -rad(f.rot), 0); root.userData.fl = fl?.id; }
const _inv = new THREE.Matrix4(), _m = new THREE.Matrix4(), _v = new THREE.Vector3();
function computeHulls(f, root){
  root.updateMatrixWorld(true); _inv.copy(root.matrixWorld).invert();
  const hulls = []; let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;
  root.traverse(o => {
    if (!o.isMesh) return;
    _m.multiplyMatrices(_inv, o.matrixWorld);
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox, pts = []; let top = -1e9;
    for (let i = 0; i < 8; i++){
      _v.set(i&1 ? bb.max.x : bb.min.x, i&2 ? bb.max.y : bb.min.y, i&4 ? bb.max.z : bb.min.z).applyMatrix4(_m);
      pts.push([_v.x, _v.z]); top = Math.max(top, _v.y);
      minx=Math.min(minx,_v.x); maxx=Math.max(maxx,_v.x); minz=Math.min(minz,_v.z); maxz=Math.max(maxz,_v.z);
    }
    hulls.push({ pts:hull(pts), col:o.userData.col, top, o:o.userData.o });
  });
  hulls.sort((a,b) => a.top - b.top);
  f._lights = []; root.traverse(o => { if (o.isPointLight){ o.updateMatrixWorld(); _v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(_inv); f._lights.push([_v.x, _v.z, o.userData.base]); } });
  f._hulls = hulls; f._bb = { minx, maxx, minz, maxz };
}
// fallback hulls when WebGL is unavailable: footprint only
function footprintHull(f){ f._hulls = [{ pts:[[-f.w/2,-f.d/2],[f.w/2,-f.d/2],[f.w/2,f.d/2],[-f.w/2,f.d/2]], col:f.color, top:f.h, o:1 }]; f._bb = { minx:-f.w/2, maxx:f.w/2, minz:-f.d/2, maxz:f.d/2 }; }

function rebuildFurniture(f){
  if (!ok3d){ footprintHull(f); return; }
  const old = furnObjs.get(f.id);
  if (old){ furnG.remove(old); old.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  const root = buildFurniture(f); applyJoints(f, root); applyLight(f, root); placeRoot(f, root);
  furnG.add(root); furnObjs.set(f.id, root); computeHulls(f, root); if (S.curFloor && view === '3d') applyFloorVis(); if (isStair(f)) scheduleFloor();
}
function removeFurnObj(id){ if (S?.floors && allFurniture().some(f => f.id === id && isStair(f))) scheduleFloor(); const o = furnObjs.get(id); if (o){ furnG.remove(o); o.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); furnObjs.delete(id); } }
function updateFurnPose(f){ const r = furnObjs.get(f.id); if (r){ placeRoot(f, r); } if (isStair(f)) scheduleFloor(); }
function updateFurnJoints(f){ const r = furnObjs.get(f.id); if (r){ applyJoints(f, r); computeHulls(f, r); } }
function rebuildAll(){
  if (ok3d){ for (const id of [...furnObjs.keys()]) removeFurnObj(id); buildWalls(); }
  allFurniture().forEach(rebuildFurniture);
  applyFloorVis(); reqPlan();
}

/* ============================== view state & UI refs ============================== */
let view = 'plan', tool = 'select', sel = null;
const pv = { cx:450, cy:350, z:1 };
const orbit = { tx:450, ty:0, tz:350, dist:1400, yaw:rad(60), pitch:rad(50) };
const planCv = $('#cPlan'), pctx = planCv.getContext('2d'), c3 = $('#c3d'), stage = $('#stage');
let planDirty = true; const reqPlan = () => { planDirty = true; };
const anims = new Map(); // fid -> {jid: target}

/* ============================== plan drawing ============================== */
const sx = x => (x - pv.cx)*pv.z + planCv.clientWidth/2;
const sy = y => (y - pv.cy)*pv.z + planCv.clientHeight/2;
const wx = px => (px - planCv.clientWidth/2)/pv.z + pv.cx;
const wy = py => (py - planCv.clientHeight/2)/pv.z + pv.cy;
let ulImg = null, ulImgSrc = null;
function getUlImg(){
  if (!S.underlay?.src) return null;
  if (ulImgSrc !== S.underlay.src){ ulImg = new Image(); ulImg.onload = reqPlan; ulImg.src = S.underlay.src; ulImgSrc = S.underlay.src; }
  return ulImg.complete && ulImg.naturalWidth ? ulImg : null;
}
function shade(hex, k){ const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); }

let cursorW = null; // world cursor for previews
function drawPlan(){
  planDirty = false;
  const W = planCv.clientWidth, H = planCv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  if (!W || !H) return;
  if (planCv.width !== Math.round(W*dpr) || planCv.height !== Math.round(H*dpr)){ planCv.width = Math.round(W*dpr); planCv.height = Math.round(H*dpr); }
  const ctx = pctx; ctx.setTransform(dpr,0,0,dpr,0,0);
  const col = { paper:css('--paper'), grid:css('--grid'), major:css('--grid-major'), wall:css('--wall'), ink:css('--ink'), muted:css('--muted'), accent:css('--accent') };
  ctx.fillStyle = col.paper; ctx.fillRect(0,0,W,H);
  // grid
  const z = pv.z, minor = [10,50,100,500].find(s => s*z >= 7) || 1000, major = minor >= 100 ? minor*5 : 100;
  const x0 = wx(0), x1 = wx(W), y0 = wy(0), y1 = wy(H);
  ctx.lineWidth = 1;
  for (const [step, c] of [[minor, col.grid], [major, col.major]]){
    ctx.strokeStyle = c; ctx.beginPath();
    for (let x = Math.floor(x0/step)*step; x <= x1; x += step){ const X = Math.round(sx(x))+.5; ctx.moveTo(X,0); ctx.lineTo(X,H); }
    for (let y = Math.floor(y0/step)*step; y <= y1; y += step){ const Y = Math.round(sy(y))+.5; ctx.moveTo(0,Y); ctx.lineTo(W,Y); }
    ctx.stroke();
  }
  // underlay
  const ul = S.underlay, img = getUlImg();
  if (ul && img){ ctx.globalAlpha = ul.opacity ?? 0.5; ctx.drawImage(img, sx(ul.x), sy(ul.y), img.naturalWidth*ul.cmPerPx*z, img.naturalHeight*ul.cmPerPx*z); ctx.globalAlpha = 1; }
  // painted floors
  { const fpc = floorPlanCanvases[S.curFloor], fr = fpc && getRaster(); if (fpc && fr){ ctx.globalAlpha = 0.5; ctx.imageSmoothingEnabled = false; ctx.drawImage(fpc, sx(fr.minx), sy(fr.miny), fr.nx*fr.cell*z, fr.ny*fr.cell*z); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1; } }
  runHooks('planBase', ctx, col);
  drawGhostFloor(ctx, col);
  // furniture
  S.furniture.forEach(f => {
    if (!f._hulls) return;
    ctx.save(); ctx.translate(sx(f.x), sy(f.y)); ctx.rotate(rad(f.rot)); ctx.scale(z, z);
    ctx.lineWidth = 1/z; ctx.lineJoin = 'round';
    f._hulls.forEach(h => {
      if (h.pts.length < 3) return;
      ctx.beginPath(); h.pts.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.closePath();
      ctx.globalAlpha = h.o < 1 ? 0.35 : 1; ctx.fillStyle = h.col; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = shade(h.col, 0.62); ctx.stroke();
    });
    const isSel = sel?.kind === 'furn' && sel.id === f.id, b = f._bb;
    if (isStair(f)){ // arrow from the bottom step (front) to the top
      const L = f.d/2 - 6/z, hw = 6/z; ctx.strokeStyle = col.ink; ctx.fillStyle = col.ink; ctx.lineWidth = 1.5/z;
      ctx.beginPath(); ctx.moveTo(0, L); ctx.lineTo(0, -L + 8/z); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -L); ctx.lineTo(-hw, -L + 10/z); ctx.lineTo(hw, -L + 10/z); ctx.closePath(); ctx.fill(); }
    if (f.on !== false && f._lights?.length){
      f._lights.forEach(([lx, lz, bi]) => { const rr = 40 + 50*bi*(f.lightLevel ?? 1); const gr = ctx.createRadialGradient(lx, lz, 0, lx, lz, rr);
        gr.addColorStop(0, 'rgba(255,205,110,0.55)'); gr.addColorStop(1, 'rgba(255,205,110,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lx, lz, rr, 0, 7); ctx.fill(); });
    }
    if (isSel){ ctx.strokeStyle = col.accent; ctx.lineWidth = 2/z; ctx.setLineDash([6/z, 4/z]); ctx.strokeRect(b.minx-3/z, b.minz-3/z, b.maxx-b.minx+6/z, b.maxz-b.minz+6/z); ctx.setLineDash([]); }
    ctx.restore();
    const fw = (b.maxx-b.minx)*z;
    if (fw > 54 && (b.maxz-b.minz)*z > 22){
      ctx.font = `500 11px ${css('--f-body')}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const label = f.name.length*6.2 > fw-8 ? f.name.slice(0, Math.max(3, Math.floor((fw-8)/6.2)-1)) + '…' : f.name;
      const tw = ctx.measureText(label).width + 8;
      ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillRect(sx(f.x)-tw/2, sy(f.y)-8, tw, 16);
      ctx.fillStyle = '#1b201e'; ctx.fillText(label, sx(f.x), sy(f.y)+0.5);
    }
  });
  runHooks('planUnder', ctx, col);
  // walls
  S.walls.forEach(w => {
    const g = wg(w), e = wallExt(w), t2 = w.t/2;
    const pa = { x:w.a.x - g.ux*e.a, y:w.a.y - g.uy*e.a }, pb = { x:w.b.x + g.ux*e.b, y:w.b.y + g.uy*e.b };
    ctx.beginPath();
    ctx.moveTo(sx(pa.x + g.nx*t2), sy(pa.y + g.ny*t2)); ctx.lineTo(sx(pb.x + g.nx*t2), sy(pb.y + g.ny*t2));
    ctx.lineTo(sx(pb.x - g.nx*t2), sy(pb.y - g.ny*t2)); ctx.lineTo(sx(pa.x - g.nx*t2), sy(pa.y - g.ny*t2)); ctx.closePath();
    ctx.fillStyle = (sel?.kind === 'wall' && sel.id === w.id) ? col.accent : col.wall; ctx.fill();
    [['colA', 1], ['colB', -1]].forEach(([k, sd]) => { if (!w[k]) return; const o = sd*(t2 - Math.min(t2*0.35, 2.5/z));
      ctx.beginPath(); ctx.moveTo(sx(pa.x + g.nx*o), sy(pa.y + g.ny*o)); ctx.lineTo(sx(pb.x + g.nx*o), sy(pb.y + g.ny*o)); ctx.strokeStyle = w[k]; ctx.lineWidth = Math.max(2.5, Math.min(w.t*z*0.35, 5)); ctx.stroke(); });
  });
  // openings
  S.openings.forEach(o => {
    const w = wallById(o.wall); if (!w) return;
    const g = wg(w), t2 = w.t/2 + 0.6, s0 = clamp(o.off - o.w/2, 0, g.len), s1 = clamp(o.off + o.w/2, 0, g.len);
    const P = (s, k) => [sx(w.a.x + g.ux*s + g.nx*k), sy(w.a.y + g.uy*s + g.ny*k)];
    const isSel = sel?.kind === 'open' && sel.id === o.id, stroke = isSel ? col.accent : col.ink;
    ctx.beginPath(); [P(s0,-t2), P(s1,-t2), P(s1,t2), P(s0,t2)].forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.closePath();
    ctx.fillStyle = col.paper; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = isSel ? 2 : 1.2; ctx.beginPath();
    const ln = (a, b) => { ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); };
    ln(P(s0,-t2), P(s0,t2)); ln(P(s1,-t2), P(s1,t2));
    if (o.type === 'window'){ ln(P(s0,-w.t/6), P(s1,-w.t/6)); ln(P(s0,w.t/6), P(s1,w.t/6)); ctx.stroke(); }
    else if (o.type !== 'door'){ ctx.stroke(); ctx.setLineDash([3,3]); ctx.lineWidth = 1; ctx.beginPath(); ln(P(s0,0), P(s1,0)); ctx.stroke(); ctx.setLineDash([]); }
    else {
      ctx.stroke();
      const side = o.side ? -1 : 1, hs = o.hinge ? s1 : s0, other = o.hinge ? s0 : s1, L = s1 - s0;
      const dd = doorDir(w, side, o.hinge ? -1 : 1, o.open);
      const H0 = P(hs, side*w.t/2), tip = [H0[0] + dd.x*L*z, H0[1] + dd.y*L*z];
      ctx.beginPath(); ctx.moveTo(H0[0], H0[1]); ctx.lineTo(tip[0], tip[1]); ctx.lineWidth = isSel ? 2.4 : 1.8; ctx.stroke();
      const a1 = Math.atan2(g.ny*side, g.nx*side), a2 = Math.atan2(g.uy*Math.sign(other-hs), g.ux*Math.sign(other-hs));
      let dA = a2 - a1; while (dA > Math.PI) dA -= 2*Math.PI; while (dA < -Math.PI) dA += 2*Math.PI;
      ctx.beginPath(); ctx.arc(H0[0], H0[1], L*z, a1, a2, dA < 0); ctx.lineWidth = 1; ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]);
    }
  });
  // dimensions
  ctx.font = `500 11px ${css('--f-mono')}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  S.walls.forEach(w => {
    const isSel = sel?.kind === 'wall' && sel.id === w.id;
    if (!S.settings.dims && !isSel) return;
    const g = wg(w); if (g.len*z < 60) return;
    const off = w.t/2 + 14/z, mx = (w.a.x+w.b.x)/2 + g.nx*off, my = (w.a.y+w.b.y)/2 + g.ny*off;
    let ang = Math.atan2(g.uy, g.ux); if (ang > Math.PI/2) ang -= Math.PI; if (ang < -Math.PI/2) ang += Math.PI;
    ctx.save(); ctx.translate(sx(mx), sy(my)); ctx.rotate(ang);
    const txt = fmt(g.len); const tw = ctx.measureText(txt).width + 6;
    ctx.fillStyle = col.paper; ctx.fillRect(-tw/2, -7, tw, 14);
    ctx.fillStyle = isSel ? col.accent : col.muted; ctx.fillText(txt, 0, 0.5); ctx.restore();
  });
  // selection handles
  ctx.lineWidth = 1.5;
  if (sel?.kind === 'wall'){ const w = wallById(sel.id); if (w) [w.a, w.b].forEach((p, i) => { ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 6, 0, 7); ctx.fillStyle = col.paper; ctx.fill(); ctx.strokeStyle = col.accent; ctx.stroke(); ctx.fillStyle = col.accent; ctx.font = `600 10px ${css('--f-mono')}`; ctx.fillText(i ? 'B' : 'A', sx(p.x), sy(p.y) - 14); }); }
  if (sel?.kind === 'furn'){ const f = furnById(sel.id); if (f){ const h = rotHandle(f); ctx.strokeStyle = col.accent; ctx.beginPath(); ctx.moveTo(sx(f.x), sy(f.y)); ctx.lineTo(h.x, h.y); ctx.setLineDash([3,3]); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(h.x, h.y, 7, 0, 7); ctx.fillStyle = col.accent; ctx.fill();
    ctx.font = `500 11px ${css('--f-mono')}`; ctx.fillStyle = col.accent; ctx.fillText(`${fmt(f.w)} × ${fmt(f.d)} · ${fmt(((f.rot%360)+360)%360)}°`, sx(f.x), sy(f.y) + ((f._bb.maxz - f._bb.minz)/2)*z + 30); } }
  // tool previews
  if (tool === 'wall' && wallDraw.pts.length && cursorW){
    const a = wallDraw.pts[wallDraw.pts.length-1], b = wallDraw.preview || cursorW;
    ctx.strokeStyle = col.accent; ctx.lineWidth = Math.max(2, S.settings.defT*z); ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(sx(a.x), sy(a.y)); ctx.lineTo(sx(b.x), sy(b.y)); ctx.stroke(); ctx.globalAlpha = 1;
    const L = dist(a, b); ctx.font = `600 12px ${css('--f-mono')}`; ctx.fillStyle = col.accent;
    ctx.fillText((wallDraw.typed ? wallDraw.typed + '▏' : fmt(L)) + ' cm', sx((a.x+b.x)/2), sy((a.y+b.y)/2) - 16);
  }
  if ((tool === 'wall' || tool === 'room') && cursorW){ const p = wallDraw.preview || cursorW; ctx.strokeStyle = col.accent; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx(p.x)-8, sy(p.y)); ctx.lineTo(sx(p.x)+8, sy(p.y)); ctx.moveTo(sx(p.x), sy(p.y)-8); ctx.lineTo(sx(p.x), sy(p.y)+8); ctx.stroke(); }
  if (tool === 'room' && roomDraw){ const { a, b } = roomDraw; ctx.strokeStyle = col.accent; ctx.lineWidth = Math.max(2, S.settings.defT*z); ctx.globalAlpha = .55; ctx.strokeRect(sx(Math.min(a.x,b.x)), sy(Math.min(a.y,b.y)), Math.abs(b.x-a.x)*z, Math.abs(b.y-a.y)*z); ctx.globalAlpha = 1;
    ctx.font = `600 12px ${css('--f-mono')}`; ctx.fillStyle = col.accent; ctx.fillText(`${fmt(Math.abs(b.x-a.x))} × ${fmt(Math.abs(b.y-a.y))}`, sx((a.x+b.x)/2), sy((a.y+b.y)/2)); }
  if (tool === 'calib'){ ctx.strokeStyle = col.accent; ctx.fillStyle = col.accent; ctx.lineWidth = 2; const pts = calib.pts.concat(calib.pts.length === 1 && cursorW ? [cursorW] : []);
    pts.forEach(p => { ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 4, 0, 7); ctx.fill(); }); if (pts.length === 2){ ctx.beginPath(); ctx.moveTo(sx(pts[0].x), sy(pts[0].y)); ctx.lineTo(sx(pts[1].x), sy(pts[1].y)); ctx.stroke(); } }
  runHooks('planOver', ctx, col);
  // viewer marker
  const v = S.viewer, vx = sx(v.x), vy = sy(v.y);
  ctx.save(); ctx.translate(vx, vy); ctx.rotate(rad(v.a));
  ctx.fillStyle = col.accent; ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.moveTo(0,0); ctx.arc(0, 0, 46, -0.55, 0.55); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fillStyle = col.accent; ctx.fill(); ctx.strokeStyle = col.paper; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(6, -5); ctx.lineTo(6, 5); ctx.closePath(); ctx.fillStyle = col.accent; ctx.fill();
  ctx.restore();
  // sunlit floor (approximate) + compass
  if (S.sun.on) drawSunPatches(ctx, col);
  drawCompass(ctx, col, W);
  // HUD
  $('#hud').textContent = (cursorW ? `x ${fmt(cursorW.x)}  y ${fmt(cursorW.y)}   ` : '') + `rutnät ${minor} cm`;
}
function rotHandle(f){ const b = f._bb || { maxz:f.d/2 }; const L = b.maxz*pv.z + 26, a = rad(f.rot); return { x: sx(f.x) - Math.sin(a)*L, y: sy(f.y) + Math.cos(a)*L }; }

/* ============================== floors: plan ghost, switching, adding ============================== */
function drawGhostFloor(ctx, col){
  const cur = curFl(), below = floorsSorted().filter(f => f.elev < cur.elev).pop();
  if (below){
    ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = col.wall;
    below.walls.forEach(w => { const g = wg(w), t2 = w.t/2; ctx.beginPath();
      [[w.a, t2], [w.b, t2], [w.b, -t2], [w.a, -t2]].forEach(([q, k], i) => { const X = sx(q.x + g.nx*k), Y = sy(q.y + g.ny*k); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fill(); });
    ctx.restore();
  }
  (cur._holes || []).forEach(f => { const pts = footprint(f); ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = col.ink; ctx.lineWidth = 1.2; ctx.beginPath();
    pts.forEach((q, i) => i ? ctx.lineTo(sx(q.x), sy(q.y)) : ctx.moveTo(sx(q.x), sy(q.y))); ctx.closePath(); ctx.stroke();
    ctx.font = `500 11px ${css('--f-mono')}`; ctx.fillStyle = col.muted; ctx.textAlign = 'center'; ctx.fillText('trapphål', sx(f.x), sy(f.y)); ctx.restore(); });
}
function renderFloorUI(){
  if (!S) return;
  const cur = curFl(), list = floorsSorted().reverse();
  $('#floorBar').innerHTML = list.map(f => `<button data-fl="${f.id}" aria-pressed="${f.id === cur.id}" title="${esc(f.name)} · golv ${fmt(f.elev)} cm">${esc(f.name)}</button>`).join('') + `<button data-fladd title="Lägg till en våning ovanför">+</button>`;
  $('#flName').value = cur.name; $('#flElev').value = cur.elev; $('#floorPill').textContent = cur.name;
  $('#flDel').disabled = S.floors.length < 2;
}
function switchFloor(id, quiet){
  if (id === S.curFloor) return;
  S.curFloor = id; if (!quiet) sel = null; wallDraw.pts = []; roomDraw = null;
  renderFloorUI(); syncSettingsUI(); renderTools(); if (!quiet) renderInspector();
  if (view === '3d') orbit.ty = curFl().elev;
  applyFloorVis(); runHooks('floor'); reqPlan(); scheduleSave();
}
function exteriorWalls(){
  return S.walls.filter(w => { const g = wg(w), m = { x:(w.a.x + w.b.x)/2, y:(w.a.y + w.b.y)/2 }, r = getRaster(), off = w.t/2 + (r ? r.cell*3 : 6);
    return [1, -1].some(sd => { const reg = regionAt({ x:m.x + g.nx*sd*off, y:m.y + g.ny*sd*off }); return reg && reg.edge; }); });
}
function addFloor(dir){
  pushUndo();
  const cur = curFl(), sorted = floorsSorted(), gap = (cur._maxH || S.settings.defH) + 30;
  const copy = $('#flCopy').checked ? exteriorWalls().map(w => ({ id:uid(), a:{ ...w.a }, b:{ ...w.b }, t:w.t, h:S.settings.defH })) : [];
  let elev;
  if (dir > 0){ elev = cur.elev + gap; sorted.filter(f => f.elev > cur.elev).forEach(f => { f.elev += gap; }); }
  else { elev = cur.elev - gap; sorted.filter(f => f.elev < cur.elev).forEach(f => { f.elev -= gap; }); }
  const lowest = dir < 0 && !sorted.some(f => f.elev < elev);
  const fl = { id:'f' + uid(), name:lowest && elev < 0 ? 'Källare' : 'Plan ' + (S.floors.length + 1), elev, walls:copy, openings:[], furniture:[], floorPaint:[], underlay:null };
  FLOOR_KEYS.forEach(k => { if (!(k in fl)) fl[k] = k === 'underlay' ? null : []; });
  S.floors.push(fl); switchFloor(fl.id);
  rebuildAll(); changed();
  toast(`${fl.name} är tillagd${copy.length ? ` med ${copy.length} ytterväggar kopierade` : ''}. Lägg till en trappa från biblioteket för att gå mellan våningarna.`);
}
function deleteFloor(){
  if (S.floors.length < 2) return;
  pushUndo();
  const cur = curFl();
  cur.furniture.forEach(f => removeFurnObj(f.id));
  S.floors = S.floors.filter(f => f !== cur);
  S.curFloor = floorsSorted()[0].id; sel = null;
  rebuildAll(); renderFloorUI(); syncSettingsUI(); renderTools(); renderInspector(); runHooks('floor'); changed();
}
$('#floorBar').addEventListener('click', e => { const b = e.target.closest('[data-fl]'); if (b) switchFloor(b.dataset.fl); if (e.target.closest('[data-fladd]')) addFloor(1); });
$('#flUp').addEventListener('click', () => addFloor(1));
$('#flDown').addEventListener('click', () => addFloor(-1));
$('#flDel').addEventListener('click', e => confirmBtn(e.currentTarget, 'Ta bort allt på våningen?', deleteFloor));
$('#flName').addEventListener('change', e => { pushUndo(); curFl().name = e.target.value.slice(0, 40) || curFl().name; renderFloorUI(); changed(); });
$('#flElev').addEventListener('change', e => { pushUndo(); curFl().elev = Math.round(num(e.target.value, curFl().elev)); rebuildAll(); renderFloorUI(); changed(); });

/* ============================== snapping ============================== */
function snapPt(p, { exclude = [], from = null, free = false } = {}){
  if (free) return { x:r1(p.x), y:r1(p.y) };
  const g = S.settings.snap || 5, tol = 12/pv.z;
  let best = null, bd = tol;
  S.walls.forEach(w => ['a','b'].forEach(e => { if (exclude.includes(w[e])) return; const d = dist(w[e], p); if (d < bd){ bd = d; best = { x:w[e].x, y:w[e].y }; } }));
  if (best) return best;
  if (from){
    const dx = p.x-from.x, dy = p.y-from.y, L = Math.hypot(dx,dy), ang = deg(Math.atan2(dy,dx)), sn = Math.round(ang/45)*45;
    if (L > 0 && Math.abs(ang - sn) < 7){ const Lr = Math.round(L/g)*g; return { x:r1(from.x + Math.cos(rad(sn))*Lr), y:r1(from.y + Math.sin(rad(sn))*Lr) }; }
  }
  for (const w of S.walls){
    if (exclude.includes(w.a) || exclude.includes(w.b)) continue;
    const r = segDist(p, w.a, w.b);
    if (r.t > 0 && r.t < 1 && r.d < 8/pv.z){ const G = wg(w); const s = Math.round(r.s/g)*g; return { x:r1(w.a.x + G.ux*s), y:r1(w.a.y + G.uy*s) }; }
  }
  return { x:Math.round(p.x/g)*g, y:Math.round(p.y/g)*g };
}

/* ============================== plan interaction ============================== */
const wallDraw = { pts:[], typed:'', preview:null };
let roomDraw = null;
const calib = { pts:[], measured:0 };
let drag = null;
const pointers = new Map();

function evW(e){ const r = planCv.getBoundingClientRect(); return { x:wx(e.clientX - r.left), y:wy(e.clientY - r.top), px:e.clientX - r.left, py:e.clientY - r.top }; }
function hitTest(p){
  const tolPx = 6/pv.z;
  const hk = firstHook('hit', p); if (hk) return hk;
  if (sel?.kind === 'furn'){ const f = furnById(sel.id); if (f){ const h = rotHandle(f); if (Math.hypot(h.x - p.px, h.y - p.py) < 11) return { kind:'rot', f }; } }
  if (sel?.kind === 'wall'){ const w = wallById(sel.id); if (w) for (const e of ['a','b']) if (Math.hypot(sx(w[e].x)-p.px, sy(w[e].y)-p.py) < 10) return { kind:'end', w, e }; }
  if (Math.hypot(sx(S.viewer.x)-p.px, sy(S.viewer.y)-p.py) < 12) return { kind:'viewer' };
  for (const o of S.openings){ const w = wallById(o.wall); if (!w) continue; const r = segDist(p, w.a, w.b); if (r.d < w.t/2 + tolPx && Math.abs(r.s - o.off) < o.w/2) return { kind:'open', o, w }; }
  for (let i = S.furniture.length-1; i >= 0; i--){
    const f = S.furniture[i]; if (!f._bb) continue;
    const dx = p.x - f.x, dy = p.y - f.y, a = rad(f.rot), lx = dx*Math.cos(a) + dy*Math.sin(a), lz = -dx*Math.sin(a) + dy*Math.cos(a), b = f._bb;
    if (lx >= b.minx - tolPx && lx <= b.maxx + tolPx && lz >= b.minz - tolPx && lz <= b.maxz + tolPx){
      // prefer smaller item on top when overlapping (e.g. rug under table)
      const cands = S.furniture.filter(g => { if (!g._bb) return false; const dx2 = p.x-g.x, dy2 = p.y-g.y, a2 = rad(g.rot), lx2 = dx2*Math.cos(a2)+dy2*Math.sin(a2), lz2 = -dx2*Math.sin(a2)+dy2*Math.cos(a2), bb = g._bb; return lx2 >= bb.minx-tolPx && lx2 <= bb.maxx+tolPx && lz2 >= bb.minz-tolPx && lz2 <= bb.maxz+tolPx; });
      cands.sort((A,B) => (A._bb.maxx-A._bb.minx)*(A._bb.maxz-A._bb.minz) - (B._bb.maxx-B._bb.minx)*(B._bb.maxz-B._bb.minz));
      return { kind:'furn', f: cands[0] || f };
    }
  }
  for (const w of S.walls){ const r = segDist(p, w.a, w.b); if (r.d < w.t/2 + tolPx) return { kind:'wall', w }; }
  return null;
}
function select(s){ sel = s; renderInspector(); reqPlan(); runHooks('select', s); }

planCv.addEventListener('pointerdown', e => {
  planCv.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
  if (pointers.size === 2){ const [a, b] = [...pointers.values()]; drag = { kind:'pinch', d0:Math.hypot(a.x-b.x, a.y-b.y), z0:pv.z }; return; }
  const p = evW(e); cursorW = p;
  const start = { px:p.px, py:p.py, x:p.x, y:p.y, moved:false, undo:false };
  if (e.button === 1 || e.button === 2 || (e.button === 0 && spaceDown)){ drag = { kind:'pan', ...start, cx:pv.cx, cy:pv.cy }; return; }
  { const c = compassPos(); if (Math.hypot(p.px - c.x, p.py - c.y) < c.r + 6){ drag = { kind:'north', ...start }; return; } }
  if (tool === 'room'){ const a = snapPt(p); roomDraw = { a, b:a }; drag = { kind:'room', ...start }; return; }
  if (tool === 'ulmove' && S.underlay){ drag = { kind:'ulmove', ...start, ox:S.underlay.x, oy:S.underlay.y }; return; }
  { const td = firstHook('toolDown', tool, p, e); if (td){ drag = { ...start, ...td }; return; } }
  if (tool !== 'select'){ drag = { kind:'click', ...start, cx:pv.cx, cy:pv.cy }; return; }
  const h = hitTest(p);
  if (!h){ drag = { kind:'pan', ...start, cx:pv.cx, cy:pv.cy, deselect:true }; return; }
  if (h.kind === 'custom'){ h.down?.(); drag = { ...start, ...h }; return; }
  if (h.kind === 'rot') drag = { kind:'rot', f:h.f, ...start };
  else if (h.kind === 'end') drag = { kind:'end', pts:[h.w[h.e], ...endsAt(h.w[h.e], h.w)], w:h.w, ...start };
  else if (h.kind === 'viewer') drag = { kind:'viewer', ...start, ox:S.viewer.x, oy:S.viewer.y };
  else if (h.kind === 'open'){ select({ kind:'open', id:h.o.id }); drag = { kind:'open', o:h.o, w:h.w, ...start, off0:h.o.off }; }
  else if (h.kind === 'furn'){ select({ kind:'furn', id:h.f.id }); drag = { kind:'furn', f:h.f, ...start, ox:h.f.x, oy:h.f.y }; }
  else if (h.kind === 'wall'){
    select({ kind:'wall', id:h.w.id });
    const pts = new Set([h.w.a, h.w.b, ...endsAt(h.w.a, h.w), ...endsAt(h.w.b, h.w)]);
    drag = { kind:'wall', w:h.w, pts:[...pts].map(q => ({ q, x:q.x, y:q.y })), ...start };
  }
});
planCv.addEventListener('pointermove', e => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
  const p = evW(e); cursorW = { x:p.x, y:p.y };
  if (tool === 'wall'){ const last = wallDraw.pts[wallDraw.pts.length-1]; wallDraw.preview = snapPt(p, { from:last, free:e.altKey }); }
  else if (tool === 'room' && !drag) wallDraw.preview = snapPt(p, { free:e.altKey });
  else wallDraw.preview = null;
  reqPlan();
  if (!drag) { planCv.style.cursor = tool === 'select' ? (hitTest(p) ? 'pointer' : 'grab') : 'crosshair'; return; }
  if (drag.kind === 'pinch'){ const [a, b] = [...pointers.values()]; if (a && b){ pv.z = clamp(drag.z0 * Math.hypot(a.x-b.x, a.y-b.y)/drag.d0, 0.05, 12); } return; }
  const dpx = p.px - drag.px, dpy = p.py - drag.py;
  if (!drag.moved && Math.hypot(dpx, dpy) < 4) return;
  drag.moved = true;
  const once = () => { if (!drag.undo){ pushUndo(); drag.undo = true; } };
  const g = S.settings.snap || 5;
  switch (drag.kind){
    case 'pan': case 'click': pv.cx = drag.cx - dpx/pv.z; pv.cy = drag.cy - dpy/pv.z; planCv.style.cursor = 'grabbing'; break;
    case 'room': roomDraw.b = snapPt(p, { free:e.altKey }); break;
    case 'ulmove': S.underlay.x = r1(drag.ox + (p.x - drag.x)); S.underlay.y = r1(drag.oy + (p.y - drag.y)); break;
    case 'furn': { once(); const f = drag.f; f.x = r1(drag.ox + (p.x - drag.x)); f.y = r1(drag.oy + (p.y - drag.y)); if (!e.altKey){ f.x = Math.round(f.x); f.y = Math.round(f.y); } updateFurnPose(f); break; }
    case 'rot': { once(); const f = drag.f; let a = deg(Math.atan2(p.y - f.y, p.x - f.x)) - 90; const st = e.altKey ? 1 : (e.shiftKey ? 45 : 15); f.rot = ((Math.round(a/st)*st) % 360 + 360) % 360; updateFurnPose(f); break; }
    case 'custom': drag.move?.(p, e, once); break;
    case 'viewer': S.viewer.x = r1(drag.ox + (p.x - drag.x)); S.viewer.y = r1(drag.oy + (p.y - drag.y)); break;
    case 'north': { once(); const c = compassPos(); let a = deg(Math.atan2(p.px - c.x, -(p.py - c.y))); const st = e.altKey ? 1 : 5; S.north = ((Math.round(a/st)*st) % 360 + 360) % 360; $('#sunNorth').value = S.north; updateSun(); buildViews(); break; }
    case 'open': { once(); const G = wg(drag.w); const r = segDist(p, drag.w.a, drag.w.b); drag.o.off = clamp(Math.round(r.s/ (e.altKey?1:g))*(e.altKey?1:g), drag.o.w/2, G.len - drag.o.w/2); buildWalls(); break; }
    case 'end': { once(); const q = snapPt(p, { exclude:drag.pts, from:(drag.w.a === drag.pts[0] ? drag.w.b : drag.w.a), free:e.altKey }); drag.pts.forEach(pt => { pt.x = q.x; pt.y = q.y; }); S.walls.forEach(clampOpenings); buildWalls(); break; }
    case 'wall': { once(); let dx = p.x - drag.x, dy = p.y - drag.y; if (!e.altKey){ dx = Math.round(dx/g)*g; dy = Math.round(dy/g)*g; } drag.pts.forEach(o => { o.q.x = r1(o.x + dx); o.q.y = r1(o.y + dy); }); S.walls.forEach(clampOpenings); buildWalls(); break; }
  }
});
function endDrag(e){
  pointers.delete(e.pointerId);
  if (!drag) return;
  const d = drag; drag = null;
  if (d.kind === 'pinch') return;
  if (d.kind === 'custom'){ d.end?.(d.moved); reqPlan(); return; }
  const p = evW(e);
  if (!d.moved){
    if (d.kind === 'pan' && d.deselect) select(null);
    if (d.kind === 'click') toolClick(snapOrRaw(p, e), e, p);
  }
  if (d.kind === 'room' && roomDraw){
    const { a, b } = roomDraw; roomDraw = null;
    if (Math.abs(b.x-a.x) > 20 && Math.abs(b.y-a.y) > 20){
      pushUndo();
      const t = S.settings.defT, h = S.settings.defH, P = [a, { x:b.x, y:a.y }, b, { x:a.x, y:b.y }];
      for (let i = 0; i < 4; i++) S.walls.push({ id:uid(), a:{ ...P[i] }, b:{ ...P[(i+1)%4] }, t, h });
      buildWalls(); changed();
    }
  }
  if (d.moved && ['furn','rot','end','wall','open','viewer','ulmove','north'].includes(d.kind)){ changed(); renderInspector(); }
  reqPlan();
}
function snapOrRaw(p, e){ if (tool === 'wall'){ const last = wallDraw.pts[wallDraw.pts.length-1]; return snapPt(p, { from:last, free:e.altKey }); } return p; }
planCv.addEventListener('pointerup', endDrag);
planCv.addEventListener('pointercancel', endDrag);
planCv.addEventListener('pointerleave', () => { if (!drag){ cursorW = null; reqPlan(); } });
planCv.addEventListener('contextmenu', e => { e.preventDefault(); if (tool === 'wall') finishWall(); });
planCv.addEventListener('dblclick', e => { if (tool === 'wall') return finishWall(); if (tool === 'select'){ const h = hitTest(evW(e)); if (h?.kind === 'furn') interact(h.f); if (h?.kind === 'open' && h.o.type === 'door') toggleDoor(h.o); } });
planCv.addEventListener('wheel', e => {
  e.preventDefault();
  const p = evW(e), k = Math.exp(-e.deltaY * 0.0015), nz = clamp(pv.z * k, 0.05, 12);
  pv.cx = p.x - (p.px - planCv.clientWidth/2)/nz; pv.cy = p.y - (p.py - planCv.clientHeight/2)/nz; pv.z = nz; reqPlan();
}, { passive:false });

function toolClick(p, e, raw){
  if (firstHook('toolClick', tool, p, raw, e)) return;
  if (tool === 'wall'){
    const pts = wallDraw.pts;
    if (pts.length){
      const last = pts[pts.length-1];
      if (dist(last, p) < 1) { finishWall(); return; }
      pushUndo(); S.walls.push({ id:uid(), a:{ ...last }, b:{ ...p }, t:S.settings.defT, h:S.settings.defH }); buildWalls(); changed();
      if (dist(pts[0], p) < 1 && pts.length > 1){ wallDraw.pts = []; wallDraw.typed = ''; showTip(); reqPlan(); return; }
    }
    pts.push({ ...p }); wallDraw.typed = ''; showTip();
  } else if (tool === 'paintwall'){
    if (!paintWallAt(raw)) toast('Klicka nära en vägg, på den sida som ska målas.');
  } else if (tool === 'paintfloor'){
    paintFloorAt(raw);
  } else if (tool === 'door' || tool === 'window' || tool === 'opening'){
    let best = null, bd = 30/pv.z;
    S.walls.forEach(w => { const r = segDist(raw, w.a, w.b); if (r.t >= 0 && r.t <= 1 && r.d < Math.max(bd, w.t/2 + 4/pv.z)){ bd = r.d; best = { w, s:r.s }; } });
    if (!best){ toast('Klicka på en vägg för att placera ' + (tool === 'door' ? 'dörren' : tool === 'opening' ? 'dörröppningen' : 'fönstret') + '.'); return; }
    pushUndo();
    const o = tool === 'opening' ? { id:uid(), wall:best.w.id, type:'opening', off:best.s, w:90, h:210, sill:0, hinge:0, side:0 }
            : tool === 'door' ? { id:uid(), wall:best.w.id, type:'door', off:best.s, w:90, h:205, sill:0, hinge:0, side:0, open:1 }
                              : { id:uid(), wall:best.w.id, type:'window', off:best.s, w:120, h:140, sill:80, hinge:0, side:0 };
    o.off = Math.round(o.off); S.openings.push(o); clampOpenings(best.w); buildWalls(); changed();
    setTool('select'); select({ kind:'open', id:o.id });
  } else if (tool === 'calib'){
    calib.pts.push({ x:raw.x, y:raw.y });
    if (calib.pts.length === 2){ calib.measured = dist(calib.pts[0], calib.pts[1]); renderInspector(); }
    if (calib.pts.length > 2){ calib.pts = [{ x:raw.x, y:raw.y }]; calib.measured = 0; renderInspector(); }
  }
}
function finishWall(){ wallDraw.pts = []; wallDraw.typed = ''; showTip(); reqPlan(); }

/* ============================== tools ============================== */
const IC = {
  select:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 3l13 8-6 1.5L9 19z"/></svg>',
  wall:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 17L17 5" stroke-width="4"/><circle cx="3.5" cy="17" r="1.8" fill="currentColor"/><circle cx="17" cy="5" r="1.8" fill="currentColor"/></svg>',
  room:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><rect x="4" y="5" width="16" height="14"/></svg>',
  door:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 20h4M17 20h4" stroke-width="3"/><path d="M7 20V7"/><path d="M7 7a13 13 0 0 1 10 13" stroke-dasharray="2 2"/></svg>',
  opening:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12h5M17 12h5" stroke-width="5"/><path d="M7 12h10" stroke-dasharray="2 2"/></svg>',
  window:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12h3M19 12h3" stroke-width="5"/><path d="M5 10h14M5 14h14M5 9v6M19 9v6"/></svg>',
  calib:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="8" width="20" height="8" rx="1"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/></svg>',
  ulmove:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>',
};
const TOOLS = [
  ['select','Markera','Klicka för att markera. Dra möbler, väggar och ändpunkter. Dra i tom yta för att panorera, scrolla för att zooma.'],
  ['wall','Vägg','Klicka punkt för punkt. Skriv en längd och tryck Enter för exakt mått. Dubbelklick, högerklick eller Esc avslutar. Alt = ingen snäppning.'],
  ['room','Rum','Dra en rektangel för att skapa fyra väggar.'],
  ['door','Dörr','Klicka på en vägg för att sätta in en dörr.'],
  ['window','Fönster','Klicka på en vägg för att sätta in ett fönster.'],
  ['opening','Öppning','Klicka på en vägg för att ta upp en dörröppning utan dörr.'],
  ['paintwall','Måla vägg','Klicka på den sida av väggen som ska målas. Med “alla väggar i rummet” målas hela rummet.'],
  ['paintfloor','Måla golv','Klicka inne i ett rum för att byta golvfärg i just det rummet.'],
  ['calib','Kalibrera','Klicka på två punkter på planritningsbilden med känt avstånd, ange sedan det verkliga måttet till höger.'],
  ['ulmove','Flytta bild','Dra för att flytta planritningsbilden så att den ligger under väggarna.'],
];
function renderTools(){
  $('#tools').innerHTML = TOOLS.filter(t => !t[3] && !['paintwall','paintfloor'].includes(t[0]) && (!['calib','ulmove'].includes(t[0]) || S.underlay)).map(([k, n]) => `<button class="tool" data-tool="${k}" aria-pressed="${tool===k}">${IC[k]}<span>${n}</span></button>`).join('');
  document.querySelectorAll('.tool.wide[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === tool));
  const t = TOOLS.find(t => t[0] === tool); $('#toolName').textContent = t ? t[1] : ''; $('#toolHint').textContent = t ? t[2] : '';
  runHooks('tools');
}
$('#tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });
function setTool(t){ tool = t; wallDraw.pts = []; wallDraw.typed = ''; roomDraw = null; if (t === 'calib'){ calib.pts = []; calib.measured = 0; } renderTools(); showTip(); if (t === 'calib') renderInspector(); reqPlan(); if (view !== 'plan' && !['select','paintwall','paintfloor'].includes(t)) setView('plan'); }
document.querySelectorAll('.tool.wide[data-tool]').forEach(b => b.addEventListener('click', () => setTool(tool === b.dataset.tool ? 'select' : b.dataset.tool)));
function showTip(){
  const tip = $('#tip'); let s = '';
  if (tool === 'paintwall') s = (view === 'walk' ? 'Sikta med korset och klicka på väggen' : 'Klicka på den sida av väggen som ska målas') + ' · Esc avslutar';
  else if (tool === 'paintfloor') s = 'Klicka i ett rum för att byta golvfärg · Esc avslutar';
  else if (view === 'plan' && firstHook('tip', tool)) s = firstHook('tip', tool);
  else if (view === 'plan'){
    if (tool === 'wall') s = wallDraw.pts.length ? 'Klicka nästa punkt · skriv längd + Enter · Esc avslutar' : 'Klicka där väggen ska börja';
    else if (tool === 'calib') s = calib.pts.length < 2 ? `Klicka punkt ${calib.pts.length + 1} av 2 på bilden` : 'Ange verkligt mått i panelen till höger';
    else if (tool === 'door' || tool === 'window' || tool === 'opening') s = 'Klicka på en vägg';
  }
  tip.hidden = !s; tip.textContent = s;
}

/* ============================== inspector ============================== */
const insp = $('#insp');
const nf = (label, k, v, attrs = '') => `<label class="f">${label}<input type="number" data-k="${k}" value="${r1(v)}" step="any" ${attrs}></label>`;
function renderInspector(){ renderInspector0(); applyCollapse(insp); }
function renderInspector0(){
  if (tool === 'calib' && S.underlay){
    insp.innerHTML = `<section class="sec"><div class="insp-title"><span class="kind">Kalibrera</span></div>
      <div class="hint">${calib.pts.length < 2 ? 'Klicka på två punkter i planritningsbilden, t.ex. ändarna på en måttsatt vägg.' : `Avstånd enligt nuvarande skala: <b>${fmt(calib.measured)} cm</b>`}</div>
      ${calib.pts.length === 2 ? `<label class="f">Verkligt avstånd (cm)<input type="number" id="calLen" value="${Math.round(calib.measured)}"></label><div class="row"><button class="btn primary" data-act="calib-apply">Skala om bilden</button></div>` : ''}
      <div class="row"><button class="btn small" data-act="tool-select">Klar</button></div></section>`;
    return;
  }
  if (!sel){ insp.innerHTML = helpHTML(); return; }
  const hi = firstHook('inspector', sel); if (hi){ insp.innerHTML = hi; return; }
  if (sel.kind === 'furn'){
    const f = furnById(sel.id); if (!f){ sel = null; return renderInspector(); }
    const joints = f.def.joints || [];
    insp.innerHTML = `<section class="sec">
      <div class="insp-title"><span class="kind">Möbel</span></div>
      <label class="f">Namn<input type="text" data-k="name" value="${esc(f.name)}"></label>
      <div class="grid3">${nf('Bredd','w',f.w,'min="1"')}${nf('Djup','d',f.d,'min="1"')}${nf('Höjd','h',f.h,'min="0.5"')}</div>
      <div class="row"><input type="color" data-k="color" value="${esc(f.color)}" aria-label="Färg"><input type="text" data-k="colorText" value="${esc(f.color)}" style="flex:1" aria-label="Färg som hex eller namn"></div>
    </section>
    <section class="sec"><h3>Placering</h3>
      <div class="grid3">${nf('X','x',f.x)}${nf('Y','y',f.y)}${nf('Vridning °','rot',f.rot)}</div>
      <div class="row"><button class="btn small" data-act="rot--90">↺ 90°</button><button class="btn small" data-act="rot--15">↺ 15°</button><button class="btn small" data-act="rot-15">↻ 15°</button><button class="btn small" data-act="rot-90">↻ 90°</button></div>
      <div class="grid2">${nf('Höjd över golv','elev',f.elev||0,'min="0"')}<div></div></div>
    </section>
    ${isStair(f) ? `<section class="sec"><h3>Trappa</h3>
      <div class="hint">Nedersta steget är där pilen börjar i planen. Höjden ska vara samma som avståndet till våningen ovanför, så kan du gå upp för trappan. Våningen ovanför får automatiskt ett hål i golvet.</div>
      <div class="row"><button class="btn small" data-act="stair-fit" ${floorsSorted().some(fl => fl.elev > curFl().elev) ? '' : 'disabled'}>Anpassa höjden till våningen ovanför</button></div></section>` : ''}
    ${isLampF(f) ? `<section class="sec"><h3>Belysning <span class="pill ${f.on !== false ? 'on' : ''}">${f.on !== false ? 'tänd' : 'släckt'}</span></h3>
      <div class="row"><button class="btn small" data-act="light-toggle">${f.on !== false ? 'Släck' : 'Tänd'}</button></div>
      <label class="f">Ljusstyrka<input type="range" min="0.1" max="2.5" step="0.05" data-k="lightLevel" value="${f.lightLevel ?? 1}"></label>
      <label class="f">Ljusfärg<select data-k="lightColor">${[['', 'Som lampan'], ['#ffc488', 'Extra varm (2200 K)'], ['#ffd29a', 'Varm (2700 K)'], ['#ffe4bd', 'Neutral (3500 K)'], ['#fff4e6', 'Kall (5000 K)']].map(([v, n]) => `<option value="${v}" ${(f.lightColor || '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="hint">Dubbelklicka på lampan, eller sikta och tryck <kbd>E</kbd> när du går runt. Ljuset syns bäst på kvällen: slå på solsimuleringen och välj en sen tid.</div></section>` : ''}
    ${joints.length ? `<section class="sec"><h3>Rörliga delar</h3>
      ${joints.map(j => `<div class="joint"><span>${esc(j.label)}</span><button class="btn small" data-act="jt-${esc(j.id)}">${(f.j[j.id]||0) > 0.5 ? 'Stäng' : 'Öppna'}</button>
      <input type="range" min="0" max="1" step="0.01" data-k="joint:${esc(j.id)}" value="${f.j[j.id]||0}" style="grid-column:1/-1" aria-label="${esc(j.label)}"></div>`).join('')}
      <button class="btn small" data-act="jt-all">Fäll alla</button>
      <div class="hint">I 3D-läget: dubbelklicka på möbeln. När du går runt: sikta och tryck <kbd>E</kbd>.</div></section>` : ''}
    ${f.def.src ? `<section class="sec"><h3>Produktsida</h3><a class="srclink" href="${esc(f.def.src)}" target="_blank" rel="noopener">${esc(f.def.src.replace(/^https?:\/\/(www\.)?/, '').slice(0, 90))}</a></section>` : ''}
    <section class="sec"><h3>Ändra med Claude</h3>
      <textarea id="aiEdit" placeholder="t.ex. gör armstöden bredare, lägg till en schäslong till höger, gör dörrarna till skjutdörrar"></textarea>
      <div class="row"><button class="btn" data-act="ai-edit" ${AI.sample ? '' : 'disabled'}>Ändra</button></div>
      <div class="status" id="aiEditStatus">${AI.sample ? '' : 'Kräver att sidan öppnas i Claude.'}</div>
    </section>
    <section class="sec"><div class="row">
      <button class="btn small" data-act="dup">Duplicera</button><button class="btn small" data-act="savelib">Spara i biblioteket</button><button class="btn small danger" data-act="del">Ta bort</button>
    </div></section>`;
  } else if (sel.kind === 'wall'){
    const w = wallById(sel.id); if (!w){ sel = null; return renderInspector(); }
    const g = wg(w);
    insp.innerHTML = `<section class="sec">
      <div class="insp-title"><span class="kind">Vägg</span></div>
      <div class="grid2">${nf('Längd (mittlinje)','len',g.len,'min="1"')}<label class="f">Vid ändring<select data-k="lenMode"><option value="stretch" ${lenMode==='stretch'?'selected':''}>Sträck rummet</option><option value="wall" ${lenMode==='wall'?'selected':''}>Flytta bara B</option></select></label></div>
      <div class="hint">Punkt A ligger kvar. “Sträck rummet” flyttar allt som ligger bortom B, så att rummet blir större eller mindre utan sneda väggar.</div>
      <div class="grid2">${nf('Tjocklek','t',w.t,'min="1"')}${nf('Höjd','h',w.h,'min="10"')}</div>
      <div class="hint">Riktning ${fmt(((deg(Math.atan2(g.uy,g.ux))%360)+360)%360)}° · A (${fmt(w.a.x)}, ${fmt(w.a.y)}) → B (${fmt(w.b.x)}, ${fmt(w.b.y)})</div>
      <div class="row"><button class="btn small" data-act="w-door">+ Dörr</button><button class="btn small" data-act="w-window">+ Fönster</button><button class="btn small" data-act="w-opening">+ Öppning</button></div>
      <div class="grid2">
        <div class="f">Höger sida (A→B)<div class="row"><input type="color" data-k="colA" value="${esc(w.colA || S.settings.wall)}" aria-label="Färg höger sida"><button class="btn small" data-act="w-clrA" ${w.colA ? '' : 'disabled'}>Standard</button></div></div>
        <div class="f">Vänster sida<div class="row"><input type="color" data-k="colB" value="${esc(w.colB || S.settings.wall)}" aria-label="Färg vänster sida"><button class="btn small" data-act="w-clrB" ${w.colB ? '' : 'disabled'}>Standard</button></div></div>
      </div>
      <div class="row"><button class="btn small" data-act="w-flip">Byt A och B</button><button class="btn small" data-act="w-split">Dela på mitten</button><button class="btn small danger" data-act="del">Ta bort</button></div>
    </section>`;
  } else if (sel.kind === 'open'){
    const o = openById(sel.id); if (!o){ sel = null; return renderInspector(); }
    insp.innerHTML = `<section class="sec">
      <div class="insp-title"><span class="kind">${o.type === 'door' ? 'Dörr' : o.type === 'window' ? 'Fönster' : 'Dörröppning'}</span></div>
      <label class="f">Typ<select data-k="type"><option value="door" ${o.type==='door'?'selected':''}>Dörr</option><option value="opening" ${o.type==='opening'?'selected':''}>Dörröppning utan dörr</option><option value="window" ${o.type==='window'?'selected':''}>Fönster</option></select></label>
      <div class="grid3">${nf('Bredd','w',o.w,'min="10"')}${nf('Höjd','h',o.h,'min="10"')}${nf('Bröstning','sill',o.sill,'min="0"')}</div>
      ${nf('Avstånd från väggens A-ände till kant','edge',o.off - o.w/2,'min="0"')}
      ${o.type === 'door' ? `<div class="joint"><span>Dörren är ${(o.open ?? 1) > 0.5 ? 'öppen' : 'stängd'}</span><button class="btn small" data-act="o-toggle">${(o.open ?? 1) > 0.5 ? 'Stäng' : 'Öppna'}</button>
      <input type="range" min="0" max="1" step="0.01" data-k="open" value="${o.open ?? 1}" style="grid-column:1/-1" aria-label="Hur mycket dörren är öppen"></div>
      <div class="hint">Dubbelklicka på dörren i planen eller 3D-vyn, eller sikta och tryck <kbd>E</kbd> när du går runt.</div>` : ''}
      ${o.type === 'door' ? `<div class="row"><button class="btn small" data-act="o-hinge">Byt gångjärnssida</button><button class="btn small" data-act="o-side">Byt öppningsriktning</button></div>` : ''}
      <div class="row"><button class="btn small danger" data-act="del">Ta bort</button></div>
    </section>`;
  }
}
function helpHTML(){
  return `<section class="sec"><div class="insp-title"><span class="kind">Inget markerat</span></div>
    <div class="hint">${S.name === 'Exempellägenhet' ? 'Det här är en exempellägenhet. Ladda upp din egen planritning till vänster, eller rita med verktygen Vägg och Rum. Under <b>Projekt</b> kan du skapa ett nytt, tomt projekt.' : 'Markera en vägg, öppning eller möbel för att ändra den.'}</div></section>
  <section class="sec"><h3>Kortkommandon</h3><dl class="keys">
    <dt><kbd>R</kbd> / <kbd>⇧R</kbd></dt><dd>Vrid möbel 90° åt höger / vänster</dd>
    <dt><kbd>Del</kbd></dt><dd>Ta bort markerat</dd>
    <dt><kbd>D</kbd></dt><dd>Duplicera möbel</dd>
    <dt><kbd>L</kbd></dt><dd>Tänd/släck lamporna i rummet där du står</dd>
    <dt>Piltangenter</dt><dd>Flytta 1 cm (⇧ 10 cm)</dd>
    <dt><kbd>Ctrl</kbd>+<kbd>Z</kbd></dt><dd>Ångra</dd>
    <dt><kbd>V</kbd> <kbd>W</kbd> <kbd>N</kbd></dt><dd>Markera, Vägg, Rum</dd>
    <dt><kbd>Alt</kbd></dt><dd>Håll in för att slippa snäppning</dd>
    <dt><kbd>Space</kbd>+dra</dt><dd>Panorera</dd>
  </dl></section>
  <section class="sec"><h3>Gå runt</h3><dl class="keys">
    <dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>Gå</dd><dt>Mus</dt><dd>Titta (klicka först)</dd>
    <dt><kbd>Shift</kbd></dt><dd>Gå fortare</dd><dt><kbd>E</kbd></dt><dd>Tänd/släck, fäll ned/upp, öppna/stäng</dd><dt><kbd>C</kbd></dt><dd>Sätt dig / res dig (sikta på stol, soffa eller säng)</dd><dt><kbd>L</kbd></dt><dd>Tänd/släck lamporna i rummet</dd><dt><kbd>Esc</kbd></dt><dd>Släpp musen</dd>
  </dl><div class="hint">Den orange pricken i planen är var du står. Dra den för att flytta dig.</div></section>`;
}
let lenMode = 'stretch';
insp.addEventListener('change', e => onField(e.target, 'change'));
insp.addEventListener('input', e => { if (e.target.type === 'range' || e.target.type === 'color') onField(e.target, 'input'); });
insp.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) onAct(b.dataset.act); });

function onField(el, ev){
  const k = el.dataset.k; if (!k) return;
  const v = el.value;
  if (firstHook('field', k, v, ev, el)) return;
  if (k === 'lenMode'){ lenMode = v; return; }
  if (sel?.kind === 'furn'){
    const f = furnById(sel.id); if (!f) return;
    if (k === 'lightLevel'){ f.lightLevel = num(v, 1); applyLight(f, furnObjs.get(f.id)); reqPlan(); if (ev === 'change') scheduleSave(); return; }
    if (k === 'lightColor'){ if (v) f.lightColor = v; else delete f.lightColor; applyLight(f, furnObjs.get(f.id)); scheduleSave(); return; }
    if (k.startsWith('joint:')){ const id = k.slice(6); f.j[id] = num(v); anims.delete(f.id); updateFurnJoints(f); reqPlan(); if (ev === 'change'){ scheduleSave(); renderInspector(); } return; }
    if (k === 'color'){ if (ev === 'input'){ f.color = v; const t = insp.querySelector('[data-k="colorText"]'); if (t) t.value = v; rebuildFurniture(f); reqPlan(); } else { changed(); } return; }
    pushUndo();
    if (k === 'colorText'){ const c = isHex(v) ? normHex(v) : parseColor(v); if (!c){ toast('Okänd färg. Använd t.ex. #696964 eller “ljusgrå”.'); undoStack.pop(); return; } f.color = c; rebuildFurniture(f); }
    else if (k === 'name') f.name = v.slice(0, 60) || 'Möbel';
    else if (['w','d','h'].includes(k)){ f[k] = clamp(num(v, f[k]), 0.5, 3000); rebuildFurniture(f); }
    else if (['x','y'].includes(k)){ f[k] = num(v, f[k]); updateFurnPose(f); }
    else if (k === 'rot'){ f.rot = ((num(v, f.rot) % 360) + 360) % 360; updateFurnPose(f); }
    else if (k === 'elev'){ f.elev = Math.max(0, num(v, 0)); updateFurnPose(f); }
    changed(); renderInspector(); return;
  }
  if (sel?.kind === 'wall'){
    const w = wallById(sel.id); if (!w) return;
    if (k === 'colA' || k === 'colB'){ if (ev === 'input'){ if (!w._undoPaint){ pushUndo(); w._undoPaint = 1; } w[k] = v; buildWalls(); } else { delete w._undoPaint; changed(); renderInspector(); } return; }
    pushUndo();
    if (k === 'len') setWallLength(w, num(v, wg(w).len), lenMode);
    else if (k === 't') w.t = clamp(num(v, w.t), 1, 200);
    else if (k === 'h') w.h = clamp(num(v, w.h), 10, 1000);
    buildWalls(); changed(); renderInspector(); return;
  }
  if (sel?.kind === 'open'){
    const o = openById(sel.id); if (!o) return; const w = wallById(o.wall);
    if (k === 'open'){ o.open = num(v, 1); doorAnims.delete(o.id); setDoorAngle(o); reqPlan(); if (ev === 'change'){ scheduleSave(); renderInspector(); } return; }
    pushUndo();
    if (k === 'type'){ o.type = v; if (v === 'window' && o.sill === 0){ o.sill = 80; o.h = 140; } if (v === 'door'){ o.sill = 0; o.h = 205; o.open = o.open ?? 1; } if (v === 'opening'){ o.sill = 0; o.h = Math.max(o.h, 200); } }
    else if (k === 'edge') o.off = num(v, 0) + o.w/2;
    else if (k === 'w'){ const edge = o.off - o.w/2; o.w = clamp(num(v, o.w), 10, 1000); o.off = edge + o.w/2; }
    else if (k === 'h') o.h = clamp(num(v, o.h), 10, 1000);
    else if (k === 'sill') o.sill = Math.max(0, num(v, 0));
    if (w) clampOpenings(w);
    buildWalls(); changed(); renderInspector();
  }
}
function onAct(a){
  if (firstHook('act', a)) return;
  if (a === 'tool-select'){ setTool('select'); renderInspector(); return; }
  if (a === 'calib-apply'){
    const real = num($('#calLen')?.value, 0); if (!(real > 0) || !calib.measured) return;
    const k = real / calib.measured, ul = S.underlay, p0 = calib.pts[0];
    ul.cmPerPx *= k; ul.x = p0.x + (ul.x - p0.x)*k; ul.y = p0.y + (ul.y - p0.y)*k;
    calib.pts = []; calib.measured = 0; changed(); syncSettingsUI(); toast('Bilden är omskalad.'); renderInspector(); showTip(); return;
  }
  if (a === 'del') return deleteSel();
  if (sel?.kind === 'furn'){
    const f = furnById(sel.id); if (!f) return;
    if (a.startsWith('rot')){ pushUndo(); f.rot = (((f.rot + num(a.slice(4))) % 360) + 360) % 360; updateFurnPose(f); changed(); renderInspector(); }
    else if (a === 'dup') duplicate(f);
    else if (a === 'savelib'){ const d = clone(f.def); Object.assign(d, { name:f.name, color:f.color }); const sc = scaleDefTo(d, f.w, f.d, f.h); S.library.unshift(sc); changed(); renderLibrary(); toast(`“${f.name}” sparad i biblioteket.`); }
    else if (a === 'jt-all') toggleJoints(f);
    else if (a === 'light-toggle') toggleLight(f);
    else if (a === 'stair-fit'){ const up = floorsSorted().find(fl => fl.elev > curFl().elev); if (up){ pushUndo(); f.h = up.elev - curFl().elev - (f.elev || 0); rebuildFurniture(f); scheduleFloor(); changed(); renderInspector(); } }
    else if (a.startsWith('jt-')) { const id = a.slice(3); animateJoint(f, id, (f.j[id] || 0) > 0.5 ? 0 : 1); }
    else if (a === 'ai-edit') aiEdit(f);
    return;
  }
  if (sel?.kind === 'wall'){
    const w = wallById(sel.id); if (!w) return; const g = wg(w);
    if (a === 'w-flip'){ pushUndo(); [w.a, w.b] = [w.b, w.a]; S.openings.filter(o => o.wall === w.id).forEach(o => { o.off = g.len - o.off; o.hinge = o.hinge ? 0 : 1; o.side = o.side ? 0 : 1; }); }
    else if (a === 'w-split'){ pushUndo(); const m = { x:r1((w.a.x+w.b.x)/2), y:r1((w.a.y+w.b.y)/2) }; const nw = { id:uid(), a:{ ...m }, b:{ ...w.b }, t:w.t, h:w.h }; w.b = { ...m }; S.walls.push(nw);
      S.openings.filter(o => o.wall === w.id && o.off > g.len/2).forEach(o => { o.wall = nw.id; o.off -= g.len/2; }); clampOpenings(w); clampOpenings(nw); }
    else if (a === 'w-clrA' || a === 'w-clrB'){ pushUndo(); delete w[a === 'w-clrA' ? 'colA' : 'colB']; }
    else if (a === 'w-door' || a === 'w-window' || a === 'w-opening'){ pushUndo(); const o = a === 'w-opening' ? { id:uid(), wall:w.id, type:'opening', off:g.len/2, w:Math.min(90, g.len), h:210, sill:0, hinge:0, side:0 } : a === 'w-door' ? { id:uid(), wall:w.id, type:'door', off:g.len/2, w:Math.min(90, g.len), h:205, sill:0, hinge:0, side:0 } : { id:uid(), wall:w.id, type:'window', off:g.len/2, w:Math.min(120, g.len), h:140, sill:80, hinge:0, side:0 }; S.openings.push(o); clampOpenings(w); buildWalls(); changed(); select({ kind:'open', id:o.id }); return; }
    buildWalls(); changed(); renderInspector(); return;
  }
  if (sel?.kind === 'open'){
    const o = openById(sel.id); if (!o) return;
    if (a === 'o-toggle'){ toggleDoor(o); return; }
    pushUndo(); if (a === 'o-hinge') o.hinge = o.hinge ? 0 : 1; if (a === 'o-side') o.side = o.side ? 0 : 1;
    buildWalls(); changed();
  }
}
function scaleDefTo(def, w, d, h){ const f = { def, w, d, h }; const sd = scaledDef(f); return { name:def.name, w, d, h, color:def.color, parts:sd.parts, joints:sd.joints, ...(sd.lights.length ? { lights:sd.lights } : {}), ...(def.elev ? { elev:def.elev } : {}), ...(def.src ? { src:def.src } : {}), ...(def.stair ? { stair:def.stair } : {}) }; }
function setWallLength(w, L, mode){
  L = Math.max(1, L); const g = wg(w), delta = L - g.len; if (Math.abs(delta) < 0.01) return;
  const dx = g.ux*delta, dy = g.uy*delta, pb = w.b.x*g.ux + w.b.y*g.uy;
  const before = S.openings.map(o => ({ o, p:openingWorld(o) }));
  const moved = new Set();
  if (mode === 'stretch'){
    S.walls.forEach(o => ['a','b'].forEach(e => { if (o === w && e === 'a') return; const p = o[e]; if (p.x*g.ux + p.y*g.uy >= pb - 0.5 && !moved.has(p)){ p.x = r1(p.x + dx); p.y = r1(p.y + dy); moved.add(p); } }));
  } else {
    [w.b, ...endsAt(w.b, w)].forEach(p => { if (!moved.has(p)){ p.x = r1(p.x + dx); p.y = r1(p.y + dy); moved.add(p); } });
  }
  before.forEach(({ o, p }) => {
    if (!p) return; const ow = wallById(o.wall), G = wg(ow);
    let q = p; if (mode === 'stretch' && p.x*g.ux + p.y*g.uy >= pb - 0.5) q = { x:p.x + dx, y:p.y + dy };
    else if (mode !== 'stretch' && ow === w) q = p;
    o.off = r1((q.x - ow.a.x)*G.ux + (q.y - ow.a.y)*G.uy);
  });
  S.walls.forEach(clampOpenings);
}
function deleteSel(){
  if (!sel) return; pushUndo();
  if (firstHook('del', sel)){ sel = null; changed(); renderInspector(); return; }
  if (sel.kind === 'furn'){ removeFurnObj(sel.id); S.furniture = S.furniture.filter(f => f.id !== sel.id); }
  else if (sel.kind === 'wall'){ S.walls = S.walls.filter(w => w.id !== sel.id); S.openings = S.openings.filter(o => o.wall !== sel.id); buildWalls(); }
  else if (sel.kind === 'open'){ S.openings = S.openings.filter(o => o.id !== sel.id); buildWalls(); }
  sel = null; changed(); renderInspector();
}
function duplicate(f){ pushUndo(); const n = clone({ ...f, _hulls:undefined, _bb:undefined }); n.id = uid(); n.x += 30; n.y += 30; S.furniture.push(n); rebuildFurniture(n); changed(); select({ kind:'furn', id:n.id }); }

/* joints animation */
function animateJoint(f, id, target){ const a = anims.get(f.id) || {}; a[id] = target; anims.set(f.id, a); }
function toggleJoints(f){ const js = f.def.joints || []; if (!js.length) return false; const avg = js.reduce((s, j) => s + (f.j[j.id] || 0), 0) / js.length; js.forEach(j => animateJoint(f, j.id, avg > 0.5 ? 0 : 1)); return true; }
const doorAnims = new Map();
function toggleDoor(o){ doorAnims.set(o.id, (o.open ?? 1) > 0.5 ? 0 : 1); }
function stepDoors(dt){
  for (const [id, t] of doorAnims){
    const o = openById(id); if (!o){ doorAnims.delete(id); continue; }
    const cur = o.open ?? 1, st = dt*1.4, nv = Math.abs(t - cur) <= st ? t : cur + Math.sign(t - cur)*st;
    o.open = nv; setDoorAngle(o); reqPlan();
    if (nv === t){ doorAnims.delete(id); scheduleSave(); if (sel?.kind === 'open' && sel.id === id) renderInspector(); }
  }
}
function stepAnims(dt){
  stepDoors(dt);
  if (!anims.size) return;
  for (const [fid, tg] of anims){
    const f = furnById(fid); if (!f){ anims.delete(fid); continue; }
    let done = true;
    for (const id in tg){ const cur = f.j[id] || 0, t = tg[id], st = dt*0.85; const nv = Math.abs(t - cur) <= st ? t : cur + Math.sign(t - cur)*st; f.j[id] = nv; if (nv !== t) done = false; }
    updateFurnJoints(f); reqPlan();
    if (done){ anims.delete(fid); scheduleSave(); if (sel?.kind === 'furn' && sel.id === fid) renderInspector(); }
  }
}

/* ============================== sun ============================== */
const PLACES = [['Stockholm',59.33,18.07],['Göteborg',57.71,11.97],['Malmö',55.60,13.00],['Uppsala',59.86,17.64],['Linköping',58.41,15.62],['Örebro',59.27,15.21],['Västerås',59.61,16.55],['Jönköping',57.78,14.16],['Karlstad',59.38,13.50],['Gävle',60.67,17.14],['Sundsvall',62.39,17.31],['Östersund',63.18,14.64],['Umeå',63.83,20.26],['Luleå',65.58,22.15],['Kiruna',67.86,20.23],['Visby',57.64,18.29]];
function todayStr(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
function defaultSun(){ return { on:false, place:'Stockholm', lat:59.33, lon:18.07, date:todayStr(), time:14 }; }
let sunPlaying = false, sunNow = null;
// Swedish time: CET, CEST between the last Sunday of March and the last Sunday of October (01:00 UTC)
function lastSunday(y, m){ const d = new Date(Date.UTC(y, m+1, 0)); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d; }
function swedishToUTC(dateStr, hours){
  const [y, mo, da] = dateStr.split('-').map(Number);
  const base = Date.UTC(y, mo-1, da) + hours*3600000;
  const dstStart = lastSunday(y, 2).getTime() + 3600000, dstEnd = lastSunday(y, 9).getTime() + 3600000;
  const guess = base - 3600000; // assume CET
  return (guess >= dstStart && guess < dstEnd) ? base - 7200000 : guess;
}
function sunPosition(ms, lat, lon){
  const d = ms/86400000 - 10957.5, g = rad(357.529 + 0.98560028*d);
  const L = 280.459 + 0.98564736*d, lam = rad(L + 1.915*Math.sin(g) + 0.020*Math.sin(2*g)), eps = rad(23.439 - 0.00000036*d);
  const ra = Math.atan2(Math.cos(eps)*Math.sin(lam), Math.cos(lam)), dec = Math.asin(Math.sin(eps)*Math.sin(lam));
  const gmst = 18.697374558 + 24.06570982441908*d, H = rad(((gmst*15 + lon) % 360)) - ra, phi = rad(lat);
  const el = Math.asin(Math.sin(phi)*Math.sin(dec) + Math.cos(phi)*Math.cos(dec)*Math.cos(H));
  const az = Math.atan2(-Math.cos(dec)*Math.sin(H), Math.sin(dec)*Math.cos(phi) - Math.cos(dec)*Math.cos(H)*Math.sin(phi));
  return { el:deg(el), az:((deg(az) % 360) + 360) % 360 };
}
const compass8 = a => ['norr','nordost','öster','sydost','söder','sydväst','väster','nordväst'][Math.round(((a % 360) + 360) % 360 / 45) % 8];
const hm = h => { const t = Math.round(clamp(h, 0, 24)*60); return String(Math.floor(t/60) % 24).padStart(2,'0') + ':' + String(t % 60).padStart(2,'0'); };
// direction toward the sun in plan coordinates (y down), given azimuth (clockwise from north)
function sunPlanDir(az){ const a = rad(S.north + az); return { x:Math.sin(a), y:-Math.cos(a) }; }
const ceilGhost = new THREE.MeshBasicMaterial({ colorWrite:false, depthWrite:false });
function applyCeiling(){
  if (!ok3d) return;
  const real = view === 'walk' && S.settings.ceiling, sun = S.sun.on;
  ceilMesh.visible = real || sun; ceilMesh.material = real ? mat('#fbfaf7') : ceilGhost; ceilMesh.castShadow = sun;
}
function updateSun(){
  const sn = S.sun;
  sunNow = sn.on ? sunPosition(swedishToUTC(sn.date, sn.time), sn.lat, sn.lon) : null;
  $('#sunbar').hidden = !sn.on; stage.classList.toggle('sun-on', sn.on);
  $('#sunPill').textContent = sn.on ? 'på' : 'av'; $('#sunPill').classList.toggle('on', sn.on);
  if (sn.on){
    $('#sunTime').value = sn.time; $('#sunDate').value = sn.date;
    $('#sunInfo').textContent = `kl ${hm(sn.time)} · ` + (sunNow.el > 0 ? `solen ${Math.round(sunNow.el)}° i ${compass8(sunNow.az)}` : 'solen är nere');
  }
  if (ok3d){
    const { cx, cy, W, H } = scene3d;
    if (sn.on){
      const el = sunNow.el, day = clamp((el + 6)/12, 0, 1), up = clamp(el/25, 0, 1), dir = sunPlanDir(sunNow.az);
      const ce = Math.cos(rad(Math.max(el, 0.5))), se = Math.sin(rad(Math.max(el, 0.5)));
      const r = Math.hypot(W, H)/2 + 60;
      dirL.position.set(cx + dir.x*ce*3000, se*3000, cy + dir.y*ce*3000); dirL.target.position.set(cx, 0, cy);
      Object.assign(dirL.shadow.camera, { left:-r, right:r, top:r, bottom:-r, near:100, far:6500 }); dirL.shadow.camera.updateProjectionMatrix();
      dirL.intensity = el > 0 ? 0.6 + 1.5*clamp(el/15, 0, 1) : 0;
      dirL.color.setRGB(1, 0.72 + 0.26*up, 0.48 + 0.44*up);
      hemi.intensity = 0.16 + 0.5*day; ambientL.intensity = 0.06 + 0.06*day; dimViews(clamp((el + 8)/14, 0.1, 1));
      const night = new THREE.Color('#141b2b'), dusk = new THREE.Color('#e3a77c'), sky = new THREE.Color('#9cc3e4');
      scene.background = el < -6 ? night : el < 0 ? night.clone().lerp(dusk, (el + 6)/6) : el < 10 ? dusk.clone().lerp(sky, el/10) : sky;
    } else {
      dirL.position.set(cx - W*0.25, 900, cy - H*0.35); dirL.target.position.set(cx, 0, cy);
      const r = Math.max(W, H)*0.75;
      Object.assign(dirL.shadow.camera, { left:-r, right:r, top:r, bottom:-r, near:10, far:3000 }); dirL.shadow.camera.updateProjectionMatrix();
      dirL.intensity = 0.55; dirL.color.setRGB(1,1,1); hemi.intensity = 0.75; ambientL.intensity = 0.18; setSky(); dimViews(1);
    }
    applyCeiling();
  }
  reqPlan();
}
function sunRiseSet(){
  const sn = S.sun; let rise = null, set = null, prev = null, maxEl = -90;
  for (let h = 0; h <= 24.001; h += 1/12){
    const el = sunPosition(swedishToUTC(sn.date, h), sn.lat, sn.lon).el; maxEl = Math.max(maxEl, el);
    if (prev !== null){ if (prev < -0.833 && el >= -0.833 && rise === null) rise = h; if (prev >= -0.833 && el < -0.833) set = h; }
    prev = el;
  }
  const t = $('#sunRise'); sunRiseSet.last = { rise, set };
  if (rise === null && set === null) t.textContent = maxEl > 0 ? 'Midnattssol: solen går inte ned.' : 'Polarnatt: solen går inte upp.';
  else t.textContent = `Soluppgång ${rise !== null ? hm(rise) : 'före 00:00'} · nedgång ${set !== null ? hm(set) : 'efter 24:00'} · högst ${Math.round(maxEl)}°`;
}
// approximate sunlit floor: each outer window projected along the sun ray onto the floor
function drawSunPatches(ctx, col){
  if (!sunNow || sunNow.el <= 1) return;
  const dir = sunPlanDir(sunNow.az), k = 1/Math.tan(rad(sunNow.el));
  const r = getRaster(); if (!r) return;
  r.outside = r.outside || {};
  ctx.save(); ctx.fillStyle = 'rgba(255,196,64,0.38)'; ctx.strokeStyle = 'rgba(214,140,20,0.7)'; ctx.lineWidth = 1;
  S.openings.forEach(o => {
    if (o.type !== 'window') return;
    const w = wallById(o.wall); if (!w) return;
    const g = wg(w), s0 = clamp(o.off - o.w/2, 0, g.len), s1 = clamp(o.off + o.w/2, 0, g.len), top = Math.min(w.h, o.sill + o.h);
    const into = -(dir.x*g.nx + dir.y*g.ny) >= 0 ? 1 : -1; // the side light travels into
    if (Math.abs(dir.x*g.nx + dir.y*g.ny) < 0.02) return;
    const key = w.id + ':' + (-into);
    if (r.outside[key] === undefined){ const off = w.t/2 + r.cell*3, sm = (s0+s1)/2; const reg = regionAt({ x:w.a.x + g.ux*sm - g.nx*into*off, y:w.a.y + g.uy*sm - g.ny*into*off }); r.outside[key] = !!(reg && reg.edge); }
    if (!r.outside[key]) return; // sun must come from outside the apartment
    const P = (sv, y) => { const bx = w.a.x + g.ux*sv + g.nx*into*w.t/2, by = w.a.y + g.uy*sv + g.ny*into*w.t/2; return [sx(bx - dir.x*y*k), sy(by - dir.y*y*k)]; };
    const pts = [P(s0, o.sill), P(s1, o.sill), P(s1, top), P(s0, top)];
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
  });
  ctx.restore();
}
function compassPos(){ return { x:planCv.clientWidth - 44, y:44, r:28 }; }
function drawCompass(ctx, col, W){
  const c = compassPos();
  ctx.save(); ctx.translate(c.x, c.y);
  ctx.beginPath(); ctx.arc(0, 0, c.r, 0, 7); ctx.fillStyle = col.paper; ctx.globalAlpha = .92; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = col.muted; ctx.lineWidth = 1; ctx.stroke();
  if (S.sun.on && sunNow){
    const d = sunPlanDir(sunNow.az), up = sunNow.el > 0;
    ctx.strokeStyle = up ? '#e0a020' : col.muted; ctx.setLineDash(up ? [] : [2,2]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(d.x*(c.r-4), d.y*(c.r-4)); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(d.x*(c.r-4), d.y*(c.r-4), 5, 0, 7); ctx.fillStyle = up ? '#f2b630' : col.muted; ctx.fill();
  }
  ctx.rotate(rad(S.north));
  (S.views || []).forEach(v => { ctx.save(); ctx.rotate(rad(v.bearing)); ctx.fillStyle = col.ink; ctx.globalAlpha = .55; ctx.fillRect(-4, -c.r - 4, 8, 4); ctx.restore(); });
  ctx.beginPath(); ctx.moveTo(0, -c.r + 5); ctx.lineTo(6, 2); ctx.lineTo(0, -2); ctx.lineTo(-6, 2); ctx.closePath(); ctx.fillStyle = col.accent; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, c.r - 7); ctx.lineTo(4, 2); ctx.lineTo(-4, 2); ctx.closePath(); ctx.fillStyle = col.muted; ctx.fill();
  ctx.font = `600 11px ${css('--f-mono')}`; ctx.fillStyle = col.accent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save(); ctx.translate(0, -c.r - 9); ctx.rotate(-rad(S.north)); ctx.fillText('N', 0, 0); ctx.restore();
  ctx.restore();
}
function syncSunUI(){
  const sn = S.sun;
  $('#sunOn').checked = sn.on; $('#sunNorth').value = S.north; $('#sunLat').value = sn.lat; $('#sunLon').value = sn.lon;
  $('#sunPlace').innerHTML = PLACES.map(([n]) => `<option ${n === sn.place ? 'selected' : ''}>${n}</option>`).join('') + `<option value="" ${PLACES.some(p => p[0] === sn.place) ? '' : 'selected'}>Annan plats…</option>`;
  $('#sunLatLon').hidden = PLACES.some(p => p[0] === sn.place);
  sunRiseSet(); updateSun();
}
const sunChanged = (rs) => { if (rs) sunRiseSet(); updateSun(); scheduleSave(); };
$('#sunOn').addEventListener('change', e => { S.sun.on = e.target.checked; if (!S.sun.on){ sunPlaying = false; $('#sunPlay').textContent = '▶'; } if (S.sun.on && view === 'plan') toast('Solen är på. Byt till 3D-vy eller Gå runt för att se ljuset och skuggorna.'); sunChanged(true); });
$('#sunPlace').addEventListener('change', e => { const p = PLACES.find(q => q[0] === e.target.value); if (p){ S.sun.place = p[0]; S.sun.lat = p[1]; S.sun.lon = p[2]; } else S.sun.place = 'Annan'; syncSunUI(); scheduleSave(); });
$('#sunLat').addEventListener('change', e => { S.sun.lat = clamp(num(e.target.value, 59.33), -89, 89); sunChanged(true); });
$('#sunLon').addEventListener('change', e => { S.sun.lon = clamp(num(e.target.value, 18.07), -180, 180); sunChanged(true); });
$('#sunNorth').addEventListener('change', e => { pushUndo(); S.north = ((num(e.target.value, 0) % 360) + 360) % 360; e.target.value = S.north; sunChanged(false); buildViews(); });
$('#sunTime').addEventListener('input', e => { S.sun.time = num(e.target.value, 12); sunPlaying = false; $('#sunPlay').textContent = '▶'; updateSun(); scheduleSave(); });
$('#sunDate').addEventListener('change', e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)){ S.sun.date = e.target.value; sunChanged(true); } });
$('#sunPlay').addEventListener('click', () => { sunPlaying = !sunPlaying; if (sunPlaying && S.sun.time >= 23.9) S.sun.time = 0; $('#sunPlay').textContent = sunPlaying ? '❚❚' : '▶'; });
document.querySelectorAll('[data-sunday]').forEach(b => b.addEventListener('click', () => {
  const v = b.dataset.sunday, y = (S.sun.date || todayStr()).slice(0, 4);
  S.sun.date = v === 'today' ? todayStr() : y + '-' + v;
  if (!S.sun.on){ S.sun.on = true; $('#sunOn').checked = true; }
  sunChanged(true);
}));

function toggleLight(f){ f.on = f.on === false; applyLight(f, furnObjs.get(f.id)); reqPlan(); scheduleSave(); if (sel?.kind === 'furn' && sel.id === f.id) renderInspector(); }
function interact(f){ if (isLampF(f)) toggleLight(f); else if (!toggleJoints(f)) toast(`${f.name} har inga rörliga delar.`); }
// Lamps in the room where you stand (the orange marker / your position when walking)
function lampInRoom(f, reg){
  const a = rad(f.rot), pts = [[f.x, f.y], [f.x - Math.sin(a)*f.d*0.6, f.y + Math.cos(a)*f.d*0.6]];
  (f._lights || []).forEach(([lx, lz]) => pts.push([f.x + lx*Math.cos(a) - lz*Math.sin(a), f.y + lx*Math.sin(a) + lz*Math.cos(a)]));
  return pts.some(([x, y]) => inMask(reg, x, y));
}
function toggleRoomLights(){
  const reg = regionAt(S.viewer);
  if (!reg || reg.edge){ toast('Ställ dig i ett rum först. Den orange pricken i planen visar var du står.'); return; }
  const lamps = S.furniture.filter(f => isLampF(f) && lampInRoom(f, reg));
  if (!lamps.length){ toast('Det finns inga lampor i rummet där du står.'); return; }
  const anyOn = lamps.some(f => f.on !== false);
  lamps.forEach(f => { f.on = !anyOn; applyLight(f, furnObjs.get(f.id)); });
  reqPlan(); scheduleSave(); renderInspector();
  toast(`${anyOn ? 'Släckte' : 'Tände'} ${lamps.length} ${lamps.length === 1 ? 'lampa' : 'lampor'} i rummet.`);
}
function setAllLamps(on){ let n = 0; allFurniture().forEach(f => { if (isLampF(f)){ f.on = on; applyLight(f, furnObjs.get(f.id)); n++; } }); reqPlan(); scheduleSave(); renderInspector(); return n; }
$('#bLampsOn').addEventListener('click', () => { if (!setAllLamps(true)) toast('Det finns inga lampor ännu. Lägg till en från biblioteket eller skapa en med Claude.'); });
$('#bLampsOff').addEventListener('click', () => setAllLamps(false));
$('#bRoomLamps').addEventListener('click', toggleRoomLights);
$('#bEvening').addEventListener('click', () => {
  S.sun.on = true; $('#sunOn').checked = true; sunRiseSet();
  const set = sunRiseSet.last?.set; S.sun.time = set !== null && set !== undefined ? Math.min(23.5, Math.round((set + 1.25)*4)/4) : 21;
  const n = setAllLamps(true); sunChanged(false);
  toast(n ? `Kväll kl ${hm(S.sun.time)}, ${n} lampor tända.` : `Kväll kl ${hm(S.sun.time)}. Lägg till lampor från biblioteket.`);
  if (view === 'plan') setView('walk');
});

/* ============================== window views ============================== */
const DIRS = [['N', 0, 'norr'], ['NO', 45, 'nordost'], ['O', 90, 'öster'], ['SO', 135, 'sydost'], ['S', 180, 'söder'], ['SV', 225, 'sydväst'], ['V', 270, 'väster'], ['NV', 315, 'nordväst']];
const viewTex = new Map();
const VIEW_R = 3000;
function buildViews(){
  if (!ok3d || !viewsG) return;
  viewsG.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); while (viewsG.children.length) viewsG.remove(viewsG.children[0]);
  const ids = new Set((S.views || []).map(v => v.id));
  for (const [id, t] of viewTex) if (!ids.has(id)){ t.tex.dispose(); viewTex.delete(id); }
  const { cx, cy } = scene3d;
  (S.views || []).forEach(v => {
    if (!v.src) return;
    let t = viewTex.get(v.id);
    if (!t || t.src !== v.src){
      if (t) t.tex.dispose();
      const tex = new THREE.TextureLoader().load(v.src); tex.encoding = THREE.sRGBEncoding; tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1; tex.anisotropy = 4;
      t = { src:v.src, tex }; viewTex.set(v.id, t);
    }
    const span = rad(clamp(v.fov || 90, 10, 360)), aspect = (v.natW || 2)/(v.natH || 1), H = VIEW_R*span/aspect;
    const b = rad(S.north + v.bearing), th = Math.atan2(Math.sin(b), -Math.cos(b));
    const geo = new THREE.CylinderGeometry(VIEW_R, VIEW_R, H, Math.max(8, Math.round(span*20)), 1, true, th - span/2, span);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map:t.tex, side:THREE.BackSide, depthWrite:false }));
    m.position.set(cx, eyeStand() + (v.horizon || 0)/100*H, cy); m.renderOrder = -1;
    viewsG.add(m);
  });
  dimViews(viewDim);
}
let viewDim = 1;
function dimViews(k){ viewDim = k; viewsG?.children.forEach(m => m.material.color.setScalar(k)); }
function renderViews(){
  const el = $('#viewList'); if (!el) return;
  el.innerHTML = (S.views || []).map(v => `<div class="vrow" data-vid="${v.id}">
    ${v.src ? `<img src="${v.src}" alt="Utsikt mot ${esc((DIRS.find(d => d[1] === v.bearing) || [, , v.bearing + '°'])[2])}">` : '<img alt="Bilden saknas">'}
    <div class="grid2">
      <label class="f">Kameran pekade mot<select data-vk="dir">${DIRS.map(([n, b, full]) => `<option value="${b}" ${v.bearing === b ? 'selected' : ''}>${n} · ${full}</option>`).join('')}${DIRS.some(d => d[1] === v.bearing) ? '' : `<option value="${v.bearing}" selected>${v.bearing}°</option>`}</select></label>
      <label class="f">Exakt riktning °<input type="number" data-vk="bearing" value="${v.bearing}" step="1"></label>
      <label class="f">Bildvinkel °<input type="number" data-vk="fov" value="${v.fov}" min="10" max="360" step="5"></label>
      <label class="f">Horisont<input type="range" data-vk="horizon" min="-60" max="60" step="1" value="${v.horizon || 0}"></label>
    </div>
    <button class="x" data-vdel aria-label="Ta bort fotot">×</button></div>`).join('') || '';
}
$('#bView').addEventListener('click', () => $('#fView').click());
$('#fView').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
  pushUndo();
  for (const file of files){
    try {
      const im = await shrinkImage(file, 4096), used = new Set(S.views.map(v => v.bearing));
      const bearing = [0, 90, 180, 270, 45, 135, 225, 315].find(b => !used.has(b)) ?? 0;
      S.views.push({ id:uid(), src:im.dataUrl, natW:im.w, natH:im.h, bearing, fov:clamp(Math.round(im.w/im.h*50/5)*5, 40, 360), horizon:0 });
    } catch { toast('En bild kunde inte läsas.'); }
  }
  renderViews(); buildViews(); changed();
  toast('Fotot är inlagt. Ange vilket håll kameran pekade åt och gå runt för att se det genom fönstren.');
});
$('#viewList').addEventListener('input', e => onViewField(e, false));
$('#viewList').addEventListener('change', e => onViewField(e, true));
$('#viewList').addEventListener('click', e => { const b = e.target.closest('[data-vdel]'); if (!b) return; const id = b.closest('[data-vid]').dataset.vid; confirmBtn(b, 'Ta bort?', () => { pushUndo(); S.views = S.views.filter(v => v.id !== id); renderViews(); buildViews(); changed(); }); });
function onViewField(e, commit){
  const k = e.target.dataset.vk; if (!k) return;
  const v = S.views.find(q => q.id === e.target.closest('[data-vid]').dataset.vid); if (!v) return;
  if (k === 'horizon'){ v.horizon = num(e.target.value, 0); buildViews(); if (commit) scheduleSave(); return; }
  if (!commit) return;
  if (k === 'dir' || k === 'bearing') v.bearing = ((Math.round(num(e.target.value, 0)) % 360) + 360) % 360;
  if (k === 'fov') v.fov = clamp(num(e.target.value, 90), 10, 360);
  renderViews(); buildViews(); changed();
}

/* ============================== collapsible panel sections ============================== */
const COLL_KEY = VARIANT.collapseKey;
let collapsed = new Set(); try { collapsed = new Set(JSON.parse(localStorage.getItem(COLL_KEY) || '[]')); } catch {}
const secKey = h => ([...h.childNodes].find(n => n.nodeType === 3 && n.textContent.trim())?.textContent || h.textContent).trim().toLowerCase();
function applyCollapse(root = document){
  root.querySelectorAll('.sec > h3').forEach(h => {
    const k = secKey(h), c = collapsed.has(k);
    h.classList.add('tg'); h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-expanded', String(!c)); h.title = c ? 'Visa' : 'Minimera';
    h.parentElement.classList.toggle('collapsed', c);
  });
}
function toggleSec(h){ const k = secKey(h); if (collapsed.has(k)) collapsed.delete(k); else collapsed.add(k); try { localStorage.setItem(COLL_KEY, JSON.stringify([...collapsed])); } catch {} applyCollapse(h.closest('.panel') || document); }
document.addEventListener('click', e => { const h = e.target.closest('.sec > h3.tg'); if (h && !e.target.closest('button, a, input, select')) toggleSec(h); });
document.addEventListener('keydown', e => { const h = e.target.closest?.('.sec > h3.tg'); if (h && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); e.stopPropagation(); toggleSec(h); } }, true);

/* ============================== painting ============================== */
let brush = '#d9d2c5';
const WALL_SW = [['#f4f2ec','Vit'],['#ebe5d8','Benvit'],['#ddd5c6','Greige'],['#c9c6be','Ljusgrå'],['#a3a39b','Grå'],['#b8c2ad','Salvia'],['#8da1a6','Duvblå'],['#56697d','Mörkblå'],
  ['#d7b49a','Puder'],['#c27d5c','Terrakotta'],['#e0c78e','Ockra'],['#7b8a6a','Olivgrön'],['#3e4c46','Skogsgrön'],['#6b5e57','Mullvad'],['#2d2f30','Svart'],[null,'Återställ till standard']];
const FLOOR_SW = [['#e6ddcc','Vitlaserad ek'],['#d9bc8f','Ljus ek'],['#c8a273','Ek'],['#a6774a','Mörk ek'],['#6e4b33','Valnöt'],['#9b9893','Betong'],['#d3cec4','Ljust klinker'],['#3b3b3a','Skiffer']];
function renderSwatches(){
  $('#swatches').innerHTML = WALL_SW.concat(FLOOR_SW).map(([c, n]) => `<button title="${esc(n)}" aria-label="${esc(n)}" data-c="${c || ''}" aria-pressed="${(c || null) === brush}" style="${c ? 'background:' + c : ''}">${c ? '' : '×'}</button>`).join('');
  $('#brush').value = brush || S.settings.wall; $('#brushText').value = brush || 'standard';
}
$('#swatches').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; brush = b.dataset.c || null; renderSwatches(); if (!['paintwall','paintfloor'].includes(tool)) setTool(FLOOR_SW.some(f => f[0] === brush) ? 'paintfloor' : 'paintwall'); });
$('#brush').addEventListener('input', e => { brush = e.target.value; $('#brushText').value = brush; document.querySelectorAll('#swatches [data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === brush)); });
$('#brushText').addEventListener('change', e => { const v = e.target.value.trim(); const c = isHex(v) ? normHex(v) : parseColor(v); if (c){ brush = c; } else if (/^(standard|återställ)$/i.test(v)) brush = null; else toast('Okänd färg. Skriv t.ex. #b8c2ad eller “salvia”.'); renderSwatches(); });

function paintWallAt(p, tol){
  let best = null, bd = Infinity;
  S.walls.forEach(w => { const r = segDist(p, w.a, w.b); if (r.t >= -0.02 && r.t <= 1.02 && r.d < bd){ bd = r.d; best = { w, r }; } });
  tol = tol ?? (40/pv.z);
  if (!best || bd > best.w.t/2 + tol) return 0;
  const w = best.w, g = wg(w), side = ((p.x - w.a.x)*g.nx + (p.y - w.a.y)*g.ny) >= 0 ? 1 : -1;
  const set = (o, sd) => { const k = sd > 0 ? 'colA' : 'colB'; if (brush) o[k] = brush; else delete o[k]; };
  pushUndo();
  let n = 1;
  if ($('#paintRoom').checked){
    const r = getRaster(), off = w.t/2 + (r ? r.cell*2.5 : 5), sA = clamp(best.r.s, 2, g.len - 2);
    const reg = regionAt({ x:w.a.x + g.ux*sA + g.nx*side*off, y:w.a.y + g.uy*sA + g.ny*side*off });
    if (reg && !reg.edge){
      n = 0;
      // a wall that borders this room only partly (e.g. runs past a T-junction into the next room) is split at its junctions first
      S.walls.slice().forEach(o => { if ([1, -1].some(sd => { const c = faceCover(reg, o, sd); return c.inn && c.out; })) splitAtJunctions(o); });
      S.walls.forEach(o => [1, -1].forEach(sd => { const c = faceCover(reg, o, sd); if (c.inn && c.inn >= c.out){ set(o, sd); n++; } }));
    } else set(w, side);
  } else set(w, side);
  buildWalls(); changed(); if (sel?.kind === 'wall') renderInspector();
  return n;
}
function faceCover(reg, o, sd){
  const G = wg(o), r = reg.r, of = o.t/2 + r.cell*2.5, step = Math.max(6, G.len/24); let inn = 0, out = 0;
  for (let s2 = Math.min(4, G.len/2); s2 < G.len; s2 += step){
    const x = o.a.x + G.ux*s2 + G.nx*sd*of, y = o.a.y + G.uy*s2 + G.ny*sd*of, i = Math.floor((x - r.minx)/r.cell), j = Math.floor((y - r.miny)/r.cell);
    if (i < 0 || j < 0 || i >= r.nx || j >= r.ny || r.blk[j*r.nx+i]) continue;
    if (reg.mask[j*r.nx+i]) inn++; else out++;
  }
  return { inn, out };
}
function splitAtJunctions(w){
  const g = wg(w), ops = S.openings.filter(o => o.wall === w.id);
  let ss = [];
  S.walls.forEach(o => { if (o === w) return; [o.a, o.b].forEach(p => { const r = segDist(p, w.a, w.b); if (r.s > 5 && r.s < g.len - 5 && r.d <= w.t/2 + 1 && !ops.some(op => Math.abs(r.s - op.off) < op.w/2 + 1)) ss.push(r.s); }); });
  ss = ss.sort((a, b) => a - b).filter((v, i, arr) => !i || v - arr[i-1] > 2);
  let cur = w, done = 0;
  ss.forEach(sp => {
    const m = { x:r1(w.a.x + g.ux*sp), y:r1(w.a.y + g.uy*sp) }, rel = sp - done;
    const nw = { id:uid(), a:{ ...m }, b:{ ...cur.b }, t:cur.t, h:cur.h };
    if (cur.colA) nw.colA = cur.colA; if (cur.colB) nw.colB = cur.colB;
    cur.b = { ...m }; S.walls.push(nw);
    S.openings.filter(o => o.wall === cur.id && o.off > rel).forEach(o => { o.wall = nw.id; o.off = r1(o.off - rel); });
    cur = nw; done = sp;
  });
}
function paintFloorAt(p){
  const reg = regionAt(p);
  if (!reg){ toast('Klicka inne i ett rum, inte på en vägg.'); return false; }
  if (reg.edge){ toast('Det där är utanför lägenheten. Rummet måste vara omslutet av väggar.'); return false; }
  pushUndo();
  S.floorPaint = S.floorPaint.filter(sd => !inMask(reg, sd.x, sd.y));
  if (brush) S.floorPaint.push({ x:r1(p.x), y:r1(p.y), c:brush });
  rebuildFloor(); changed(); return true;
}

/* ============================== library ============================== */
// Shared templates: in Claude they live in the artifact's database (everyone who opens the app sees them);
// on a regular website they are read from templates.json next to the page.
let SHARED = [], canPublish = false, sharedSource = null;
async function loadShared(){
  const db = await getDB();
  if (db){
    sharedSource = 'db';
    try { const user = await window.claude.use('user').catch(() => null); canPublish = !!(user && (user.isOwner?.() || user.canEdit?.())); } catch {}
    try {
      const snap = await withTimeout(db.collection('templates').get(), 12000);
      SHARED = snap.docs.map(d => { try { const v = d.data(); return Object.assign(sanitizeDef(JSON.parse(v.json)), { _id:d.id, _added:v.added || 0 }); } catch { return null; } }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'sv'));
    } catch {}
  } else if (!window.claude?.use){
    sharedSource = 'file';
    try { const r = await fetch(VARIANT.templates, { cache:'no-cache' }); if (r.ok){ const j = await r.json(); SHARED = (j.items || []).map(d => { try { return sanitizeDef(d); } catch { return null; } }).filter(Boolean); } } catch {}
  }
  renderLibrary();
}
function renderLibrary(){
  const tags = d => ((d.lights || []).length ? ' <span class="tag">lampa</span>' : '') + ((d.joints || []).length ? ' <span class="tag">rörlig</span>' : '');
  const item = (d, key, extra = '') => `<div class="item" role="button" tabindex="0" data-lib="${key}"><span class="sw" style="background:${esc(d.color)}"></span><span class="nm" title="${esc(d.name)}">${esc(d.name)}${tags(d)}</span><span class="dm">${Math.round(d.w)}×${Math.round(d.d)}×${Math.round(d.h)}</span>${extra}</div>`;
  $('#libMine').innerHTML = S.library.length ? `<div class="sub"><span>Mina möbler</span><span>✎ redigera</span></div>` + S.library.map((d, i) => item(d, 'm' + i, `<button class="ed" data-libedit="${i}" aria-label="Redigera ${esc(d.name)}">✎</button><button class="x" data-libdel="${i}" aria-label="Ta bort ${esc(d.name)} ur biblioteket">×</button>`)).join('') : `<div class="hint">Möbler du skapar hamnar under <b>Mina möbler</b> här.</div>`;
  $('#libShared').innerHTML = SHARED.length ? `<div class="sub"><span>Delade mallar · för alla</span></div>` + SHARED.map((d, i) => item(d, 's' + i, canPublish && sharedSource === 'db' ? `<button class="x" data-shdel="${i}" aria-label="Ta bort mallen ${esc(d.name)} för alla">×</button>` : '')).join('') : '';
  $('#libBuiltin').innerHTML = `<div class="sub"><span>Inbyggda mallar · klicka för att lägga till</span></div>` + BUILT.map((d, i) => item(d, 'b' + i)).join('');
}
const BUILT = BUILTINS.map(b => b.make());
const cleanDef = d => { const o = clone(d); Object.keys(o).forEach(k => { if (k.startsWith('_')) delete o[k]; }); return o; };
function libClick(e){
  const ed = e.target.closest('[data-libedit]'); if (ed){ e.stopPropagation(); editLibItem(+ed.dataset.libedit); return; }
  const x = e.target.closest('[data-libdel]');
  if (x){ e.stopPropagation(); confirmBtn(x, 'Ta bort?', () => { pushUndo(); S.library.splice(+x.dataset.libdel, 1); changed(); renderLibrary(); }); x.textContent = 'Ta bort?'; return; }
  const sd = e.target.closest('[data-shdel]');
  if (sd){ e.stopPropagation(); confirmBtn(sd, 'Ta bort för alla?', () => unpublishTemplate(SHARED[+sd.dataset.shdel])); return; }
  const it = e.target.closest('[data-lib]'); if (!it) return;
  const k = it.dataset.lib, i = +k.slice(1), def = k[0] === 'm' ? S.library[i] : k[0] === 's' ? SHARED[i] : BUILT[i];
  if (def) placeNew(cleanDef(def));
}
['#libMine', '#libShared', '#libBuiltin'].forEach(id => $(id).addEventListener('click', libClick));
$('#left').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-lib]')) libClick(e); });

function editLibItem(i){
  const d = S.library[i]; if (!d) return;
  const m = modal(`<b>Redigera möbel</b>
    <label class="f">Namn<input type="text" id="leName" value="${esc(d.name)}"></label>
    <div class="grid3"><label class="f">Bredd<input type="number" id="leW" value="${r1(d.w)}"></label><label class="f">Djup<input type="number" id="leD" value="${r1(d.d)}"></label><label class="f">Höjd<input type="number" id="leH" value="${r1(d.h)}"></label></div>
    <div class="row"><input type="color" id="leC" value="${esc(d.color)}" aria-label="Huvudfärg"><span class="hint">Huvudfärg. Ändringen gäller nya exemplar, inte de som redan står i planen.</span></div>
    <div class="row"><button class="btn primary" id="leSave">Spara</button><button class="btn" id="lePlace">Lägg till i planen</button><button class="btn" id="leExport">Exportera</button>
      ${sharedSource === 'db' && canPublish ? '<button class="btn" id="lePub">Gör till delad mall</button>' : ''}
      <button class="btn danger" id="leDel">Ta bort</button><button class="btn" data-close>Stäng</button></div>
    <div class="status" id="leStatus">${sharedSource === 'file' ? 'Vill du göra möbeln till en permanent mall på webbsidan? Exportera den och lägg in den i templates.json, eller be Claude göra det.' : ''}</div>`);
  const read = () => { const w = clamp(num($('#leW', m).value, d.w), 1, 3000), dd = clamp(num($('#leD', m).value, d.d), 1, 3000), h = clamp(num($('#leH', m).value, d.h), 0.5, 1000);
    const out = (w !== d.w || dd !== d.d || h !== d.h) ? scaleDefTo(d, w, dd, h) : clone(d); out.name = $('#leName', m).value.trim().slice(0, 60) || d.name; out.color = $('#leC', m).value; return out; };
  $('#leSave', m).addEventListener('click', () => { pushUndo(); S.library[i] = read(); changed(); renderLibrary(); m.remove(); toast('Sparat.'); });
  $('#lePlace', m).addEventListener('click', () => { pushUndo(); S.library[i] = read(); renderLibrary(); m.remove(); placeNew(clone(S.library[i])); });
  $('#leExport', m).addEventListener('click', () => exportFurniture([read()]));
  $('#lePub', m)?.addEventListener('click', () => publishTemplate(read(), $('#leStatus', m)));
  $('#leDel', m).addEventListener('click', e => confirmBtn(e.currentTarget, 'Ja, ta bort', () => { pushUndo(); S.library.splice(i, 1); changed(); renderLibrary(); m.remove(); }));
}
async function publishTemplate(def, st){
  const db = await getDB(); if (!db) return;
  st.className = 'status'; st.textContent = 'Publicerar…';
  try {
    const id = (def.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 30) || 'mobel') + '-' + uid();
    await withTimeout(db.doc('templates/' + id).set({ name:def.name, json:JSON.stringify(cleanDef(def)), added:Date.now() }), 15000);
    st.textContent = `“${def.name}” finns nu bland de delade mallarna för alla som öppnar appen.`; await loadShared();
  } catch (e) { st.className = 'status err'; st.textContent = /denied|permission|not_granted|forbidden/i.test((e?.code || '') + (e?.message || '')) ? 'Bara appens ägare kan lägga till delade mallar.' : 'Det gick inte: ' + (e?.message || e); }
}
async function unpublishTemplate(def){
  const db = await getDB(); if (!db || !def?._id) return;
  try { await db.doc('templates/' + def._id).delete(); toast(`Mallen “${def.name}” är borttagen för alla.`); await loadShared(); }
  catch (e) { toast('Mallen kunde inte tas bort: ' + (e?.message || e)); }
}
async function exportFurniture(items){
  if (!items.length){ toast('Det finns inga egna möbler att exportera ännu.'); return; }
  const data = JSON.stringify({ app:'hemplan3d-furniture', version:1, exported:new Date().toISOString(), items:items.map(cleanDef) });
  const fname = (items.length === 1 ? items[0].name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase() : 'mina-mobler') + '.hemplan-mobler.json';
  await saveFile(fname, data, `${items.length} möbler exporterade.`);
}
function importFurniture(text){
  let o; try { o = JSON.parse(text); } catch { toast('Filen kunde inte läsas som JSON.'); return; }
  let list = Array.isArray(o) ? o : o.items || null;
  if (!list && (o.state || o.walls)){ const st = o.state || o; list = [...(st.library || []), ...(st.furniture || []).map(f => scaleDefTo(Object.assign(clone(f.def), { name:f.name, color:f.color }), f.w, f.d, f.h))]; }
  if (!list){ toast('Hittade inga möbler i filen.'); return; }
  const have = new Set(S.library.map(d => JSON.stringify(cleanDef(d))));
  let added = 0, bad = 0; pushUndo();
  list.forEach(d => { try { const sd = sanitizeDef(d), key = JSON.stringify(sd); if (!have.has(key)){ S.library.push(sd); have.add(key); added++; } } catch { bad++; } });
  changed(); renderLibrary();
  toast(added ? `${added} möbler importerade till Mina möbler.` + (bad ? ` ${bad} kunde inte läsas.` : '') : 'Inga nya möbler. De fanns redan i biblioteket.');
}
$('#bLibExport').addEventListener('click', () => exportFurniture(S.library));
$('#bLibImport').addEventListener('click', () => $('#fLibImport').click());
$('#fLibImport').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) importFurniture(await f.text()); });

function spawnPoint(){
  if (view === 'walk'){ const a = rad(S.viewer.a); return { x:S.viewer.x + Math.cos(a)*150, y:S.viewer.y + Math.sin(a)*150 }; }
  if (view === '3d') return { x:orbit.tx, y:orbit.tz };
  return { x:pv.cx, y:pv.cy };
}
function placeNew(def){
  pushUndo();
  const p = spawnPoint(), f = makeInstance(def, Math.round(p.x), Math.round(p.y), 0);
  if (def.stair){ const up = floorsSorted().find(fl => fl.elev > curFl().elev); if (up) f.h = up.elev - curFl().elev; }
  S.furniture.push(f); rebuildFurniture(f); changed(); select({ kind:'furn', id:f.id });
  toast(`“${f.name}” tillagd. Dra den på plats.`);
}

/* ============================== Claude ============================== */
const AI = { sample:null, images:false, downloads:null };
const FURN_PROMPT = `You build simple, recognisable low-poly 3D furniture models as JSON for a home-planning app. Units: centimetres.
Local coordinate system: origin = centre of the footprint on the floor. x = width (left→right seen from the front), y = up, z = depth. The FRONT faces +z (a sofa's seat opens toward +z and its backrest is at -z; wardrobe doors are at +z).
Return ONLY one JSON object, no prose:
{"name": short Swedish name, "w": total width, "d": total depth, "h": total height (with all joints at state 0), "color": main colour "#rrggbb",
 "parts": [{"s":"box"|"cyl"|"sph", "x":..,"y":..,"z":.. (CENTRE of the part), "w":..,"h":..,"d":.. (size), "c": optional "#rrggbb" (omit = main colour, so the user can recolour the item), "o": optional opacity 0-1 for glass/mirror, "axis": for cyl "x"|"y"|"z" (default "y"; cyl diameter = w, length = h along axis), "j": optional joint id the part moves with}],
 "joints": [{"id":"j1","label": Swedish label,"type":"rotate"|"slide","axis":"x"|"y"|"z","pivot":[x,y,z],"from": number,"to": number,"parent": optional joint id}]}
Rules:
- Model the item so its type and style are clearly recognisable from the details that matter: e.g. for sofas the number of seat cushions and back cushions, arm width and height, legs vs. plinth, chaise; for beds the headboard; for cabinets doors, drawers, handles, plinth. Use 8-90 parts. Parts must touch (nothing floating) and stay at y >= 0.
- Dimensions written like "218x80x80" mean width x depth x height. Respect given dimensions and colour exactly. Swedish colour words: vit=white, svart=black, grå=grey, beige, brun=brown, ek=oak, valnöt=walnut, björk=birch, blå=blue, grön=green, röd=red, gul=yellow, rosa=pink.
- Use realistic secondary colours for legs, handles, mattresses, cushions of other fabric, glass, etc. via "c".
- Moving parts (fold-down tables, wall beds/sängskåp, doors, drawers, flaps, reclining parts) get joints. Define every part in the pose where each joint is at angle/offset 0. A joint value goes from "from" (state 0 = closed/folded/stowed) to "to" (state 1 = open/unfolded). Rotation: degrees, right-hand rule around the axis through "pivot" (e.g. rotating about x by -90 turns +z into +y; about z by -90 turns +x into -y; about y by -90 turns +x into +z). Slide: cm along the axis. "parent" makes a joint move with another joint (pivot given in the same rest-pose coordinates).
- Example of a cabinet with an outward-opening door hinged on the left:
{"name":"Skåp","w":60,"d":40,"h":80,"color":"#ffffff","parts":[{"s":"box","x":0,"y":40,"z":-1,"w":60,"h":80,"d":38},{"s":"box","x":0,"y":40,"z":19,"w":60,"h":80,"d":2,"j":"door"},{"s":"box","x":25,"y":50,"z":21,"w":2,"h":12,"d":2,"c":"#333333","j":"door"}],"joints":[{"id":"door","label":"Dörr","type":"rotate","axis":"y","pivot":[-30,0,20],"from":0,"to":-100}]}
- For a wall bed (sängskåp): build the cabinet, define the bed lying DOWN in front of the cabinet (extending toward +z), joint axis "x" with pivot at the bottom front of the cabinet, "from": -90 (stowed upright inside the cabinet), "to": 0. "w","d","h" describe the cabinet. Make sure the upright bed fits inside the cabinet.
- For a drop-leaf table: hinged leaves on joint axis "z" (or "x") hanging down at state 0 and level at state 1.
- Lamps and anything that gives light: add "lights":[{"x":..,"y":..,"z":.. (bulb position), "c": light colour (default warm "#ffd29a"), "i": intensity (0.5 small table lamp, 1 floor lamp, 1.4 ceiling lamp), "r": reach in cm (300-700), "j": optional joint id}] (at most 4 lights), and mark glowing parts (bulbs, lampshades, diffusers, glass globes) with "e":1. Shape the lamp so its style is recognisable (shade shape, arm, base, cord, number of arms/bulbs). A ceiling-hung lamp: let "h" be the room height 250 so the top of the item touches the ceiling. A wall-mounted item: add "elev": height in cm of its bottom above the floor.`;

function aiPill(){ const p = $('#aiPill'); p.textContent = AI.sample ? (AI.images ? 'Claude: text + bild' : 'Claude: text') : 'Claude: ej ansluten'; p.classList.toggle('on', !!AI.sample); $('#bPhoto').disabled = !AI.images; $('#bUlAi').disabled = !AI.images; if (sel?.kind === 'furn') renderInspector(); }
async function initAI(){
  try {
    if (window.claude?.use){
      const [s, dl] = await Promise.all([window.claude.use('sample').catch(() => null), window.claude.use('downloads').catch(() => null)]);
      AI.sample = s; AI.downloads = dl;
      if (s){ const lim = await s.limits().catch(() => null); AI.images = !!lim?.images; if (lim?.images?.mediaTypes) { $('#fPhoto').accept = lim.images.mediaTypes.join(','); $('#fUl').accept = lim.images.mediaTypes.join(','); } }
    }
  } catch {}
  aiPill();
  if (!window.claude?.use) $('#bShare').hidden = true; // share links need Claude's storage
}
function aiErr(e){
  const c = e?.code;
  if (c === 'not_granted') return 'Du har inte gett sidan tillgång till Claude. Mallen nedan används i stället.';
  if (c === 'rate_limited') return 'Claude är upptagen just nu. Vänta en stund och försök igen.';
  if (c === 'images_unavailable' || c === 'image_rejected') return 'Bilden kunde inte skickas. Prova en JPG eller PNG.';
  return 'Claude kunde inte skapa modellen: ' + (e?.message || 'okänt fel');
}
async function shrinkImage(file, max = 1568){
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth*k); cv.height = Math.round(img.naturalHeight*k);
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.88));
    return { blob, w:cv.width, h:cv.height, dataUrl: cv.toDataURL('image/jpeg', 0.85) };
  } finally { URL.revokeObjectURL(url); }
}
let aiBusy = false;
async function createFromText(){
  const text = $('#aiText').value.trim(), st = $('#aiStatus');
  if (pendingImage) return createFromImage(pendingImage, text);
  const url = (text.match(/https?:\/\/[^\s<>"']+/i) || [])[0];
  if (url) return createFromLink(url, text.replace(url, '').trim());
  if (!text){ st.textContent = 'Skriv vad du vill skapa, t.ex. “garderob 80x60x200 vit”.'; return; }
  if (aiBusy) return;
  st.className = 'status';
  if (!AI.sample){ const d = parseLocal(text); placeNew(d); S.library.unshift(d); renderLibrary(); changed(); st.textContent = 'Skapad från mall (Claude är inte anslutet här).'; return; }
  aiBusy = true; $('#bCreate').disabled = true; st.textContent = 'Claude modellerar…';
  try {
    const res = await AI.sample.json(FURN_PROMPT + '\n\nDescription from the user (Swedish): ' + text, { modelTier:'default', onText: ({ text }) => { st.textContent = `Claude modellerar… ${text.length} tecken`; } });
    const d = sanitizeDef(res); placeNew(d); S.library.unshift(d); renderLibrary(); changed(); st.textContent = `Klar: ${d.name}, ${d.parts.length} delar${d.joints.length ? ', ' + d.joints.length + ' rörliga' : ''}.`;
    $('#aiText').value = '';
  } catch (e) {
    st.className = 'status err'; st.textContent = aiErr(e);
    if (e?.code === 'not_granted' || e?.code === 'rate_limited'){ const d = parseLocal(text); placeNew(d); }
  } finally { aiBusy = false; $('#bCreate').disabled = false; }
}
const LINK_PROMPT = (url, note) => `\n\nThe user gave a link to a product page: ${url}
You cannot open the link. Identify the product from the URL itself (shop/brand, product name, series, variant and article number in the path) and from your own knowledge of that product: its type, style, number of seats and cushions, arms, legs or plinth, doors, drawers, its usual dimensions and the colour named in the URL. If you do not recognise the exact product, model a typical item of the type and style the URL indicates.
Also add "note": one short Swedish sentence (max 160 characters) saying which product you modelled and how sure you are of the dimensions, and "src": "${url}".
User's note (Swedish; dimensions/colour given here take precedence over everything): ${note || '(none)'}`;
async function createFromLink(url, note){
  const st = $('#aiStatus'); st.className = 'status';
  if (!AI.sample){ st.className = 'status err'; st.textContent = 'Länkar kräver att sidan öppnas i Claude.'; return; }
  if (aiBusy) return; aiBusy = true; $('#bCreate').disabled = true; st.textContent = 'Claude känner igen produkten…';
  try {
    const res = await AI.sample.json(FURN_PROMPT + LINK_PROMPT(url, note), { modelTier:'complex', onText: ({ text }) => { st.textContent = `Claude modellerar… ${text.length} tecken`; } });
    const d = sanitizeDef(Object.assign({}, res, { src:url })); placeNew(d); S.library.unshift(d); renderLibrary(); changed();
    st.textContent = (typeof res.note === 'string' && res.note ? res.note.slice(0, 200) + ' ' : `Klar: ${d.name}. `) + 'Kontrollera måtten mot produktsidan.';
    $('#aiText').value = '';
  } catch (e) { st.className = 'status err'; st.textContent = aiErr(e); }
  finally { aiBusy = false; $('#bCreate').disabled = false; }
}
let pendingImage = null;
async function createFromImage(file, text){
  const st = $('#aiStatus'); st.className = 'status';
  if (!AI.images){ st.textContent = 'Bilder kräver att sidan öppnas i Claude.'; return; }
  if (aiBusy) return; aiBusy = true; $('#bCreate').disabled = true;
  try {
    st.textContent = 'Förbereder bilden…';
    const im = await shrinkImage(file);
    st.textContent = 'Claude tittar på bilden…';
    const res = await AI.sample.json(FURN_PROMPT + `\n\nThe attached photo shows ONE piece of furniture. Model it: match its type, proportions and the distinguishing details (count cushions, arm width, legs, doors, drawers, etc.) and its main colour. Estimate realistic dimensions if not given. User's note (Swedish; dimensions/colour given here take precedence): ${text || '(none)'}` + ((text.match(/https?:\/\/\S+/) || [])[0] ? `\nThe note contains a link to the product page; use the product name/article number in it together with the photo, and add "src" with that link.` : ''),
      { images:[im.blob], modelTier:'complex', onText: ({ text }) => { st.textContent = `Claude modellerar… ${text.length} tecken`; } });
    const lnk = (text.match(/https?:\/\/[^\s<>"']+/) || [])[0];
    const d = sanitizeDef(lnk ? Object.assign({}, res, { src:lnk }) : res); placeNew(d); S.library.unshift(d); renderLibrary(); changed();
    st.textContent = `Klar: ${d.name}, ${d.parts.length} delar.`; $('#aiText').value = ''; clearPending();
  } catch (e) { st.className = 'status err'; st.textContent = aiErr(e); }
  finally { aiBusy = false; $('#bCreate').disabled = false; }
}
function clearPending(){ pendingImage = null; $('#bCreate').textContent = 'Skapa'; }
async function aiEdit(f){
  const ta = $('#aiEdit'), st = $('#aiEditStatus'); const instr = ta?.value.trim(); if (!instr || !AI.sample) return;
  st.className = 'status'; st.textContent = 'Claude ändrar…';
  try {
    const cur = scaleDefTo(Object.assign(clone(f.def), { name:f.name, color:f.color }), f.w, f.d, f.h);
    const res = await AI.sample.json(FURN_PROMPT + `\n\nHere is the current model:\n${JSON.stringify(cur)}\n\nReturn the complete modified model according to this request (Swedish): ${instr}`, { modelTier:'default', onText: ({ text }) => { st.textContent = `Claude ändrar… ${text.length} tecken`; } });
    const d = sanitizeDef(res); pushUndo();
    f.def = d; f.name = d.name; f.w = d.w; f.d = d.d; f.h = d.h; f.color = d.color; f.j = {};
    rebuildFurniture(f); changed(); renderInspector(); toast('Möbeln är ändrad.');
  } catch (e) { const s2 = $('#aiEditStatus'); if (s2){ s2.className = 'status err'; s2.textContent = aiErr(e); } }
}
$('#bCreate').addEventListener('click', createFromText);
$('#aiText').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); createFromText(); } });
$('#aiText').addEventListener('paste', e => {
  const it = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith('image/'));
  if (!it) return; e.preventDefault();
  if (!AI.images){ $('#aiStatus').textContent = 'Bilder kräver att sidan öppnas i Claude.'; return; }
  pendingImage = it.getAsFile(); $('#bCreate').textContent = 'Skapa från bild'; $('#aiStatus').textContent = 'Bild inklistrad. Lägg gärna till mått eller färg och tryck Skapa.';
});
$('#bPhoto').addEventListener('click', () => $('#fPhoto').click());
$('#fPhoto').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) createFromImage(f, $('#aiText').value.trim()); });

/* underlay */
$('#bUl').addEventListener('click', () => $('#fUl').click());
$('#fUl').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    const im = await shrinkImage(file, 2400);
    pushUndo();
    const bb = S.walls.length ? wallsBBox() : { minx:0, miny:0, maxx:1000, maxy:700 };
    const cmPerPx = (bb.maxx - bb.minx) / im.w;
    S.underlay = { src:im.dataUrl, x:r1(bb.minx), y:r1(bb.miny), cmPerPx:Math.round(cmPerPx*1000)/1000, opacity:0.55, natW:im.w, natH:im.h, _blob:im.blob };
    ulBlob = im.blob;
    changed(); syncSettingsUI(); renderTools(); setView('plan');
    $('#ulStatus').className = 'status'; $('#ulStatus').textContent = 'Bilden är inlagd. Kalibrera skalan, eller låt Claude rita väggarna.';
  } catch { $('#ulStatus').textContent = 'Bilden kunde inte läsas.'; }
});
let ulBlob = null;
$('#ulOp').addEventListener('input', e => { if (S.underlay){ S.underlay.opacity = num(e.target.value, .5); reqPlan(); scheduleSave(); } });
$('#ulScale').addEventListener('change', e => { if (S.underlay){ pushUndo(); S.underlay.cmPerPx = Math.max(0.001, num(e.target.value, S.underlay.cmPerPx)); changed(); } });
let ulDelArm = 0;
$('#bUlDel').addEventListener('click', e => confirmBtn(e.currentTarget, 'Bekräfta', () => { pushUndo(); S.underlay = null; if (['calib','ulmove'].includes(tool)) setTool('select'); changed(); syncSettingsUI(); renderTools(); }));
let ulAiArmed = false;
$('#bUlAi').addEventListener('click', async e => {
  if (!S.underlay || !AI.images) return;
  const btn = e.currentTarget, st = $('#ulStatus');
  if (S.walls.length && !ulAiArmed){ ulAiArmed = true; btn.textContent = 'Ersätt mina väggar?'; btn.classList.add('confirm'); setTimeout(() => { ulAiArmed = false; btn.textContent = 'Rita väggar med Claude'; btn.classList.remove('confirm'); }, 4000); return; }
  ulAiArmed = false; btn.textContent = 'Rita väggar med Claude'; btn.classList.remove('confirm');
  st.className = 'status'; st.textContent = 'Claude läser planritningen…'; btn.disabled = true;
  try {
    let blob = ulBlob; if (!blob){ blob = await (await fetch(S.underlay.src)).blob(); }
    const im = await shrinkImage(blob, 1568);
    const prompt = `You read an apartment floor plan image and convert it to walls for a 3D planning app. The image is ${im.w} x ${im.h} pixels.
Return ONLY JSON: {"widthCm": the real-world width in cm that the FULL image width represents, "walls":[{"x1":..,"y1":..,"x2":..,"y2":..,"t": thickness cm}], "openings":[{"wall": index into walls,"type":"door"|"window","offset": cm from (x1,y1) along the wall to the CENTRE of the opening,"w": width cm}]}
Coordinates are in cm with origin at the image's top-left corner, x to the right, y downward, so that cm = pixel * widthCm / ${im.w}. Use wall CENTRELINES. Exterior walls are usually 25-40 cm thick, interior walls 7-15 cm. Use the dimension annotations in the drawing (and standard door widths of 80-90 cm) to determine the scale. Walls that meet at a corner must share exactly the same endpoint coordinates. Ignore furniture, text and fixtures. At most 120 walls.
User hint (Swedish): ${$('#ulHint').value || '(none)'}`;
    const res = await AI.sample.json(prompt, { images:[im.blob], modelTier:'complex', onText: ({ text }) => { st.textContent = `Claude ritar… ${text.length} tecken`; } });
    const N = v => Number.isFinite(+v) ? +v : null;
    const walls = (res.walls || []).map(w => ({ id:uid(), a:{ x:N(w.x1), y:N(w.y1) }, b:{ x:N(w.x2), y:N(w.y2) }, t:clamp(N(w.t) || 12, 3, 80), h:S.settings.defH })).filter(w => [w.a.x,w.a.y,w.b.x,w.b.y].every(v => v !== null) && dist(w.a, w.b) > 5);
    if (!walls.length) throw new Error('Inga väggar hittades i bilden.');
    walls.forEach(w => { for (const p of [w.a, w.b]){ p.x = r1(p.x); p.y = r1(p.y); } });
    // merge nearly-coincident endpoints
    const pts = walls.flatMap(w => [w.a, w.b]);
    pts.forEach((p, i) => { for (let k = 0; k < i; k++){ if (dist(p, pts[k]) < 6){ p.x = pts[k].x; p.y = pts[k].y; break; } } });
    pushUndo();
    const ops = (res.openings || []).map(o => { const w = walls[o.wall | 0]; if (!w) return null; const isDoor = o.type !== 'window'; return { id:uid(), wall:w.id, type:isDoor ? 'door' : 'window', off:N(o.offset) || 50, w:clamp(N(o.w) || (isDoor ? 90 : 120), 30, 600), h:isDoor ? 205 : 140, sill:isDoor ? 0 : 80, hinge:0, side:0 }; }).filter(Boolean);
    S.walls = walls; S.openings = ops; S.walls.forEach(clampOpenings);
    const wcm = N(res.widthCm); if (wcm && wcm > 50){ S.underlay.cmPerPx = Math.round(wcm / S.underlay.natW * 1000)/1000; S.underlay.x = 0; S.underlay.y = 0; }
    if (S.name === 'Exempellägenhet'){ S.furniture.forEach(f => removeFurnObj(f.id)); S.furniture = []; S.name = 'Min lägenhet'; $('#projName').value = S.name; }
    sel = null; buildWalls(); changed(); syncSettingsUI(); fitPlan(); renderInspector();
    st.textContent = `${walls.length} väggar och ${ops.length} öppningar inritade. Kontrollera måtten och justera.`;
  } catch (e) { st.className = 'status err'; st.textContent = e?.code ? aiErr(e) : ('Det gick inte: ' + (e?.message || e)); }
  finally { btn.disabled = !AI.images; }
});

/* ============================== settings ============================== */
function syncSettingsUI(){
  const s = S.settings;
  $('#defT').value = s.defT; $('#defH').value = s.defH; $('#sEye').value = s.height; eyeHint(); $('#sSnap').value = s.snap;
  $('#sFloor').value = s.floor; $('#sWall').value = s.wall; $('#sCeil').checked = s.ceiling; $('#sCollide').checked = s.collide; $('#sDims').checked = s.dims;
  $('#projName').value = S.name || '';
  $('#ulCtl').hidden = !S.underlay;
  if (S.underlay){ $('#ulOp').value = S.underlay.opacity ?? .5; $('#ulScale').value = S.underlay.cmPerPx; }
}
const setS = (k, v, rebuild) => { S.settings[k] = v; if (rebuild) buildWalls(); changed(); };
$('#defT').addEventListener('change', e => setS('defT', clamp(num(e.target.value, 12), 1, 200)));
$('#defH').addEventListener('change', e => setS('defH', clamp(num(e.target.value, 250), 50, 1000)));
const eyeStand = () => S.settings.height * 166/179, eyeSit = () => S.settings.height * 79/179;
function eyeHint(){ $('#eyeHint').textContent = `Ögonhöjd: ${Math.round(eyeStand())} cm stående, ${Math.round(eyeSit())} cm över sittytan när du sitter.`; }
$('#sEye').addEventListener('change', e => { setS('height', clamp(num(e.target.value, 179), 80, 230)); eyeHint(); buildViews(); });
$('#sSnap').addEventListener('change', e => setS('snap', clamp(num(e.target.value, 5), 1, 50)));
$('#sFloor').addEventListener('input', e => setS('floor', e.target.value, true));
$('#sWall').addEventListener('input', e => setS('wall', e.target.value, true));
$('#sCeil').addEventListener('change', e => { setS('ceiling', e.target.checked); applyCeiling(); });
$('#sCollide').addEventListener('change', e => setS('collide', e.target.checked));
$('#sDims').addEventListener('change', e => setS('dims', e.target.checked));
$('#projName').addEventListener('change', e => { S.name = e.target.value.slice(0, 80); changed(); renderInspector(); });

function changed(){ reqPlan(); scheduleSave(); }

/* ============================== views & 3D controls ============================== */
function setView(v){
  if (v !== 'plan' && !ok3d){ toast('3D kräver WebGL, som inte är tillgängligt i den här webbläsaren.'); return; }
  if (view === 'walk' && document.pointerLockElement) document.exitPointerLock?.();
  if (v !== 'walk') walk.seated = null;
  runHooks('view', v);
  if (viewsG) viewsG.visible = v === 'walk';
  view = v;
  $('#vPlan').setAttribute('aria-pressed', v === 'plan'); $('#v3d').setAttribute('aria-pressed', v === '3d'); $('#vWalk').setAttribute('aria-pressed', v === 'walk');
  planCv.hidden = v !== 'plan'; c3.hidden = v === 'plan';
  $('#zoomBtns').hidden = v !== 'plan'; $('#hud').hidden = v !== 'plan'; $('#bRender').hidden = v === 'plan';
  $('#cross').hidden = v !== 'walk'; $('#walkHelp').hidden = v !== 'walk'; $('#walkInfo').hidden = true;
  $('#dpad').classList.toggle('show', v === 'walk');
  if (v !== 'plan'){ resize3D(); setSky(); }
  if (ok3d){ applyCeiling(); cam.fov = v === 'walk' ? 72 : 55; cam.updateProjectionMatrix(); }
  if (v === '3d'){ const bb = wallsBBox(); orbit.tx = (bb.minx+bb.maxx)/2; orbit.tz = (bb.miny+bb.maxy)/2; orbit.ty = curFl().elev; orbit.dist = Math.max(bb.maxx-bb.minx, bb.maxy-bb.miny)*1.25 + 200; }
  if (v === 'walk'){ walk.foot = curFl().elev; walk.eye = null; }
  applyFloorVis();
  walkHelp(); showTip(); reqPlan();
}
function walkHelp(){ $('#walkHelpText').innerHTML = document.pointerLockElement === c3 ? '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> gå · mus tittar · <kbd>Shift</kbd> fortare · <kbd>E</kbd> använd · <kbd>C</kbd> sätt dig/res dig · <kbd>L</kbd> lampor i rummet · <kbd>Esc</kbd> släpp musen' : 'Klicka i bilden för att styra med musen · eller dra för att titta · <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> gå'; }
$('#vPlan').addEventListener('click', () => setView('plan'));
$('#v3d').addEventListener('click', () => setView('3d'));
$('#vWalk').addEventListener('click', () => setView('walk'));

function resize3D(){ if (!ok3d) return; const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); }
new ResizeObserver(() => { resize3D(); reqPlan(); }).observe(stage);

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), floorPlane = new THREE.Plane(new THREE.Vector3(0,1,0), 0), hitV = new THREE.Vector3();
function pickFurn(clientX, clientY){
  const r = c3.getBoundingClientRect(); ndc.set(((clientX - r.left)/r.width)*2 - 1, -((clientY - r.top)/r.height)*2 + 1);
  ray.setFromCamera(ndc, cam); const hits = ray.intersectObjects(furnG.children, true);
  return hits.length ? { f:furnById(hits[0].object.userData.fid), d:hits[0].distance } : null;
}
function pick(clientX, clientY){
  const r = c3.getBoundingClientRect(); ndc.set(((clientX - r.left)/r.width)*2 - 1, -((clientY - r.top)/r.height)*2 + 1);
  ray.setFromCamera(ndc, cam);
  const hits = ray.intersectObjects([furnG, wallsG, floorsG], true).filter(h => h.object.visible !== false && (!h.object.parent || h.object.parent.visible !== false) && !h.object.userData.ceil).filter(h => !(h.object.material?.opacity < 0.5));
  const h = hits[0]; if (!h) return null;
  const u = h.object.userData, res = { d:h.distance, point:h.point, obj:h.object };
  if (u.fid) res.f = furnById(u.fid);
  if (u.oid) res.door = openById(u.oid);
  if (u.wid){ res.wall = wallById(u.wid); res.normal = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : null; }
  if (h.object.userData.isFloor) res.floor = true;
  return res;
}
function paint3D(clientX, clientY){
  const h = pick(clientX, clientY);
  if (tool === 'paintwall'){
    if (!h?.wall || !h.normal || Math.abs(h.normal.y) > 0.5){ toast('Sikta på en väggyta.'); return; }
    paintWallAt({ x:h.point.x + h.normal.x*1, y:h.point.z + h.normal.z*1 }, 8);
  } else if (tool === 'paintfloor'){
    floorPlane.constant = -curFl().elev; if (ray.ray.intersectPlane(floorPlane, hitV)) paintFloorAt({ x:hitV.x, y:hitV.z });
  }
}
let od = null; const keys = new Set();
c3.addEventListener('pointerdown', e => {
  const painting = tool === 'paintwall' || tool === 'paintfloor';
  if (view === 'walk'){
    if (painting && document.pointerLockElement === c3){ const r = c3.getBoundingClientRect(); paint3D(r.left + r.width/2, r.top + r.height/2); return; }
    if (e.pointerType === 'mouse' && c3.requestPointerLock && document.pointerLockElement !== c3){ try { const r = c3.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch {} }
    od = { kind:'look', x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, paint:painting && e.pointerType !== 'mouse' }; try { c3.setPointerCapture(e.pointerId); } catch {} return;
  }
  c3.setPointerCapture(e.pointerId);
  if (painting && e.button === 0){ od = { kind:'orbit', x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, moved:false, paint:true }; return; }
  const hit = (e.button === 0 && !e.shiftKey) ? pickFurn(e.clientX, e.clientY) : null;
  if (hit?.f){
    select({ kind:'furn', id:hit.f.id });
    floorPlane.constant = -(furnFloor(hit.f)?.elev || 0); ray.ray.intersectPlane(floorPlane, hitV);
    od = { kind:'move', f:hit.f, ox:hit.f.x - hitV.x, oy:hit.f.y - hitV.z, moved:false };
  } else od = { kind:(e.button === 2 || e.shiftKey) ? 'pan' : 'orbit', x:e.clientX, y:e.clientY, moved:false };
});
c3.addEventListener('pointermove', e => {
  if (!od) return;
  if (od.kind === 'look'){ if (document.pointerLockElement === c3) return; if (od.paint && Math.hypot(e.clientX - od.x0, e.clientY - od.y0) > 5) od.paint = false; S.viewer.a += (e.clientX - od.x)*0.25; walk.pitch = clamp(walk.pitch - (e.clientY - od.y)*0.004, -1.4, 1.4); od.x = e.clientX; od.y = e.clientY; return; }
  if (od.kind === 'move'){
    const r = c3.getBoundingClientRect(); ndc.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
    ray.setFromCamera(ndc, cam);
    if (ray.ray.intersectPlane(floorPlane, hitV)){ if (!od.moved){ pushUndo(); od.moved = true; } od.f.x = Math.round(hitV.x + od.ox); od.f.y = Math.round(hitV.z + od.oy); updateFurnPose(od.f); reqPlan(); }
    return;
  }
  const dx = e.clientX - od.x, dy = e.clientY - od.y; if (od.paint && !od.moved && Math.hypot(e.clientX - od.x0, e.clientY - od.y0) < 5) return; od.x = e.clientX; od.y = e.clientY; od.moved = true;
  if (od.kind === 'orbit'){ orbit.yaw += dx*0.006; orbit.pitch = clamp(orbit.pitch + dy*0.005, 0.08, 1.52); }
  else { const k = orbit.dist/900, fx = -Math.cos(orbit.yaw), fz = -Math.sin(orbit.yaw), rx = -fz, rz = fx; orbit.tx += (-rx*dx + fx*dy)*k; orbit.tz += (-rz*dx + fz*dy)*k; }
});
c3.addEventListener('pointerup', e => {
  if (od?.kind === 'look' && od.paint){ paint3D(e.clientX, e.clientY); od = null; return; }
  if (od?.paint && !od.moved && Math.hypot(e.clientX - od.x0, e.clientY - od.y0) < 5){ paint3D(e.clientX, e.clientY); od = null; return; }
  if (od?.kind === 'move' && od.moved){ changed(); renderInspector(); } if (od?.kind === 'orbit' && !od.moved && view === '3d') select(null); od = null; });
c3.addEventListener('contextmenu', e => e.preventDefault());
c3.addEventListener('wheel', e => { if (view !== '3d') return; e.preventDefault(); orbit.dist = clamp(orbit.dist * Math.exp(e.deltaY*0.0012), 80, 8000); }, { passive:false });
c3.addEventListener('dblclick', e => { if (view !== '3d' || tool !== 'select') return; const h = pick(e.clientX, e.clientY); if (h?.door) toggleDoor(h.door); else if (h?.f) interact(h.f); });
document.addEventListener('pointerlockchange', walkHelp);
document.addEventListener('mousemove', e => {
  if (view !== 'walk' || document.pointerLockElement !== c3) return;
  S.viewer.a += e.movementX * 0.13; walk.pitch = clamp(walk.pitch - e.movementY*0.0023, -1.4, 1.4);
});
$('#dpad').addEventListener('click', e => { if (e.target.closest('[data-sit]')) sitToggle(); if (e.target.closest('[data-use]')) useAimed(); });
$('#dpad').addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (b){ keys.add(b.dataset.k); b.setPointerCapture(e.pointerId); } });
['pointerup','pointercancel'].forEach(t => $('#dpad').addEventListener(t, e => { const b = e.target.closest('[data-k]'); if (b) keys.delete(b.dataset.k); }));

const walk = { pitch:-0.05, hover:null, saveT:0, seated:null, eye:null, foot:null };
const seatRay = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), _o = new THREE.Vector3();
function surfaceAt(root, x, z){ seatRay.set(_o.set(x, 500, z), DOWN); const hs = seatRay.intersectObject(root, true); return hs.length ? hs[0].point.y : null; }
// The seat is the lowest sittable surface (25-110 cm) near where you aim, so aiming at a backrest or armrest still seats you on the cushion.
function findSeat(f, P){
  const root = furnObjs.get(f.id); if (!root) return null; root.updateMatrixWorld(true);
  const c = [];
  for (let dx = -60; dx <= 60; dx += 8) for (let dz = -60; dz <= 60; dz += 8){
    if (dx*dx + dz*dz > 3600) continue;
    const y = surfaceAt(root, P.x + dx, P.z + dz); if (y !== null && y >= 25 && y <= 110) c.push({ x:P.x + dx, z:P.z + dz, y, d:Math.hypot(dx, dz) });
  }
  if (!c.length) return null;
  const minY = Math.min(...c.map(q => q.y));
  return c.filter(q => q.y <= minY + 3).sort((a, b) => a.d - b.d)[0];
}
function aimed(){ const r = c3.getBoundingClientRect(); return pick(r.left + r.width/2, r.top + r.height/2); }
function sitToggle(){
  if (walk.seated) return standUp();
  const h = aimed();
  if (!h?.f || h.d > 300){ toast('Sikta på en stol, soffa eller säng och tryck C.'); return; }
  const seat = findSeat(h.f, h.point);
  if (!seat){ toast(`Det går inte att sitta på ${h.f.name}.`); return; }
  walk.seated = { y:seat.y, name:h.f.name };
  S.viewer.x = r1(seat.x); S.viewer.y = r1(seat.z);
  if (h.f.d < 150){ const fr = rad(h.f.rot); S.viewer.a = deg(Math.atan2(Math.cos(fr), -Math.sin(fr))); } // face the front of chairs and sofas
  walk.pitch = -0.1; reqPlan(); scheduleSave();
}
function standUp(){
  if (!walk.seated) return; walk.seated = null;
  const a = rad(S.viewer.a), p = { x:S.viewer.x + Math.cos(a)*55, y:S.viewer.y + Math.sin(a)*55 }; collide(p); S.viewer.x = p.x; S.viewer.y = p.y; reqPlan();
}
function useAimed(){ const h = aimed(); if (!h || h.d > 350) return; if (h.door) toggleDoor(h.door); else if (h.f) interact(h.f); }
function collide(p){
  if (!S.settings.collide) return;
  const R = 22;
  for (let it = 0; it < 3; it++) for (const w of S.walls){
    const g = wg(w), vx = p.x - w.a.x, vy = p.y - w.a.y, s = vx*g.ux + vy*g.uy, sc = clamp(s, 0, g.len);
    const cx = w.a.x + g.ux*sc, cy = w.a.y + g.uy*sc, dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy), min = w.t/2 + R;
    if (d >= min) continue;
    const pass = S.openings.some(o => o.wall === w.id && o.type !== 'window' && !(o.type === 'door' && (o.open ?? 1) < 0.6) && o.sill < 25 && o.sill + o.h > 160 && s > o.off - o.w/2 + R*0.55 && s < o.off + o.w/2 - R*0.55);
    if (pass) continue;
    if (d < 1e-6){ p.x += g.nx*min; p.y += g.ny*min; } else { p.x = cx + dx/d*min; p.y = cy + dy/d*min; }
  }
}
function supportAt(x, y, foot){
  let best = -Infinity, lowest = Infinity;
  for (const fl of S.floors){
    lowest = Math.min(lowest, fl.elev);
    let ok = true;
    if (fl !== floorsSorted()[0] || firstHook('terrain')){
      const r = withFloor(fl, getRaster);
      if (!r) ok = false;
      else { const i = Math.floor((x - r.minx)/r.cell), j = Math.floor((y - r.miny)/r.cell); ok = i >= 0 && j >= 0 && i < r.nx && j < r.ny && !(r.outMask && r.outMask[j*r.nx+i]); }
      if (ok && (fl._holes || []).some(f => inFootprint(f, x, y))) ok = false;
    }
    if (ok && fl.elev <= foot + 55) best = Math.max(best, fl.elev);
    for (const f of fl.furniture){ if (!isStair(f)) continue; const l = inFootprint(f, x, y); if (!l) continue;
      const h = fl.elev + (f.elev || 0) + clamp((f.d/2 - l.lz)/f.d, 0, 1)*f.h; if (h <= foot + 55) best = Math.max(best, h); }
  }
  const tg = firstHook('ground', x, y); // terrain outside the building, in cm
  if (typeof tg === 'number'){ if (tg <= foot + 55 || best === -Infinity) best = Math.max(best, tg); }
  return best > -Infinity ? best : (lowest === Infinity ? 0 : lowest);
}
function stepWalk(dt){
  const v = S.viewer, a = rad(v.a), sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 300 : 140) * dt;
  let fx = 0, fy = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) fy += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) fy -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) fx += 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) fx -= 1;
  if ((fx || fy) && walk.seated){ standUp(); fx = fy = 0; }
  if (fx || fy){
    const L = Math.hypot(fx, fy); fx /= L; fy /= L;
    const p = { x:v.x + (Math.cos(a)*fy - Math.sin(a)*fx)*sp, y:v.y + (Math.sin(a)*fy + Math.cos(a)*fx)*sp };
    collide(p); v.x = p.x; v.y = p.y; reqPlan();
    walk.saveT += dt; if (walk.saveT > 1){ walk.saveT = 0; scheduleSave(); }
  }
  // what you stand on: the floor (unless over a stair hole or outside the building) or a stair
  const tFoot = supportAt(v.x, v.y, walk.foot ?? curFl().elev);
  walk.foot = walk.foot == null ? tFoot : walk.foot + (tFoot - walk.foot)*Math.min(1, dt*12);
  { const on = floorsSorted().filter(f => f.elev <= walk.foot + 40).pop(); if (on && on.id !== S.curFloor && !walk.seated) switchFloor(on.id, true); }
  const tEye = walk.seated ? walk.seated.y + eyeSit() : walk.foot + eyeStand();
  if (walk.eye === null) walk.eye = tEye; walk.eye += (tEye - walk.eye)*Math.min(1, dt*5);
  const eye = walk.eye;
  cam.position.set(v.x, eye, v.y);
  cam.lookAt(v.x + Math.cos(a)*Math.cos(walk.pitch)*100, eye + Math.sin(walk.pitch)*100, v.y + Math.sin(a)*Math.cos(walk.pitch)*100);
  // hover info
  const r = c3.getBoundingClientRect(), h = pick(r.left + r.width/2, r.top + r.height/2);
  const near = h && h.d < 350, f = near ? h.f : null, door = near ? h.door : null; walk.hover = f || (door ? { door } : null);
  const wi = $('#walkInfo');
  if (walk.seated && !door && !(f && (isLampF(f) || (f.def.joints || []).length))){ wi.hidden = false; wi.textContent = `Du sitter på ${walk.seated.name} · C eller W: res dig`; }
  else if (door){ wi.hidden = false; wi.textContent = 'Dörr · E: ' + ((door.open ?? 1) > 0.5 ? 'stäng' : 'öppna'); }
  else if (f && isLampF(f)){ wi.hidden = false; wi.textContent = f.name + ' · E: ' + (f.on !== false ? 'släck' : 'tänd'); }
  else if (f){ wi.hidden = false; wi.textContent = f.name + ((f.def.joints || []).length ? ' · E: ' + (((f.def.joints.reduce((s, j) => s + (f.j[j.id] || 0), 0) / f.def.joints.length) > 0.5) ? 'fäll upp/stäng' : 'fäll ned/öppna') : '') + (f.h > 30 && f.h < 140 ? ' · C: sätt dig' : ''); }
  else wi.hidden = true;
}
function stepOrbit(){
  const cp = Math.cos(orbit.pitch);
  cam.position.set(orbit.tx + orbit.dist*cp*Math.cos(orbit.yaw), orbit.ty + orbit.dist*Math.sin(orbit.pitch), orbit.tz + orbit.dist*cp*Math.sin(orbit.yaw));
  cam.lookAt(orbit.tx, orbit.ty, orbit.tz);
}

/* ============================== keyboard ============================== */
let spaceDown = false;
document.addEventListener('keydown', e => {
  const tgt = e.target, typing = tgt.matches?.('input, textarea, select') && !(tgt.type === 'range' || tgt.type === 'checkbox' || tgt.type === 'color');
  if (typing) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.code === 'KeyZ'){ e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && e.code === 'KeyY'){ e.preventDefault(); redo(); return; }
  if (view === 'walk'){
    if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code)){ keys.add(e.code); e.preventDefault(); }
    if (e.code === 'KeyC'){ sitToggle(); return; }
    if (e.code === 'KeyL'){ toggleRoomLights(); return; }
    if (e.code === 'KeyE' && walk.hover){ if (walk.hover.door) toggleDoor(walk.hover.door); else interact(walk.hover); }
    if (e.key === 'Escape' && tool !== 'select') setTool('select');
    return;
  }
  if (e.code === 'Space'){ spaceDown = true; if (view === 'plan') e.preventDefault(); return; }
  if (mod) return;
  if (e.code === 'KeyL' && !e.shiftKey && !e.altKey){ toggleRoomLights(); return; }
  if (e.key === 'PageUp' || e.key === 'PageDown'){ e.preventDefault(); const l = floorsSorted(), i = l.findIndex(f => f.id === S.curFloor), n = l[i + (e.key === 'PageUp' ? 1 : -1)]; if (n) switchFloor(n.id); return; }
  if (e.code === 'KeyD' && !e.shiftKey && !e.altKey && sel?.kind === 'furn' && !(tool === 'wall' && wallDraw.pts.length)){ e.preventDefault(); const f = furnById(sel.id); if (f) duplicate(f); return; }
  if (firstHook('key', e)) return;
  if (tool === 'wall' && wallDraw.pts.length){
    if (/^[0-9]$/.test(e.key) || e.key === ',' || e.key === '.'){ wallDraw.typed += e.key === '.' ? ',' : e.key; reqPlan(); e.preventDefault(); return; }
    if (e.key === 'Backspace' && wallDraw.typed){ wallDraw.typed = wallDraw.typed.slice(0, -1); reqPlan(); e.preventDefault(); return; }
    if (e.key === 'Enter' && wallDraw.typed){
      const L = num(wallDraw.typed, 0), last = wallDraw.pts[wallDraw.pts.length-1], tgtP = wallDraw.preview || cursorW;
      if (L > 0 && tgtP){ const d = dist(last, tgtP) || 1, ux = (tgtP.x - last.x)/d, uy = (tgtP.y - last.y)/d; toolClick({ x:r1(last.x + ux*L), y:r1(last.y + uy*L) }, e, null); }
      wallDraw.typed = ''; reqPlan(); e.preventDefault(); return;
    }
  }
  if (e.key === 'Escape'){ if (tool === 'wall' && wallDraw.pts.length) finishWall(); else if (tool !== 'select') setTool('select'); else select(null); if (pendingImage) clearPending(); return; }
  if (e.key === 'Delete' || e.key === 'Backspace'){ if (sel){ e.preventDefault(); deleteSel(); } return; }
  if (e.code === 'KeyR' && sel?.kind === 'furn'){ const f = furnById(sel.id); pushUndo(); f.rot = (((f.rot + (e.shiftKey ? -90 : 90)) % 360) + 360) % 360; updateFurnPose(f); changed(); renderInspector(); return; }
  if (e.key.startsWith('Arrow') && sel?.kind === 'furn'){
    e.preventDefault(); const f = furnById(sel.id), st = e.shiftKey ? 10 : 1;
    if (!e.repeat) pushUndo();
    if (e.key === 'ArrowLeft') f.x -= st; if (e.key === 'ArrowRight') f.x += st; if (e.key === 'ArrowUp') f.y -= st; if (e.key === 'ArrowDown') f.y += st;
    updateFurnPose(f); changed(); return;
  }
  if (view === 'plan'){ if (e.code === 'KeyV') setTool('select'); if (e.code === 'KeyW') setTool('wall'); if (e.code === 'KeyN') setTool('room'); }
});
document.addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') spaceDown = false; });
window.addEventListener('blur', () => { keys.clear(); spaceDown = false; });

/* ============================== zoom/fit ============================== */
function fitPlan(){
  let bb = wallsBBox(); const W = planCv.clientWidth || 800, H = planCv.clientHeight || 600;
  if (!S.walls.length && S.underlay){ const u = S.underlay, w = (u.natW || 1000)*u.cmPerPx, h = (u.natH || 700)*u.cmPerPx; bb = { minx:u.x, miny:u.y, maxx:u.x + w, maxy:u.y + h }; }
  pv.cx = (bb.minx + bb.maxx)/2; pv.cy = (bb.miny + bb.maxy)/2;
  pv.z = clamp(Math.min((W - 80)/(bb.maxx - bb.minx || 1), (H - 80)/(bb.maxy - bb.miny || 1)), 0.05, 6); reqPlan();
}
$('#zIn').addEventListener('click', () => { pv.z = clamp(pv.z*1.25, 0.05, 12); reqPlan(); });
$('#zOut').addEventListener('click', () => { pv.z = clamp(pv.z/1.25, 0.05, 12); reqPlan(); });
$('#zFit').addEventListener('click', fitPlan);

/* ============================== export / import / new ============================== */
function toast(msg){ const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status'); document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }
function confirmBtn(btn, label, fn){
  if (btn.dataset.armed){ clearTimeout(+btn.dataset.armed); delete btn.dataset.armed; btn.textContent = btn.dataset.orig; btn.classList.remove('confirm'); fn(); return; }
  btn.dataset.orig = btn.textContent; btn.textContent = label; btn.classList.add('confirm');
  btn.dataset.armed = setTimeout(() => { delete btn.dataset.armed; btn.textContent = btn.dataset.orig; btn.classList.remove('confirm'); }, 4000);
}
function modal(html){ const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="card">${html}</div>`; document.body.appendChild(m); m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); }); return m; }
async function exportFile(){
  await flushSave();
  S.meta.exportedAt = Date.now(); S.meta.exportedRev = S.meta.rev;
  const data = JSON.stringify({ app:'hemplan3d', version:2, exported:new Date(S.meta.exportedAt).toISOString(), project:{ id:S.meta.id, name:S.name, rev:S.meta.rev, modified:S.meta.modified }, state:JSON.parse(serialize(true)) });
  persist();
  const fname = (S.name || 'lagenhet').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() + '.hemplan.json';
  await saveFile(fname, data, 'Exporterad som ' + fname);
}
/* ============================== photo-realistic render with Gemini ==============================
   A picture of the 3D view is sent to the Gemini API with the viewer's own API key (Google AI Studio).
   Inside Claude the page may not contact other sites, so there the picture is saved and Gemini opened instead. */
const GEMINI = { url:'https://generativelanguage.googleapis.com/v1beta/interactions', rev:'2026-05-20', models:[['gemini-nano-banana-2.1', 'Nano Banana 2.1 (rekommenderad)'], ['gemini-3-pro-image', 'Nano Banana Pro (högst kvalitet)'], ['gemini-3.1-flash-lite-image', 'Nano Banana 2 Lite (snabbast, billigast)']] };
const GM_KEY = 'hemplan.gemini', GM_PROMPT = 'ljussätt och gör verklighetstrogen';
const gmPrefs = () => { try { return JSON.parse(localStorage.getItem(GM_KEY) || '{}'); } catch { return {}; } };
const gmSave = o => { try { localStorage.setItem(GM_KEY, JSON.stringify(Object.assign(gmPrefs(), o))); } catch {} };
const inClaude = () => !!window.claude?.use;
function capture3D(){
  if (view === 'walk') stepWalk(0); else stepOrbit();
  renderer.render(scene, cam); // read the canvas in the same task, before the browser clears it
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
}
const dataUrlBlob = u => { const [h, b] = u.split(','), bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type:h.match(/data:([^;]+)/)[1] }); };
const shotName = ext => (S.name || 'hemplan').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '') + ext;
async function gmCall(key, model, prompt, jpeg){
  const body = JSON.stringify({ model, input:[{ type:'text', text:prompt }, { type:'image', mime_type:'image/jpeg', data:jpeg.split(',')[1] }] });
  const send = withRev => fetch(GEMINI.url, { method:'POST', headers:Object.assign({ 'Content-Type':'application/json', 'x-goog-api-key':key }, withRev ? { 'Api-Revision':GEMINI.rev } : {}), body });
  let r; try { r = await send(true); } catch { r = await send(false); } // in case the extra header is refused
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error?.message || ('Gemini svarade ' + r.status));
  let img = j.output_image?.data ? j.output_image : null;
  if (!img) for (const st of j.steps || []) for (const c of st.content || []) if (c.type === 'image' && c.data) img = c;
  if (!img) throw new Error(j.output_text || 'Gemini skickade ingen bild tillbaka. Prova igen eller ändra texten.');
  return 'data:' + (img.mime_type || img.mimeType || 'image/png') + ';base64,' + img.data;
}
function openRender(){
  if (!ok3d || view === 'plan') return;
  if (document.pointerLockElement) document.exitPointerLock?.();
  const shot = capture3D(), pr = gmPrefs();
  if (inClaude()){
    const m = modal(`<b>Gör verklighetstrogen med Gemini</b>
      <div class="gm-imgs"><figure><img src="${shot}" alt="Bild av 3D-vyn"><figcaption>Bild av vyn</figcaption></figure>
        <div class="hint">Inuti Claude får sidan inte kontakta Google. Gör så här:<br>1. Spara bilden.<br>2. Öppna Gemini och ladda upp bilden.<br>3. Klistra in texten nedan och skicka.<br><br>Vill du att det sker med en knapp hela vägen, använd webbversionen av Hemplan.</div></div>
      <label class="f">Text till Gemini<input type="text" id="gmPrompt" value="${esc(pr.prompt || GM_PROMPT)}"></label>
      <div class="row"><button class="btn primary" id="gmSaveShot">Spara bilden</button><button class="btn" id="gmCopy">Kopiera texten</button><a class="btn" href="https://gemini.google.com/app" target="_blank" rel="noopener">Öppna Gemini</a><button class="btn" data-close>Stäng</button></div>`);
    m.querySelector('.card').style.width = 'min(760px, 100%)';
    $('#gmSaveShot', m).addEventListener('click', () => saveBlob(shotName('.jpg'), dataUrlBlob(shot), 'Bilden är sparad.'));
    $('#gmCopy', m).addEventListener('click', () => { const v = $('#gmPrompt', m).value; gmSave({ prompt:v }); try { navigator.clipboard.writeText(v).then(() => toast('Texten är kopierad.'), () => { $('#gmPrompt', m).select(); toast('Markerad. Kopiera med Ctrl+C / ⌘C.'); }); } catch { $('#gmPrompt', m).select(); } });
    return;
  }
  const m = modal(`<b>Gör verklighetstrogen med Gemini</b>
    <div class="gm-imgs"><figure><img src="${shot}" alt="Bild av 3D-vyn"><figcaption>Före</figcaption></figure><figure id="gmOut"><div class="gm-wait">Resultatet visas här</div><figcaption>Efter</figcaption></figure></div>
    <label class="f">Text till Gemini<input type="text" id="gmPrompt" value="${esc(pr.prompt || GM_PROMPT)}"></label>
    <div class="grid2">
      <label class="f">Din Gemini API-nyckel<input type="password" id="gmKey" value="${esc(pr.key || '')}" placeholder="AIza…" autocomplete="off"></label>
      <label class="f">Modell<select id="gmModel">${GEMINI.models.map(([id, n]) => `<option value="${id}" ${id === (pr.model || GEMINI.models[0][0]) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    </div>
    <div class="hint">Nyckeln skapar du gratis med ditt Google-konto i <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>. Den sparas bara i den här webbläsaren och skickas bara till Google. Bilderna räknas mot ditt Gemini-konto och kan kosta pengar beroende på din plan. Gemini märker alla bilder med en osynlig SynthID-vattenstämpel.</div>
    <div class="row"><button class="btn primary" id="gmGo">Skicka till Gemini</button><button class="btn" id="gmSaveOut" hidden>Spara resultatet</button><button class="btn small" id="gmForget" ${pr.key ? '' : 'hidden'}>Glöm nyckeln</button><button class="btn" data-close>Stäng</button></div>
    <div class="status" id="gmSt"></div>`);
  m.querySelector('.card').style.width = 'min(860px, 100%)';
  let result = null;
  $('#gmForget', m).addEventListener('click', e => { gmSave({ key:'' }); $('#gmKey', m).value = ''; e.currentTarget.hidden = true; toast('Nyckeln är borttagen från webbläsaren.'); });
  $('#gmSaveOut', m).addEventListener('click', () => { if (result) saveBlob(shotName(result.startsWith('data:image/png') ? '.png' : '.jpg'), dataUrlBlob(result), 'Bilden är sparad.'); });
  $('#gmGo', m).addEventListener('click', async () => {
    const key = $('#gmKey', m).value.trim(), model = $('#gmModel', m).value, prompt = $('#gmPrompt', m).value.trim() || GM_PROMPT, st = $('#gmSt', m), btn = $('#gmGo', m);
    if (!key){ st.className = 'status err'; st.textContent = 'Skriv in din API-nyckel från Google AI Studio först.'; return; }
    gmSave({ key, model, prompt }); $('#gmForget', m).hidden = false;
    btn.disabled = true; st.className = 'status'; st.textContent = 'Gemini arbetar… det brukar ta 10–40 sekunder.';
    $('#gmOut', m).querySelector('.gm-wait, img')?.replaceWith(Object.assign(document.createElement('div'), { className:'gm-wait', textContent:'Väntar på Gemini…' }));
    try {
      result = await gmCall(key, model, prompt, shot);
      const img = Object.assign(document.createElement('img'), { src:result, alt:'Verklighetstrogen version från Gemini' });
      $('#gmOut', m).querySelector('.gm-wait, img').replaceWith(img);
      $('#gmSaveOut', m).hidden = false; st.textContent = 'Klart.';
    } catch (e) {
      st.className = 'status err';
      st.textContent = /api key|API_KEY|permission|401|403/i.test(e.message) ? 'Nyckeln godtogs inte: ' + e.message : /Failed to fetch|NetworkError|Load failed/i.test(e.message) ? 'Kunde inte nå Gemini. Kontrollera nätverket, eller om något blockerar google.com.' : 'Det gick inte: ' + e.message;
      $('#gmOut', m).querySelector('.gm-wait').textContent = 'Ingen bild';
    } finally { btn.disabled = false; }
  });
}
$('#bRender').addEventListener('click', openRender);
async function saveBlob(fname, blob, okMsg){
  if (AI.downloads){
    try { await AI.downloads.save({ filename:fname, data:blob }); toast(okMsg); return; }
    catch (e) { if (e?.code === 'declined'){ toast('Sparandet avbröts.'); return; } }
  }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast(okMsg); } catch { toast('Bilden kunde inte sparas. Högerklicka på den och välj Spara bild.'); }
}
async function saveFile(fname, data, okMsg){
  if (AI.downloads){
    try { await AI.downloads.save({ filename:fname, data:new Blob([data], { type:'application/json' }) }); toast(okMsg); return; }
    catch (e) { if (e?.code === 'declined'){ toast('Exporten avbröts.'); return; } }
  }
  // fallback: ordinary download (works when the file is opened directly) + copyable text
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type:'application/json' })); a.download = fname; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } catch {}
  const m = modal(`<b>Exportera</b><div class="hint">Om ingen fil laddades ned: kopiera texten nedan och spara den som <code>${esc(fname)}</code>.</div><textarea readonly id="expTa"></textarea><div class="row"><button class="btn primary" id="expCopy">Kopiera</button><button class="btn" data-close>Stäng</button></div>`);
  const ta = $('#expTa', m); ta.value = data;
  $('#expCopy', m).addEventListener('click', () => { navigator.clipboard?.writeText(data).then(() => toast('Kopierat.'), () => { ta.select(); }); });
}
function importData(text){
  let o; try { o = JSON.parse(text); } catch { toast('Filen kunde inte läsas som JSON.'); return; }
  const st = o?.state || o;
  if (!validState(st)){ toast('Det här ser inte ut som en Hemplan-fil.'); return; }
  importDialog(st, o.exported ? Date.parse(o.exported) : (st.meta?.exportedAt || null));
}
function importDialog(st, exportedAt){
  const fm = st.meta || {}, same = fm.id && projects.find(p => p.id === fm.id);
  const cmp = !same ? '' : (fm.rev || 0) > same.rev ? '<b>Filen är nyare</b> än versionen i webbläsaren.' : (fm.rev || 0) < same.rev ? '<b>Filen är äldre</b> än versionen i webbläsaren.' : 'Filen har <b>samma version</b> som den i webbläsaren.';
  const m = modal(`<b>Importera ${esc(st.name || 'projekt')}</b>
    <div class="hint">I filen: ${fm.rev ? `version ${fm.rev}, ändrad ${fmtTime(fm.modified)}` : 'ingen versionsinformation (exporterad från en äldre version av appen)'}${exportedAt ? `, exporterad ${fmtTime(exportedAt)}` : ''}.</div>
    ${same ? `<div class="hint">I webbläsaren: “${esc(same.name)}”, version ${same.rev}, ändrad ${fmtTime(same.modified)}. ${cmp}</div>` : ''}
    <label class="f inline"><input type="radio" name="impMode" value="new" ${same ? '' : 'checked'}> Importera som nytt projekt</label>
    <label class="f inline"><input type="radio" name="impMode" value="replace" ${same ? 'checked' : ''}> Ersätt projektet</label>
    <select id="impTarget">${[...projects].sort((a, b) => b.modified - a.modified).map(p => `<option value="${p.id}" ${(same ? p.id === same.id : p.id === S.meta.id) ? 'selected' : ''}>${esc(p.name)} · v${p.rev} · ${fmtTime(p.modified)}</option>`).join('')}</select>
    <div class="row"><button class="btn primary" id="impOk">Importera</button><button class="btn" data-close>Avbryt</button></div>`);
  $('#impOk', m).addEventListener('click', async () => {
    const mode = m.querySelector('[name=impMode]:checked').value, target = $('#impTarget', m).value;
    await flushSave();
    const nst = JSON.parse(JSON.stringify(st));
    nst.meta = Object.assign({ created:Date.now(), modified:Date.now(), rev:1 }, fm, { exportedAt:exportedAt || fm.exportedAt || null, exportedRev:fm.rev || null });
    if (mode === 'new'){ nst.meta.id = newPid(); if (projects.some(p => p.name === nst.name)) nst.name += ' (importerad)'; }
    else {
      const old = target === S.meta.id ? S : readProject(target);
      if (old) for (const k of imgKeys(Object.assign({}, old, { meta:{ id:target } })).keys()) idbPut(k, null).catch(() => {});
      nst.meta.id = target;
    }
    delete nst.meta.legacyImages;
    m.remove(); useState(nst); lastSig = contentSig(); await persist();
    toast((mode === 'new' ? 'Importerad som nytt projekt: ' : 'Ersatt: ') + (S.name || 'projekt'));
  });
}
$('#bExport').addEventListener('click', exportFile);
$('#bImport').addEventListener('click', () => {
  const m = modal(`<b>Importera</b><div class="hint">Välj en <code>.hemplan.json</code>-fil, eller klistra in innehållet.</div><div class="row"><button class="btn primary" id="impFile">Välj fil…</button></div><textarea id="impTa" placeholder="Klistra in exporterad text här"></textarea><div class="row"><button class="btn" id="impGo">Importera text</button><button class="btn" data-close>Avbryt</button></div>`);
  $('#impFile', m).addEventListener('click', () => { $('#fImport').click(); m.remove(); });
  $('#impGo', m).addEventListener('click', () => { const v = $('#impTa', m).value.trim(); if (v){ importData(v); m.remove(); } });
});
$('#fImport').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) importData(await f.text()); });
$('#bNew').addEventListener('click', openProjects);
$('#bUndo').addEventListener('click', undo); $('#bRedo').addEventListener('click', redo);

/* ============================== sharing ============================== */
let DB = null;
async function getDB(){ if (DB) return DB; if (!window.claude?.use) return null; DB = await window.claude.use('db').catch(() => null); return DB; }
const withTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('Tog för lång tid')), ms))]);
async function pack(obj){
  const txt = JSON.stringify(obj);
  if (window.CompressionStream){
    const buf = new Uint8Array(await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return { enc:'gz64', z:btoa(bin) };
  }
  return { enc:'json', z:txt };
}
async function unpack(d){
  if (d.enc === 'gz64'){ const bin = atob(d.z), u = Uint8Array.from(bin, c => c.charCodeAt(0)); return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); }
  return JSON.parse(d.z);
}
function shareSnapshot(){ const o = JSON.parse(serialize(false)); delete o.underlay; (o.floors || []).forEach(f => { f.underlay = null; }); delete o.library; delete o.shareId; delete o.meta; o.views = []; return o; }
const shareLink = id => APP_URL + '#hem-' + id;
function openShare(){
  const m = modal(`<b>Dela din möblerade lägenhet</b>
    <div class="hint">Länken visar en kopia av lägenheten som den ser ut när du trycker på knappen: väggar, färger, dörrar och möbler, men inte planritningsbilden. Den som öppnar länken kan gå runt och prova att flytta saker, men ditt original ändras inte.</div>
    <div class="row" id="shRow" ${S.shareId ? '' : 'hidden'}><input type="text" id="shLink" readonly value="${S.shareId ? esc(shareLink(S.shareId)) : ''}" style="flex:1"><button class="btn" id="shCopy">Kopiera</button></div>
    <div class="status" id="shStatus">${S.shareId ? 'Länken visar versionen från när du senast uppdaterade den.' : ''}</div>
    <div class="row"><button class="btn primary" id="shGo">${S.shareId ? 'Uppdatera med nuvarande version' : 'Skapa länk'}</button><button class="btn danger" id="shStop" ${S.shareId ? '' : 'hidden'}>Sluta dela</button><button class="btn" data-close>Stäng</button></div>
    <div class="hint"><b>Mottagaren behöver tillgång till appen.</b> Öppna sidans Dela-meny i Claude (Share) och bjud in personen eller slå på länkdelning. Mottagaren behöver vara inloggad på claude.ai.</div>`);
  const st = $('#shStatus', m);
  const showLink = () => { $('#shRow', m).hidden = false; $('#shLink', m).value = shareLink(S.shareId); $('#shStop', m).hidden = false; $('#shGo', m).textContent = 'Uppdatera med nuvarande version'; };
  $('#shCopy', m).addEventListener('click', () => { const v = $('#shLink', m).value; const done = () => toast('Länken är kopierad.'); try { navigator.clipboard.writeText(v).then(done, () => { $('#shLink', m).select(); st.textContent = 'Markerad. Kopiera med Ctrl+C / ⌘C.'; }); } catch { $('#shLink', m).select(); } });
  $('#shGo', m).addEventListener('click', async () => {
    st.className = 'status'; st.textContent = 'Sparar…';
    const db = await getDB();
    if (!db){ st.className = 'status err'; st.textContent = 'Delning fungerar bara när sidan är öppen i Claude och du är inloggad.'; return; }
    try {
      const id = S.shareId || (uid() + uid()), payload = await pack(shareSnapshot());
      if (payload.z.length > 240000){ st.className = 'status err'; st.textContent = 'Lägenheten är för stor för att delas som länk. Använd Exportera i stället.'; return; }
      await withTimeout(db.doc('shares/' + id).set({ v:1, name:String(S.name || 'Lägenhet').slice(0, 80), updated:Date.now(), ...payload }), 15000);
      S.shareId = id; scheduleSave(); showLink(); st.textContent = 'Klart. Kopiera länken och skicka den.';
    } catch (e) { st.className = 'status err'; st.textContent = (e?.code === 'permission_denied' || /permission|denied|not_granted/i.test(e?.code || e?.message || '')) ? 'Du har inte behörighet att dela från den här kopian av appen.' : 'Det gick inte att spara: ' + (e?.message || e); }
  });
  $('#shStop', m).addEventListener('click', e => confirmBtn(e.currentTarget, 'Ja, sluta dela', async () => {
    const db = await getDB(); if (!db || !S.shareId) return;
    try { await db.doc('shares/' + S.shareId).delete(); } catch {}
    S.shareId = null; scheduleSave(); m.remove(); toast('Länken fungerar inte längre.');
  }));
}
$('#bShare').addEventListener('click', openShare);

function banner(text, actions = []){
  const b = $('#shareBanner');
  if (!text){ b.hidden = true; b.innerHTML = ''; return; }
  b.hidden = false;
  b.innerHTML = `<span>${text}</span>` + actions.map(([id, label, cls]) => `<button class="btn small ${cls || ''}" data-ban="${id}">${label}</button>`).join('');
}
$('#shareBanner').addEventListener('click', e => {
  const b = e.target.closest('[data-ban]'); if (!b) return;
  if (b.dataset.ban === 'mine') leaveShared();
  if (b.dataset.ban === 'copy'){
    sharedMode = null; S.name = (S.name || 'Lägenhet') + ' (kopia)'; delete S.shareId; S.meta = { id:newPid(), created:Date.now(), modified:Date.now(), rev:1 }; $('#projName').value = S.name;
    try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; }
    lastSig = contentSig(); persist(); banner(''); toast('Sparad som ett nytt projekt i den här webbläsaren.');
  }
});
function leaveShared(){
  sharedMode = null; banner('');
  try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; }
  loadIndex(); const id = (() => { try { return localStorage.getItem(CUR_KEY); } catch { return null; } })();
  const st = (id && readProject(id)) || (projects[0] && readProject(projects[0].id));
  if (st) useState(st); else newProject(true);
}
async function checkHash(){
  const m = location.hash.match(/^#hem-([a-z0-9]{4,40})$/i);
  if (!m){ if (sharedMode) leaveShared(); return; }
  if (sharedMode?.id === m[1]) return;
  banner('Hämtar den delade lägenheten…');
  const db = await getDB();
  if (!db){ banner('Den delade lägenheten kunde inte hämtas. Öppna länken i Claude och se till att du är inloggad.', [['mine', 'Visa min egen lägenhet']]); return; }
  try {
    const snap = await withTimeout(db.doc('shares/' + m[1]).get(), 12000);
    if (!snap.exists){ banner('Den här länken delas inte längre.', [['mine', 'Visa min egen lägenhet']]); return; }
    const st = await unpack(snap.data());
    if (!validState(st)) throw new Error('ogiltigt innehåll');
    clearTimeout(saveTimer);
    sharedMode = { id:m[1] }; S = normalizeState(st); sel = null; undoStack.length = 0; redoStack.length = 0; afterLoad(true);
    banner(`Du tittar på <b>${esc(S.name || 'en lägenhet')}</b> som någon har delat med dig. Gå runt och prova fritt, dina ändringar sparas inte.`, [['copy', 'Spara som min egen'], ['mine', 'Visa min egen lägenhet']]);
  } catch (e) { banner('Den delade lägenheten kunde inte öppnas: ' + esc(e?.message || e), [['mine', 'Visa min egen lägenhet']]); }
}
window.addEventListener('hashchange', checkHash);

/*@SLOT:JS*/
/* ============================== boot ============================== */
function afterLoad(fit){
  rebuildAll(); syncSettingsUI(); renderTools(); renderLibrary(); renderInspector(); renderSwatches(); syncSunUI(); updUndo(); renderViews(); renderFloorUI(); runHooks('afterLoad'); applyCollapse($('#left')); projMeta();
  if (fit) fitPlan();
}
let last = performance.now();
function loop(t){
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - last)/1000); last = t;
  stepAnims(dt);
  if (sunPlaying){ S.sun.time += dt*1.2; if (S.sun.time >= 24){ S.sun.time = 24; sunPlaying = false; $('#sunPlay').textContent = '▶'; scheduleSave(); } updateSun(); }
  if (ok3d) runHooks('preframe', dt);
  if (view !== 'plan' && ok3d){ if (view === 'walk') stepWalk(dt); else stepOrbit(); renderer.render(scene, cam); }
  runHooks('frame', dt);
  if (planDirty && view === 'plan') drawPlan();
}
function start(snapshot){
  init3D();
  let loaded = null;
  if (snapshot && validState(snapshot)) loaded = snapshot;
  loadIndex();
  if (!loaded){ try { const id = localStorage.getItem(CUR_KEY); if (id) loaded = readProject(id); } catch {} }
  if (!loaded && projects[0]) loaded = readProject(projects[0].id);
  if (!loaded && !projects.length){
    // first start with projects: move a plan saved by the earlier one-plan version into a project
    try { const raw = localStorage.getItem(STORE_KEY); if (raw){ const o = JSON.parse(raw); if (validState(o)){ loaded = o; o.meta = { id:newPid(), created:Date.now(), modified:Date.now(), rev:1, legacyImages:true }; } } } catch {}
  }
  useState(loaded || defaultState(), false);
  persist();
  requestAnimationFrame(() => { fitPlan(); requestAnimationFrame(loop); });
  if (!ok3d){ $('#v3d').disabled = true; $('#vWalk').disabled = true; }
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { reqPlan(); setSky(); });
  new MutationObserver(() => { reqPlan(); setSky(); }).observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] });
  window.claude?.hot?.snapshot?.(() => ({ state: JSON.parse(serialize(true)) }));
  setTimeout(initAI, 0);
  setTimeout(loadShared, 0);
  if (/^#hem-/i.test(location.hash)) checkHash();
}
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(d => start(d?.state)); else start(hot?.data?.state);
})();
