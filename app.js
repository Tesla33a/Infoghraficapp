const $ = id => document.getElementById(id);
const c = $('c'), x = c.getContext('2d');
const KEY = 'mirsam';
const blank = () => ({title: 'عنوان المشهد', items: ['العنصر الأول', 'العنصر الثاني', 'العنصر الثالث'], template: 'list', duration: 5});
let P = {size: '1080x1920', colors: {bg: '#0f2a38', fg: '#ffffff', ac: '#f2b134'}, scenes: [blank()]};
let cur = 0, bgImg = null, family = 'Cairo', busy = false;

const hex = v => /^#[0-9a-f]{6}$/i.test(v);
function clean(d) {
  if (!d || !Array.isArray(d.scenes) || !d.scenes.length) throw Error('لا توجد مشاهد في الرد');
  const colors = {...P.colors};
  for (const k in colors) if (hex(d.colors?.[k])) colors[k] = d.colors[k];
  return {
    size: ['1080x1920', '1080x1080', '1920x1080'].includes(d.size) ? d.size : P.size,
    colors,
    scenes: d.scenes.map(s => ({
      title: String(s.title ?? ''),
      items: (Array.isArray(s.items) ? s.items : []).slice(0, 6).map(String),
      template: ['list', 'steps', 'compare', 'timeline', 'stats'].includes(s.template) ? s.template : 'list',
      duration: Math.min(30, Math.max(2, +s.duration || 5))
    }))
  };
}

function lines(text, width) {
  const out = [''];
  for (const w of text.split(/\s+/)) {
    const t = (out.at(-1) + ' ' + w).trim();
    if (x.measureText(t).width > width && out.at(-1)) out.push(w); else out[out.length - 1] = t;
  }
  return out;
}
function write(text, cx, cy, width, height, size, color, weight = 500) {
  let l;
  do { x.font = `${weight} ${size}px "${family}", Tahoma`; l = lines(text, width); size -= 2; }
  while (size > 16 && (l.length * size * 1.6 > height || l.some(s => x.measureText(s).width > width)));
  x.fillStyle = color;
  l.forEach((s, i) => x.fillText(s, cx, cy + (i - (l.length - 1) / 2) * size * 1.6));
}
const box = (a, b, w, h, color) => { x.fillStyle = color; x.beginPath(); x.roundRect(a, b, w, h, 24); x.fill(); };
const ease = v => 1 - (1 - Math.min(1, Math.max(0, v))) ** 3;

function draw(i = cur, t = 99) {
  const s = P.scenes[i], {bg, fg, ac} = P.colors;
  const [W, H] = P.size.split('x').map(Number);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  x.globalAlpha = 1; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  if (bgImg) {
    const k = Math.max(W / bgImg.width, H / bgImg.height);
    x.drawImage(bgImg, (W - bgImg.width * k) / 2, (H - bgImg.height * k) / 2, bgImg.width * k, bgImg.height * k);
    x.globalAlpha = .7; x.fillRect(0, 0, W, H);
  }
  x.globalAlpha = ease(t / .6);
  write(s.title, W / 2, H * .13, W * .86, H * .16, 76, fg, 800);
  box(W / 2 - 80, H * .23, 160, 10, ac);
  const n = s.items.length, two = s.template === 'compare' || s.template === 'stats';
  const cols = two && n > 1 ? 2 : 1, rows = Math.ceil(n / cols) || 1;
  const top = H * .28, rh = H * .66 / rows, cw = W * .86 / cols;
  s.items.forEach((item, j) => {
    const p = ease((t - .5 - j * .45) / .6);
    const col = j % cols, row = Math.floor(j / cols);
    const left = W * .93 - (col + 1) * cw, y = top + row * rh;
    const mid = y + rh / 2, h = rh - 24;
    x.save(); x.globalAlpha = p; x.translate(0, (1 - p) * 60);
    if (s.template === 'timeline' || s.template === 'steps') {
      const r = Math.min(42, h / 3), dot = W * .93 - r;
      if (s.template === 'timeline') box(dot - 4, y, 8, rh, ac);
      x.fillStyle = ac; x.beginPath(); x.arc(dot, mid, r, 0, 7); x.fill();
      if (s.template === 'steps') write(String(j + 1), dot, mid, r * 2, r * 2, r, bg, 800);
      write(item, W * .47 - r, mid, W * .78 - r * 2, h, 52, fg);
    } else {
      box(left + 10, y + 12, cw - 20, h, ac + '26');
      if (s.template === 'stats') {
        const [num, label = ''] = item.split('|');
        write(num.trim(), left + cw / 2, y + rh * .38, cw - 60, h * .45, 96, ac, 800);
        write(label.trim(), left + cw / 2, y + rh * .72, cw - 60, h * .35, 42, fg);
      } else {
        box(left + cw - 22, y + 12, 12, h, ac);
        write(item, left + cw / 2, mid, cw - 80, h, 52, fg);
      }
    }
    x.restore();
  });
}

function show() {
  const s = P.scenes[cur];
  $('scene').replaceChildren(...P.scenes.map((_, i) => new Option(i + 1, i)));
  $('scene').value = cur; $('tpl').value = s.template; $('dur').value = s.duration;
  $('title').value = s.title; $('items').value = s.items.join('\n');
  $('size').value = P.size;
  for (const k of ['bg', 'fg', 'ac']) $(k).value = P.colors[k];
  draw(); store();
}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch {} };
const say = m => $('msg').textContent = m;

$('copy').onclick = async () => {
  const text = `صمم إنفوغرافيك عربياً (فصحى) عن: ${$('idea').value || 'اكتب الموضوع هنا'}
أرجع JSON فقط دون أي شرح، بهذا الشكل:
{"size":"${P.size}","colors":{"bg":"#0f2a38","fg":"#ffffff","ac":"#f2b134"},"scenes":[{"title":"...","template":"list","duration":6,"items":["..."]}]}
القوالب: list, steps, compare, timeline, stats. في stats يكون العنصر "الرقم | الوصف". من 3 إلى 5 مشاهد، ومن 2 إلى 4 عناصر قصيرة في كل مشهد. لا تخترع إحصائيات أو أحاديث.`;
  $('prompt').value = text; $('prompt').hidden = false;
  try { await navigator.clipboard.writeText(text); say('نُسخ البرومبت. الصقه في أي مساعد.'); }
  catch { $('prompt').select(); say('حدد البرومبت وانسخه يدوياً.'); }
};
$('apply').onclick = () => {
  const raw = $('json').value;
  try {
    P = clean(JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)));
    cur = 0; show(); say('تم إنشاء التصميم.');
  } catch {
    say('الرد غير صالح. اطلب من المساعد: "أعد الرد بصيغة JSON صحيحة فقط، دون أي شرح".');
  }
};
$('scene').onchange = e => { cur = +e.target.value; show(); };
$('add').onclick = () => { P.scenes.push(blank()); cur = P.scenes.length - 1; show(); };
$('del').onclick = () => { if (P.scenes.length > 1) { P.scenes.splice(cur, 1); cur = 0; show(); } };
const edit = () => {
  Object.assign(P.scenes[cur], {title: $('title').value, template: $('tpl').value,
    duration: Math.min(30, Math.max(2, +$('dur').value || 5)),
    items: $('items').value.split('\n').filter(l => l.trim()).slice(0, 6)});
  P.size = $('size').value;
  for (const k of ['bg', 'fg', 'ac']) P.colors[k] = $(k).value;
  draw(); store();
};
for (const id of ['title', 'items', 'tpl', 'dur', 'size', 'bg', 'fg', 'ac']) $(id).oninput = edit;

$('img').onchange = async e => { if (e.target.files[0]) { bgImg = await createImageBitmap(e.target.files[0]); draw(); } };
$('font').onchange = async e => {
  if (!e.target.files[0]) return;
  try {
    const f = new FontFace('user', await e.target.files[0].arrayBuffer());
    document.fonts.add(await f.load()); family = 'user'; draw();
  } catch { say('تعذر تحميل الخط. جرّب ملف TTF أو OTF.'); }
};

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const image = ext => { if (busy) return; draw(); c.toBlob(b => download(b, `design.${ext}`), ext === 'png' ? 'image/png' : 'image/jpeg', .95); };
$('png').onclick = () => image('png');
$('jpg').onclick = () => image('jpg');

function tick(audio, out) {
  const o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime;
  o.frequency.value = 520; g.gain.setValueAtTime(.08, now); g.gain.exponentialRampToValueAtTime(.001, now + .2);
  o.connect(g); g.connect(out); g.connect(audio.destination); o.start(now); o.stop(now + .2);
}
function animate(onScene) {
  return new Promise(done => {
    let i = 0, start = performance.now(), last = -1;
    (function frame(now) {
      let t = Math.max(0, (now - start) / 1000);
      if (t >= P.scenes[i].duration) { i++; start = now; t = 0; }
      if (i >= P.scenes.length) return done();
      if (i !== last) { last = i; onScene?.(); }
      draw(i, t); requestAnimationFrame(frame);
    })(start);
  });
}
async function run(record) {
  if (busy) return;
  busy = true; document.querySelectorAll('button,input,select,textarea').forEach(e => e.disabled = true);
  let audio, rec;
  try {
    await document.fonts.ready;
    const chunks = [];
    let out;
    if (record) {
      draw(0, 0);
      const stream = c.captureStream(30);
      if ($('sfx').checked) {
        audio = new AudioContext(); out = audio.createMediaStreamDestination();
        stream.addTrack(out.stream.getAudioTracks()[0]);
      }
      const type = ['video/mp4;codecs=avc1.42E028', 'video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
      rec = new MediaRecorder(stream, {mimeType: type, videoBitsPerSecond: 8e6});
      rec.ondataavailable = e => chunks.push(e.data);
      rec.start();
      say('جارٍ التسجيل. أبقِ هذه الصفحة مفتوحة أمامك.');
    }
    await animate(out && (() => tick(audio, out)));
    if (rec) {
      await new Promise(r => { rec.onstop = r; rec.stop(); });
      const ext = rec.mimeType.includes('mp4') ? 'mp4' : 'webm';
      download(new Blob(chunks, {type: rec.mimeType}), `video.${ext}`);
      say(`تم تنزيل الفيديو بصيغة ${ext.toUpperCase()}.`);
    }
  } catch { say('تعذر تسجيل الفيديو في هذا المتصفح. جرّب Chrome محدثاً.'); }
  finally {
    audio?.close(); busy = false;
    document.querySelectorAll('button,input,select,textarea').forEach(e => e.disabled = false);
    draw();
  }
}
$('vid').onclick = () => run(true);
$('play').onclick = () => run(false);
$('save').onclick = () => download(new Blob([JSON.stringify(P)], {type: 'application/json'}), 'project.json');
$('load').onchange = async e => {
  try { P = clean(JSON.parse(await e.target.files[0].text())); cur = 0; show(); }
  catch { say('ملف المشروع غير صالح.'); }
};

try { P = clean(JSON.parse(localStorage.getItem(KEY))); } catch {}
show();
document.fonts.load('800 60px Cairo', 'عربي').then(() => draw(), () => {});
