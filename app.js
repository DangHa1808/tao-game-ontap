/* ===== CẤU HÌNH =====
   Key được nạp từ config.js (xem README.md). KHÔNG ghi key trực tiếp vào file này. */
const GEMINI_KEY = String(window.EDUGAME_KEY || '').trim();
console.info('[EduGame] Key đã nạp:', GEMINI_KEY ? GEMINI_KEY.length + ' ký tự' : 'TRỐNG - kiểm tra file config.js');
// Danh sách model, thử lần lượt từ trên xuống. Chỉ cần sửa danh sách này để đổi thứ tự ưu tiên.
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.0-flash'];
// true: sau các model ở trên, trang còn thử thêm mọi model khác khả dụng với key; false: chỉ thử đúng các model ở trên
const TRY_OTHER_MODELS = true;

/* =====================================================================
   EduGame Studio v2
   PHẦN A: Engine trò chơi (chạy trong khung chơi thử và được nhúng nguyên
           văn vào file HTML xuất cho học sinh, nên hai bên luôn giống nhau)
   PHẦN B: Gemini + bóc tách đề cương (AI hoặc quy tắc)
   PHẦN C: Trình chỉnh sửa, chơi thử, xuất file
   ===================================================================== */

/* ---------- A1: giao diện game (chạy offline, không cần mạng) ---------- */
const GAME_CSS = `
*{box-sizing:border-box}body{margin:0;color:#0f172a;font:16px/1.55 system-ui,"Segoe UI",Roboto,sans-serif;min-height:100vh;background:linear-gradient(135deg,#eef2ff,#e0f2fe 50%,#f0fdf4)}
.wrap{max-width:760px;margin:0 auto;padding:16px}h1{margin:8px 0 2px;color:#312e81;font-size:1.7rem}.sub{margin:0 0 14px;color:#475569}
.card{background:#fff;border:2px solid #c7d2fe;border-radius:16px;padding:18px;margin-bottom:14px;box-shadow:0 10px 24px -8px rgba(49,46,129,.15)}
.c{text-align:center}.row{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.c .row{justify-content:center}
.btn{font:inherit;font-weight:800;padding:11px 20px;border:0;border-radius:12px;color:#fff;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.btn:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.2)}.b1{background:#4f46e5}.b2{background:#0891b2}.b3{background:#059669}.b4{background:#64748b}
.mini{font:inherit;border:0;background:#eef2ff;border-radius:10px;padding:6px 10px;cursor:pointer}
:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}
input,textarea,select{font:inherit;padding:9px 10px;border:2px solid #c7d2fe;border-radius:10px;background:#fff;color:inherit;max-width:100%}
input.ans,textarea{width:100%}textarea{min-height:120px;resize:vertical}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
.rd{text-align:left;font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:4px;margin:0}.rd:hover{border-color:#4f46e5}.rd .ic{font-size:1.8rem}.rd small{color:#475569}.rd em{font-size:.8rem;color:#4f46e5;font-style:normal}
.hud{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:800;margin-bottom:8px}
.bar{height:10px;background:#dbe4f5;border-radius:10px;overflow:hidden;margin-bottom:14px}.bar i{display:block;height:100%;background:#10b981}
.tag{display:inline-block;background:#eef2ff;color:#4338ca;border-radius:8px;padding:2px 10px;font-weight:800;font-size:.85rem;margin-bottom:8px}
.ins{color:#475569;margin:4px 0 12px}.qt{font-size:1.15rem;font-weight:700;margin:6px 0 14px}
.opt{display:block;width:100%;text-align:left;font:inherit;padding:12px 14px;margin-bottom:8px;border:2px solid #cbd5e1;border-radius:12px;background:#fff;cursor:pointer;color:inherit}
.opt:hover:not(:disabled){border-color:#4f46e5;background:#eef2ff}.opt.ok,.okc{border-color:#10b981!important;background:#d1fae5!important}.opt.no,.noc{border-color:#f43f5e!important;background:#ffe4e6!important}
.tr{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:8px 0;border-bottom:1px dashed #dbe4f5}.tr>span{flex:1 1 200px;font-weight:600}
em.w{font-style:normal;color:#be123c;font-weight:700;font-size:.9rem}
.seg{line-height:2.4}.seg select{margin:0 4px}
sub,sup{font-size:72%;line-height:0}
.fb{margin:14px 0 4px;padding:12px 14px;border-radius:12px}.fb.ok{background:#d1fae5}.fb.no{background:#ffe4e6}.fb p{margin:4px 0}.ex{color:#334155}
.big{font-size:3rem}.stars{color:#f59e0b;font-size:2rem;letter-spacing:4px}table{margin:10px auto;border-collapse:collapse;text-align:left}td{padding:4px 12px;border-bottom:1px solid #e2e8f0}
.fc{display:flex;flex-direction:column;justify-content:center;align-items:center;width:100%;height:220px;border:0;border-radius:18px;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;font:800 1.9rem/1.3 inherit;cursor:pointer;padding:20px;text-align:center}
.fc.back{background:linear-gradient(135deg,#059669,#10b981)}.fc small{font-size:.8rem;font-weight:400;opacity:.85;margin-top:10px}
@media (prefers-reduced-motion:no-preference){.bar i{transition:width .3s}}
`;

/* ---------- A2: engine (hàm tự chứa, không dùng biến bên ngoài) ---------- */
function runGame(D) {
  const $ = id => document.getElementById(id), app = $('app');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rt = s => esc(s).replace(/&lt;(\/?)(sub|sup|b|i|u|br)\s*\/?&gt;/gi, '<$1$2>').replace(/\n/g, '<br>'); // chỉ cho phép vài thẻ định dạng
  const base = s => String(s).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const exact = s => String(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s'.,]/gu, ' ').replace(/\s+/g, ' ').trim();
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const order = n => { const a = [...Array(n).keys()]; return D.shuffle ? shuf(a) : a; };
  const KEY = 'edugame_' + base(D.title).replace(/ /g, '_');
  let save = { best: 0, name: '' };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  let muted = !D.sound, ac = null, S = null;
  const tone = ok => {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination);
      o.frequency.value = ok ? 660 : 220; g.gain.setValueAtTime(.15, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .25); o.start(); o.stop(ac.currentTime + .25);
    } catch (e) {}
  };
  const fill = s => `<option value="-1">— chọn —</option>` + s;

  /* ----- Trang chủ ----- */
  function home() {
    const tot = D.rounds.reduce((a, r) => a + r.items.length, 0);
    app.innerHTML = `<div class="wrap"><h1>🧪 ${esc(D.title)}</h1><p class="sub">${D.rounds.length} vòng thử thách · ${tot} nhiệm vụ${save.best ? ` · Điểm cao nhất: <b>${save.best}</b>` : ''}</p>
      <div class="card"><label>Tên của em<br><input id="nm" value="${esc(save.name)}" placeholder="Nhập tên..." maxlength="30"></label>
      <div class="row"><button class="btn b1" id="go">🚀 Bắt đầu hành trình</button>${D.vocab.length ? `<button class="btn b2" id="fc">🃏 Thẻ từ vựng (${D.vocab.length})</button>` : ''}</div></div>
      <div class="grid">${D.rounds.map((r, i) => `<button class="card rd" data-i="${i}"><span class="ic">${esc(r.icon)}</span><b>${rt(r.title)}</b><small>${rt(r.desc)}</small><em>${r.items.length} nhiệm vụ · chơi riêng vòng này</em></button>`).join('')}</div></div>`;
    $('go').onclick = () => begin(seq(D.rounds));
    app.querySelectorAll('.rd').forEach(b => b.onclick = () => begin(seq([D.rounds[+b.dataset.i]])));
    if ($('fc')) $('fc').onclick = cards;
  }
  const seq = rs => rs.flatMap(r => (D.shuffle && r.type === 'mcq' ? shuf(r.items) : r.items).map(it => ({ r, it })));

  function cards() {
    let i = 0, flip = false;
    const draw = () => {
      const v = D.vocab[i];
      app.innerHTML = `<div class="wrap"><div class="hud"><span>Thẻ ${i + 1}/${D.vocab.length}</span><button class="mini" id="b">🏠 Trang chủ</button></div>
        <button class="fc ${flip ? 'back' : ''}" id="c">${rt(flip ? v.definition : v.term)}<small>Bấm vào thẻ để lật</small></button>
        <div class="row"><button class="btn b4" id="p">⬅ Trước</button><button class="btn b1" id="n">Sau ➔</button></div></div>`;
      $('c').onclick = () => { flip = !flip; draw(); };
      $('p').onclick = () => { i = (i - 1 + D.vocab.length) % D.vocab.length; flip = false; draw(); };
      $('n').onclick = () => { i = (i + 1) % D.vocab.length; flip = false; draw(); };
      $('b').onclick = home;
    };
    draw();
  }

  /* ----- Luồng chơi ----- */
  function begin(list) {
    const nm = $('nm'); if (nm) { save.name = nm.value.trim(); persist(); }
    S = { seq: list, i: 0, score: 0, streak: 0, max: 0, ok: 0, wrong: [], intro: -1, per: {}, done: false };
    step();
  }
  function step() {
    if (S.i >= S.seq.length) return summary();
    const cur = S.seq[S.i], prev = S.seq[S.i - 1];
    if ((!prev || prev.r !== cur.r) && S.intro !== S.i) {
      S.intro = S.i;
      app.innerHTML = `<div class="wrap"><div class="card c"><div class="big">${esc(cur.r.icon)}</div><h2>${rt(cur.r.title)}</h2><p>${rt(cur.r.desc)}</p><div class="row"><button class="btn b1" id="st">Bắt đầu vòng này</button></div></div></div>`;
      $('st').onclick = step; return;
    }
    S.done = false;
    app.innerHTML = `<div class="wrap"><div class="hud"><button class="mini" id="hm" aria-label="Về trang chủ">🏠</button><span>⭐ <b id="sc">${S.score}</b></span><span>🔥 <b id="sk">${S.streak}</b></span><span>${S.i + 1}/${S.seq.length}</span><button class="mini" id="sn" aria-label="Bật tắt âm thanh">${muted ? '🔇' : '🔊'}</button></div>
      <div class="bar"><i style="width:${S.i / S.seq.length * 100}%"></i></div>
      <div class="card"><span class="tag">${rt(cur.r.title)}</span>${cur.it.title || cur.it.instruction ? `<p class="ins">${cur.it.title ? `<b>${rt(cur.it.title)}</b><br>` : ''}${rt(cur.it.instruction || '')}</p>` : ''}<div id="body"></div><div id="fb"></div></div></div>`;
    $('hm').onclick = () => { if (confirm('Về trang chủ? Kết quả lượt chơi này sẽ không được lưu.')) home(); };
    $('sn').onclick = () => { muted = !muted; $('sn').textContent = muted ? '🔇' : '🔊'; };
    R[cur.r.type](cur.it, $('body'), (ratio, note) => finish(cur, ratio, note));
  }
  function finish(cur, ratio, note) {
    if (S.done) return; S.done = true;
    const simple = cur.r.type === 'mcq' || cur.r.type === 'fill';
    const ok = ratio >= (cur.r.type === 'essay' ? D.pass : 1) - 1e-9;
    const pts = simple ? (ok ? 10 + Math.min(S.streak, 4) * 2 : 0) : Math.round(ratio * 20);
    S.score += pts;
    if (ok) { S.streak++; S.ok++; S.max = Math.max(S.max, S.streak); } else { S.streak = 0; S.wrong.push(cur); }
    const p = S.per[cur.r.title] = S.per[cur.r.title] || { ok: 0, n: 0 }; p.n++; if (ok) p.ok++;
    tone(ok);
    $('sc').textContent = S.score; $('sk').textContent = S.streak;
    const last = S.i + 1 >= S.seq.length;
    $('fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><p><b>${ok ? '🎉 Chính xác!' : '💡 Chưa đạt'} +${pts} điểm</b></p>${note ? `<p>${note}</p>` : ''}${cur.it.explain ? `<p class="ex">${rt(cur.it.explain)}</p>` : ''}</div>
      <div class="row"><button class="btn b3" id="nx">${last ? 'Xem kết quả 🏁' : 'Tiếp tục ➔'}</button></div>`;
    const n = $('nx'); n.onclick = () => { S.i++; step(); }; n.focus();
  }
  function summary() {
    const n = S.seq.length, pct = Math.round(S.ok / n * 100), stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
    save.best = Math.max(save.best, S.score); persist();
    app.innerHTML = `<div class="wrap"><div class="card c"><div class="big">${stars >= 2 ? '🏆' : '🎯'}</div><h2>${esc(save.name || 'Em')} hoàn thành thử thách!</h2><div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <p>Điểm: <b>${S.score}</b> · Đúng ${S.ok}/${n} (${pct}%) · Chuỗi đúng dài nhất: ${S.max}</p>
      <table>${Object.entries(S.per).map(([k, v]) => `<tr><td>${rt(k)}</td><td>${v.ok}/${v.n}</td></tr>`).join('')}</table>
      <div class="row">${S.wrong.length ? `<button class="btn b1" id="rt">🔁 Làm lại ${S.wrong.length} câu chưa đạt</button>` : ''}<button class="btn b4" id="hm">Về trang chủ</button></div></div></div>`;
    if (S.wrong.length) $('rt').onclick = () => begin(S.wrong.slice());
    $('hm').onclick = home;
  }

  /* ----- Các kiểu vòng chơi ----- */
  const qt = it => `<p class="qt">${rt(it.q)}</p>`;
  const R = {
    mcq(it, box, done) {
      box.innerHTML = qt(it) + order(it.options.length).map((o, k) => `<button class="opt" data-o="${o}">${'ABCD'[k]}. ${rt(it.options[o])}</button>`).join('');
      box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
        const o = +b.dataset.o;
        box.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (+x.dataset.o === it.answer) x.classList.add('ok'); });
        if (o !== it.answer) b.classList.add('no');
        done(o === it.answer ? 1 : 0);
      });
    },
    fill(it, box, done) {
      box.innerHTML = qt(it) + '<input class="ans" id="in" autocomplete="off" placeholder="Nhập đáp án..."><div class="row"><button class="btn b1" id="ck">Kiểm tra</button></div>';
      const inp = $('in'), go = () => {
        if (!inp.value.trim()) return;
        inp.disabled = true; $('ck').remove();
        const ok = it.answers.some(a => exact(a) === exact(inp.value));
        inp.classList.add(ok ? 'okc' : 'noc'); done(ok ? 1 : 0, ok ? '' : 'Đáp án đúng: <b>' + esc(it.answers[0]) + '</b>');
      };
      $('ck').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); }; inp.focus();
    },
    essay(it, box, done) {
      box.innerHTML = qt(it) + '<textarea id="in" placeholder="Em hãy trình bày câu trả lời..."></textarea><div class="row"><button class="btn b1" id="ck">Nộp bài</button></div>';
      $('ck').onclick = () => {
        const v = $('in').value; if (!v.trim()) return;
        $('in').disabled = true; $('ck').remove();
        const tok = base(v).split(' '), ks = it.keywords;
        // một ý được tính đúng khi các từ của nó cùng xuất hiện gần nhau (không cần liền kề, không cần đúng thứ tự)
        const has = x => { const w = base(x).split(' ').filter(Boolean); if (!w.length) return false; const L = w.length + 2; for (let i = 0; i < tok.length; i++) { const win = tok.slice(i, i + L); if (w.every(y => win.includes(y))) return true; } return false; };
        const hit = ks.filter(k => k.split('|').some(has));
        const miss = ks.filter(k => !hit.includes(k)).map(k => k.split('|')[0]);
        done(ks.length ? hit.length / ks.length : 0, `Em nêu đúng ${hit.length}/${ks.length} ý.` + (miss.length ? `<br>Còn thiếu: ${esc(miss.join(', '))}.` : '') + (it.sample ? `<br><b>Đáp án mẫu:</b> ${rt(it.sample)}` : ''));
      };
    },
    table(it, box, done) {
      box.innerHTML = it.rows.map((row, i) => `<div class="tr"><span>${rt(row.label)}</span><select data-i="${i}">${fill(it.columns.map((c, k) => `<option value="${k}">${esc(c)}</option>`).join(''))}</select><em class="w"></em></div>`).join('') + '<div class="row"><button class="btn b1" id="ck">Kiểm tra</button></div>';
      $('ck').onclick = () => {
        let ok = 0;
        box.querySelectorAll('select').forEach(s => {
          const row = it.rows[+s.dataset.i], good = +s.value === row.answer;
          s.disabled = true; s.classList.add(good ? 'okc' : 'noc');
          if (good) ok++; else s.nextElementSibling.textContent = '→ ' + it.columns[row.answer];
        });
        $('ck').remove(); done(ok / it.rows.length, `Đúng ${ok}/${it.rows.length} dòng.`);
      };
    },
    blanks(it, box, done) {
      const bl = []; 
      const html = it.segments.map(s => {
        if (typeof s === 'string') return rt(s);
        bl.push(s);
        return `<select data-b="${bl.length - 1}">${fill(order(s.options.length).map(o => `<option value="${o}">${esc(s.options[o])}</option>`).join(''))}</select><em class="w"></em>`;
      }).join('');
      box.innerHTML = `<div class="seg">${html}</div><div class="row"><button class="btn b1" id="ck">Kiểm tra</button></div>`;
      $('ck').onclick = () => {
        let ok = 0;
        box.querySelectorAll('select').forEach(s => {
          const b = bl[+s.dataset.b], good = +s.value === b.answer;
          s.disabled = true; s.classList.add(good ? 'okc' : 'noc');
          if (good) ok++; else s.nextElementSibling.textContent = '→ ' + b.options[b.answer];
        });
        $('ck').remove(); done(ok / bl.length, `Đúng ${ok}/${bl.length} chỗ trống.`);
      };
    }
  };
  home();
}

function buildGameHTML(d) {
  const json = JSON.stringify(d).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
  return '<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    escapeHtml(d.title) + '</title><style>' + GAME_CSS + '</style></head><body><div id="app"></div><script>(' +
    runGame.toString() + ')(' + json + ');<\/script></body></html>';
}

/* =====================================================================
   PHẦN B: ĐỌC FILE, GỌI GEMINI, CHUẨN HÓA DỮ LIỆU
   ===================================================================== */
const $ = id => document.getElementById(id);
function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

let spec = { title: '', rounds: [], vocab: [] };   // dữ liệu game đang soạn
let gameData = { questions: [], vocab: [] };        // dùng cho bộ bóc tách theo quy tắc
const pdfs = [];                                    // PDF gửi thẳng cho Gemini (đọc được màu đỏ, công thức)
const setStatus = (m, bad) => document.querySelectorAll('.ai-status').forEach(s => { s.textContent = m; s.style.color = bad ? 'var(--danger)' : 'var(--text-muted)'; });

/* ---------- Đọc file ---------- */
async function readDocx(buf) {   // đáp án in đậm / gạch chân được đổi thành dấu *
  const r = await mammoth.convertToHtml({ arrayBuffer: buf }, { styleMap: ['u => u'] });
  const doc = new DOMParser().parseFromString(r.value, 'text/html');
  return [...doc.body.querySelectorAll('p,li,h1,h2,h3,h4')].map(el => {
    const t = el.textContent.trim();
    if (!t) return '';
    if (/^H\d$/.test(el.tagName)) return '# ' + t;
    return /^[A-D][.)]\s/.test(t) && el.querySelector('strong,b,u') ? '*' + t : t;
  }).join('\n');
}
function toB64(buf) {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
async function handleFiles(files) {
  const names = [];
  for (const f of files) {
    const ext = f.name.split('.').pop().toLowerCase();
    try {
      const buf = await f.arrayBuffer();
      if (ext === 'pdf') {
        pdfs.push({ name: f.name, b64: toB64(buf) });
      } else if (ext === 'docx') $('raw-text').value += '\n' + await readDocx(buf);
      else if (ext === 'txt' || ext === 'md') $('raw-text').value += '\n' + new TextDecoder().decode(buf);
      else throw new Error('Chỉ hỗ trợ .pdf, .docx, .txt, .md (file .doc hãy lưu lại thành .docx hoặc .pdf).');
      names.push(f.name);
    } catch (err) { alert(`Lỗi đọc "${f.name}": ${err.message}`); }
  }
  if (names.length) {
    $('file-name-display').textContent = '✅ Đã tải: ' + names.join(', ');
    setStatus('Đã nhận file. Bấm "Tạo Game Ôn tập" để bắt đầu.');
  }
}

/* ---------- Chuẩn hóa dữ liệu (từ AI hoặc từ bộ bóc tách) ---------- */
const ICONS = { mcq: '🎯', table: '🧪', blanks: '⚖️', fill: '✏️', essay: '📐' };
function normalizeSpec(r) {
  const S = v => (v == null ? '' : String(v)), A = v => (Array.isArray(v) ? v : []);
  const out = { title: S(r.title).trim() || 'Trò chơi ôn tập', rounds: [], vocab: A(r.vocab).map(v => ({ term: S(v.term).trim(), definition: S(v.definition).trim() })).filter(v => v.term && v.definition) };
  for (const rd of A(r.rounds)) {
    let type = S(rd.type); if (type === 'classify') type = 'table';
    if (!ICONS[type]) continue;
    const R = { type, title: S(rd.title).trim() || 'Vòng ' + (out.rounds.length + 1), desc: S(rd.desc), icon: S(rd.icon) || ICONS[type], items: [] };
    if (type === 'table') {
      // chấp nhận cả dạng gốc từ AI (columns/rows nằm ở cấp vòng) lẫn dạng đã chuẩn hóa (nằm trong items)
      for (const t of rd.columns ? [rd] : A(rd.items)) {
        const cols = A(t.columns).map(S).filter(Boolean);
        const rows = A(t.rows).map(x => ({ label: S(x.label), answer: +x.answer })).filter(x => x.label && x.answer >= 0 && x.answer < cols.length);
        if (cols.length >= 2 && rows.length) R.items.push({ instruction: S(t.instruction), columns: cols, rows, explain: S(t.explain) });
      }
    } else for (const it of A(rd.items)) {
      const q = S(it.q).trim(), explain = S(it.explain);
      if (type === 'mcq') {
        const raw = A(it.options).map(S), keep = raw.map((o, i) => (o.trim() ? i : -1)).filter(i => i >= 0), ans = keep.indexOf(+it.answer);
        if (q && keep.length >= 2 && ans >= 0) R.items.push({ q, options: keep.map(i => raw[i]).slice(0, 6), answer: ans, explain });
      } else if (type === 'fill') {
        const answers = A(it.answers).map(S).filter(a => a.trim());
        if (q && answers.length) R.items.push({ q, answers, explain });
      } else if (type === 'essay') {
        const kw = A(it.keywords).map(S).filter(k => k.trim());
        if (q) R.items.push({ q, sample: S(it.sample), keywords: kw.length ? kw : autoKeywords(S(it.sample)), explain });
      } else if (type === 'blanks') {
        const segs = A(it.segments).map(s => (typeof s === 'string' ? s : { options: A(s.options).map(S), answer: +s.answer })).filter(s => typeof s === 'string' || (s.options.length >= 2 && s.answer >= 0 && s.answer < s.options.length));
        if (segs.some(s => typeof s !== 'string')) R.items.push({ title: S(it.title), instruction: S(it.instruction), segments: segs, explain });
      }
    }
    if (R.items.length) out.rounds.push(R);
  }
  return out;
}
const countItems = s => s.rounds.reduce((a, r) => a + r.items.length, 0) + s.vocab.length;

/* ---------- Gemini ---------- */
const AI_SYSTEM = `Bạn là trợ lý của giáo viên Việt Nam: chuyển ĐỀ CƯƠNG ÔN TẬP thành dữ liệu cho một trò chơi ôn tập. Chỉ trả về MỘT đối tượng JSON hợp lệ, không thêm chữ nào khác.

CẤU TRÚC: {"title":"tên game","rounds":[...],"vocab":[{"term":"","definition":""}]}
Mỗi vòng có "type" là một trong:
1. "mcq" (trắc nghiệm): {"type":"mcq","title":"Vòng 1: ...","desc":"mô tả ngắn","icon":"emoji","items":[{"q":"câu hỏi","options":["...","...","...","..."],"answer":0,"explain":"giải thích 1-2 câu"}]}. options KHÔNG có tiền tố "A."; answer là chỉ số bắt đầu từ 0.
2. "table" (bảng chọn / phân loại; mỗi dòng chọn 1 cột đúng): {"type":"table","title":"","desc":"","icon":"","instruction":"yêu cầu","columns":["Acid","Base","Oxide","Muối"],"rows":[{"label":"HCl","answer":0}],"explain":"giải thích"}
3. "blanks" (điền chỗ trống bằng cách chọn: phương trình hóa học, bài toán giải từng bước): {"type":"blanks","title":"","desc":"","icon":"","items":[{"title":"","instruction":"đề bài","segments":["MgO + ",{"options":["1","2","3"],"answer":1}," HCl → MgCl<sub>2</sub> + H<sub>2</sub>O"],"explain":"lời giải"}]}
4. "fill" (điền đáp án ngắn): items [{"q":"","answers":["đáp án","cách viết khác"],"explain":""}]
5. "essay" (tự luận, giải thích): items [{"q":"","sample":"đáp án mẫu","keywords":["ý 1","ý 2|cách nói khác","ý 3"],"explain":""}]

QUY TẮC:
- Bám sát đề cương, bao quát TẤT CẢ câu hỏi và mọi ý nhỏ (a, b, c, 6.1, 6.2...), không bỏ sót, giữ nguyên số liệu. Bảng đổi đơn vị hoặc bảng số liệu cần điền cũng phải đưa vào game (dùng "blanks" hoặc "table").
- Mỗi từ khóa của essay nên ngắn (1-3 từ); với các cách diễn đạt khác nhau của cùng một ý, nối bằng dấu |.
- Đáp án đúng: ưu tiên đáp án có sẵn trong đề (chữ màu đỏ, in đậm, gạch chân, dấu *, phần "Đáp án / Gợi ý / Hướng dẫn"). Nếu đề không có đáp án thì tự giải và chỉ giữ khi chắc chắn.
- Nếu đề có lỗi rõ ràng (số liệu, đáp án, trùng ký hiệu A/B/C/D), hãy sửa cho đúng và ghi rõ trong "explain".
- Trắc nghiệm chia thành một hoặc nhiều vòng "mcq". Bảng "hoàn thành bảng", "phân loại" dùng "table". Phương trình hóa học và bài toán nhiều bước dùng "blanks": mỗi bước một chỗ trống 3 lựa chọn, phương án nhiễu là lỗi học sinh hay mắc. Câu "giải thích", "vì sao", "nêu" dùng "essay" với 3-6 keywords ngắn (1-3 từ) bám đáp án mẫu; ý đồng nghĩa nối bằng dấu |.
- Trong "q", "label", "segments", "explain", "title", "desc", "instruction" dùng thẻ <sub> và <sup> cho chỉ số (H<sub>2</sub>O). Trong "options", "columns", "keywords", "answers" chỉ dùng ký tự Unicode (H₂O, CO₂, ↓, →, m³), KHÔNG dùng thẻ HTML. Không dùng LaTeX, không dùng thực thể HTML như &rarr;.
- Sắp vòng từ dễ đến khó, tiêu đề dạng "Vòng N: ...". Nếu đề có từ vựng hoặc khái niệm kèm định nghĩa thì đưa vào "vocab", nếu không thì để [].
- Viết tiếng Việt, giữ thuật ngữ gốc của đề.`;

const sleep = ms => new Promise(r => setTimeout(r, ms));
function aiError(status, msg) {
  console.error('AI error', status, msg);
  if (status === 400 && /api key/i.test(msg)) return 'Hệ thống tạo game chưa được cấu hình đúng (mã KEY_INVALID). Vui lòng liên hệ người quản trị.';
  if (status === 429) return 'Hệ thống đang quá tải hoặc đã hết lượt dùng trong ngày. Vui lòng thử lại sau ít phút.';
  if (status === 403 || status === 404) return 'Hệ thống tạo game chưa sẵn sàng. Vui lòng liên hệ người quản trị.';
  if (status === 503 || status === 500) return 'Hệ thống đang quá tải, hãy thử lại sau ít phút.';
  return `Có lỗi khi tạo game (mã ${status}). Vui lòng thử lại.`;
}
const aiState = { len: 0, note: '' };
const mkErr = (msg, retry) => Object.assign(new Error(msg), { retry });
async function streamOnce(model, body) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(GEMINI_KEY)}`;
  const ctl = new AbortController(); let stall;
  const arm = ms => { clearTimeout(stall); stall = setTimeout(() => ctl.abort(), ms); };
  arm(50000);                                   // chờ phản hồi đầu tiên tối đa 50 giây
  let res;
  try { res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: ctl.signal }); }
  catch (e) { clearTimeout(stall); throw mkErr(ctl.signal.aborted ? 'Hệ thống phản hồi quá chậm.' : 'Không kết nối được tới máy chủ. Hãy kiểm tra mạng.', true); }
  if (!res.ok) {
    clearTimeout(stall);
    const err = await res.json().catch(() => ({}));
    throw mkErr(aiError(res.status, err.error?.message || res.statusText), !(res.status === 401 || (res.status === 400 && /api key/i.test(err.error?.message || ''))));
  }
  const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '', text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      arm(45000);                               // đang nhận dữ liệu mà im quá 45 giây thì coi là treo
      buf += dec.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const ev = buf.slice(0, i); buf = buf.slice(i + 2);
        const m = ev.match(/^data:\s*([\s\S]*)$/m); if (!m) continue;
        let j; try { j = JSON.parse(m[1]); } catch (e) { continue; }
        if (j.error) throw mkErr(aiError(j.error.code || 500, j.error.message || ''), true);
        text += ((j.candidates || [])[0]?.content?.parts || []).map(p => p.text || '').join('');
        aiState.len = text.length; aiState.note = '';
      }
    }
  } catch (e) {
    if (e.retry !== undefined) throw e;
    throw mkErr(ctl.signal.aborted ? 'Hệ thống phản hồi quá chậm.' : 'Kết nối bị ngắt giữa chừng.', true);
  } finally { clearTimeout(stall); }
  if (!text) throw mkErr('Không tạo được game từ đề cương này. Hãy thử lại.', true);
  try { return JSON.parse(text.replace(/^\s*```json|```\s*$/g, '').trim()); }
  catch (e) { throw mkErr('Game tạo ra bị cắt dở. Hãy thử lại hoặc chia đề cương thành 2 phần.', true); }
}
let modelListP = null;
function aiModels() {   // tất cả model Gemini dùng được với key này, ưu tiên flash ổn định, rồi lite, rồi bản thử nghiệm, cuối cùng là pro
  return modelListP || (modelListP = (async () => {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${encodeURIComponent(GEMINI_KEY)}`);
      if (!res.ok) throw new Error(res.status);
      const names = (await res.json()).models.filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace('models/', ''))
        .filter(n => /^gemini/.test(n) && !/tts|image|embed|live|audio|robotics|computer|native|learnlm|aqa|veo|imagen/.test(n));
      const tier = n => /pro/.test(n) ? 3 : /preview|exp/.test(n) ? 2 : /lite/.test(n) ? 1 : /flash/.test(n) ? 0 : 4;
      const ver = n => n.includes('latest') ? 99 : +((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
      const list = [...new Set(names)].sort((a, b) => tier(a) - tier(b) || ver(b) - ver(a)).slice(0, 14);
      return TRY_OTHER_MODELS ? [...new Set([...GEMINI_MODELS, ...list])] : GEMINI_MODELS;
    } catch (e) { return GEMINI_MODELS; }
  })());
}
async function gemini(parts) {
  if (!GEMINI_KEY) throw mkErr('Hệ thống tạo game chưa được cấu hình đúng (mã NO_KEY). Vui lòng liên hệ người quản trị.', false);
  const body = JSON.stringify({ systemInstruction: { parts: [{ text: AI_SYSTEM }] }, contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.3, maxOutputTokens: 32768 } });
  let last;
  for (let round = 0; round < 2; round++) {
    for (const model of await aiModels()) {
      aiState.len = 0;
      try { return await streamOnce(model, body); }
      catch (e) { last = e; if (!e.retry) throw e; aiState.note = 'Máy chủ đang bận, đang thử lại...'; console.warn('Bỏ qua model', model, e.message); }
    }
    if (round === 0) { aiState.note = 'Máy chủ đang bận, đang thử lại...'; await sleep(5000); }
  }
  throw last;
}
const setProgress = p => document.querySelectorAll('.progress').forEach(el => { el.hidden = p == null; if (p != null) { el.firstElementChild.style.width = p + '%'; el.setAttribute('aria-valuenow', Math.round(p)); } });
async function runAI(parts, okMsg) {
  const btns = document.querySelectorAll('.ai-btn'); btns.forEach(b => b.disabled = true);
  const t0 = Date.now(); aiState.len = 0; aiState.note = ''; setProgress(3);
  let shown = 3;   // thanh tiến trình chỉ tiến lên, không bao giờ lùi hoặc đứng yên hẳn
  const tick = setInterval(() => {
    const sec = Math.round((Date.now() - t0) / 1000);
    const waiting = 4 + 26 * (1 - Math.exp(-sec / 45));                       // chưa có dữ liệu: tiến chậm dần tới khoảng 30%
    const streaming = aiState.len ? 30 + 65 * (1 - Math.exp(-aiState.len / 14000)) : 0; // đang nhận dữ liệu: tiến theo lượng nhận được
    shown = Math.max(shown, aiState.len ? streaming : waiting);
    setProgress(shown);
    setStatus(`🎮 Game đang được tạo... ${sec} giây`);
  }, 500);
  let ok = false;
  try {
    const next = normalizeSpec(await gemini(parts));
    if (!countItems(next)) throw new Error('Không tạo được nội dung hợp lệ từ đề cương này. Hãy thử lại.');
    next.title = $('game-title').value.trim() || next.title;
    spec = next; renderEditor(); ok = true; clearInterval(tick); setProgress(100); setStatus(okMsg(next));
  } catch (e) { clearInterval(tick); setProgress(null); setStatus(e.message, true); }
  finally { clearInterval(tick); btns.forEach(b => b.disabled = false); if (ok) setTimeout(() => setProgress(null), 2000); }
  return ok;
}
async function aiGenerate() {
  const txt = $('raw-text').value.trim();
  if (!pdfs.length && !txt) return setStatus('Hãy tải đề cương lên hoặc dán nội dung trước.', true);
  const size = pdfs.reduce((a, p) => a + p.b64.length * 0.75, 0);
  if (size > 18e6) return setStatus('Các file PDF quá nặng (trên 18 MB). Hãy tách nhỏ hoặc nén bớt.', true);
  const parts = pdfs.map(p => ({ inline_data: { mime_type: 'application/pdf', data: p.b64 } }));
  parts.push({ text: `Tên game: ${$('game-title').value}\n` + (txt ? `NỘI DUNG ĐỀ CƯƠNG (văn bản):\n${txt}\n` : '') + (pdfs.length ? 'Đề cương cũng nằm trong file PDF đính kèm.\n' : '') + 'Hãy tạo JSON trò chơi.' });
  if (await runAI(parts, n => `✅ Đã tạo ${n.rounds.length} vòng, ${countItems(n)} nhiệm vụ. Hãy kiểm tra ở Bước 2 trước khi xuất.`)) switchTab('editor-tab');
}
async function aiEdit() {
  const ins = $('ai-edit-text').value.trim();
  if (!ins) return;
  const cur = normalizeSpec(spec);
  const parts = [{ text: 'DỮ LIỆU GAME HIỆN TẠI:\n' + JSON.stringify(cur) + '\n\nYÊU CẦU CHỈNH SỬA: ' + ins + '\n\nHãy trả về TOÀN BỘ JSON mới sau khi chỉnh sửa, giữ nguyên các phần không được yêu cầu thay đổi.' }];
  if (await runAI(parts, n => `✅ Đã cập nhật: ${n.rounds.length} vòng, ${countItems(n)} nhiệm vụ.`)) $('ai-edit-text').value = '';
}
const STOP = new Set(['cua', 'va', 'la', 'cac', 'nhung', 'duoc', 'trong', 'cho', 'mot', 'voi', 'nay', 'khi', 'nhu', 'tu', 'khong', 'thi', 'ma', 'bang', 'theo', 'cung']);
const plain = s => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function autoKeywords(text) {
  const seen = new Set(), out = [];
  for (const w of text.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    const p = plain(w);
    if (p.length >= 4 && !STOP.has(p) && !seen.has(p)) { seen.add(p); out.push(w); }
  }
  return out.slice(0, 8);
}
const splitList = (s, sep) => s.split(sep).map(x => x.trim()).filter(Boolean);

/* =====================================================================
   PHẦN C: TRÌNH CHỈNH SỬA, CHƠI THỬ, XUẤT FILE
   ===================================================================== */
const TYPE_LABEL = { mcq: 'Trắc nghiệm', table: 'Bảng chọn / Phân loại', blanks: 'Điền chỗ trống', fill: 'Điền đáp án', essay: 'Tự luận' };
const ta = (k, v, at, rows) => `<textarea rows="${rows || 2}" data-k="${k}" ${at}>${escapeHtml(v)}</textarea>`;
const tx = (k, v, at) => `<input type="text" data-k="${k}" ${at} value="${escapeHtml(v)}">`;

function itemHTML(r, ri, it, ii) {
  const at = `data-r="${ri}" data-i="${ii}"`;
  const bad = r.type === 'mcq' && (it.answer < 0 || it.answer >= it.options.length);
  let b = '';
  if (r.type === 'mcq') b = `<label>Câu hỏi</label>${ta('q', it.q, at)}` + [0, 1, 2, 3].map(n => `<div class="opt-row"><input type="radio" name="r${ri}_${ii}" data-k="ans" ${at} data-n="${n}" ${it.answer === n ? 'checked' : ''} aria-label="Đáp án ${'ABCD'[n]} đúng"><b>${'ABCD'[n]}.</b>${tx('opt', it.options[n] || '', at + ` data-n="${n}"`)}</div>`).join('') + `<label>Giải thích</label>${tx('explain', it.explain || '', at)}`;
  else if (r.type === 'fill') b = `<label>Câu hỏi</label>${ta('q', it.q, at)}<label>Đáp án đúng (nhiều cách viết, ngăn cách bằng |)</label>${tx('answers', it.answers.join(' | '), at)}<label>Giải thích</label>${tx('explain', it.explain || '', at)}`;
  else if (r.type === 'essay') b = `<label>Câu hỏi</label>${ta('q', it.q, at)}<label>Đáp án mẫu</label>${ta('sample', it.sample, at)}<label>Từ khóa chấm điểm (ngăn cách bằng dấu phẩy, dùng | cho từ đồng nghĩa)</label>${tx('kw', it.keywords.join(', '), at)}`;
  else {
    const info = r.type === 'table' ? `${it.rows.length} dòng, các cột: ${it.columns.join(' / ')}` : `${it.title || 'Bài tập'} (${it.segments.filter(s => typeof s !== 'string').length} chỗ trống)`;
    b = `<p>${escapeHtml(info)}</p><details><summary>Sửa nâng cao (JSON)</summary>${ta('json', JSON.stringify(it, null, 1), at, 9)}</details>`;
  }
  return `<div class="parsed-item ${bad ? 'warn' : ''}"><div class="body">${b}</div><button class="btn-delete" data-del="${ri},${ii}">Xóa</button></div>`;
}
function renderEditor() {
  $('q-count-badge').textContent = countItems(spec);
  const box = $('parsed-list');
  if (!countItems(spec) && !spec.rounds.length) { box.innerHTML = '<p class="empty-msg">Chưa có dữ liệu. Vui lòng tải đề cương ở Bước 1.</p>'; return; }
  box.innerHTML = spec.rounds.map((r, ri) => `<div class="round-box"><div class="round-head"><input type="text" data-k="rtitle" data-r="${ri}" value="${escapeHtml(r.title)}" aria-label="Tên vòng"><span class="badge-type type-${r.type === 'mcq' ? 'mcq' : r.type === 'essay' ? 'essay' : 'fill'}">${TYPE_LABEL[r.type]} · ${r.items.length}</span><button class="btn-delete" data-delr="${ri}">Xóa vòng</button></div>
    ${r.items.map((it, ii) => itemHTML(r, ri, it, ii)).join('')}</div>`).join('') +
    (spec.vocab.length ? `<div class="round-box"><div class="round-head"><b>🃏 Thẻ từ vựng (${spec.vocab.length})</b></div>${spec.vocab.map((v, i) => `<div class="parsed-item"><div class="body"><div class="opt-row">${tx('vterm', v.term, `data-i="${i}"`)}<span>➔</span>${tx('vdef', v.definition, `data-i="${i}"`)}</div></div><button class="btn-delete" data-delv="${i}">Xóa</button></div>`).join('')}</div>` : '');
}
$('parsed-list').addEventListener('input', e => {
  const t = e.target, k = t.dataset.k; if (!k) return;
  if (k === 'vterm') return void (spec.vocab[+t.dataset.i].term = t.value);
  if (k === 'vdef') return void (spec.vocab[+t.dataset.i].definition = t.value);
  const r = spec.rounds[+t.dataset.r]; if (!r) return;
  if (k === 'rtitle') return void (r.title = t.value);
  const it = r.items[+t.dataset.i]; if (!it) return;
  if (k === 'q') it.q = t.value; else if (k === 'opt') it.options[+t.dataset.n] = t.value; else if (k === 'explain') it.explain = t.value;
  else if (k === 'sample') it.sample = t.value; else if (k === 'answers') it.answers = splitList(t.value, '|'); else if (k === 'kw') it.keywords = splitList(t.value, ',');
});
$('parsed-list').addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.k === 'ans') { spec.rounds[+t.dataset.r].items[+t.dataset.i].answer = +t.dataset.n; renderEditor(); }
  if (t.dataset.k === 'json') {
    try { spec.rounds[+t.dataset.r].items[+t.dataset.i] = JSON.parse(t.value); renderEditor(); }
    catch (err) { alert('JSON chưa hợp lệ: ' + err.message); }
  }
});
$('parsed-list').addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.del) { const [ri, ii] = t.dataset.del.split(',').map(Number); spec.rounds[ri].items.splice(ii, 1); if (!spec.rounds[ri].items.length) spec.rounds.splice(ri, 1); renderEditor(); }
  if (t.dataset.delr) { spec.rounds.splice(+t.dataset.delr, 1); renderEditor(); }
  if (t.dataset.delv) { spec.vocab.splice(+t.dataset.delv, 1); renderEditor(); }
});
function addItem(type) {
  if (type === 'vocab') spec.vocab.push({ term: '', definition: '' });
  else {
    let r = spec.rounds.find(x => x.type === type);
    if (!r) { r = { type, icon: ICONS[type], title: `Vòng ${spec.rounds.length + 1}: ${TYPE_LABEL[type]}`, desc: '', items: [] }; spec.rounds.push(r); }
    r.items.push(type === 'mcq' ? { q: '', options: ['', '', '', ''], answer: 0, explain: '' } : type === 'fill' ? { q: '', answers: [], explain: '' } : { q: '', sample: '', keywords: [], explain: '' });
  }
  renderEditor();
}

/* ---------- Chơi thử & xuất file ---------- */
function collect(strict) {
  const d = normalizeSpec(spec);
  if (!d.rounds.length) { if (strict) alert('Chưa có câu hỏi hợp lệ. Hãy tạo dữ liệu ở Bước 1 và kiểm tra ở Bước 2.'); return null; }
  const dropped = countItems(spec) - countItems(d);
  if (strict && dropped > 0 && !confirm(`Có ${dropped} mục chưa hoàn chỉnh (thiếu đáp án hoặc nội dung) sẽ bị bỏ qua. Vẫn xuất file?`)) return null;
  d.title = $('game-title').value.trim() || d.title;
  d.pass = Math.min(1, Math.max(0.1, (+$('set-pass').value || 50) / 100));
  d.shuffle = $('set-shuffle').checked; d.sound = $('set-sound').checked;
  return d;
}
function refreshGame() {
  const d = collect(false);
  $('game-frame').srcdoc = d ? buildGameHTML(d) : '<body style="font-family:system-ui;padding:30px"><p>Chưa có câu hỏi hợp lệ. Hãy tạo dữ liệu ở Bước 1 và kiểm tra ở Bước 2.</p></body>';
}
function exportStandaloneHTML() {
  const d = collect(true); if (!d) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buildGameHTML(d)], { type: 'text/html;charset=utf-8' }));
  a.download = d.title.replace(/[^\p{L}\p{N}]+/gu, '_') + '.html';
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function switchTab(id) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === id));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.toggle('active', c.id === id));
  if (id === 'play-tab') refreshGame();
}

/* ---------- Khởi tạo ---------- */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  const dz = $('drop-zone');
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files.length) handleFiles([...e.dataTransfer.files]); });
  $('file-input').addEventListener('change', e => { handleFiles([...e.target.files]); e.target.value = ''; });
  $('btn-clear').addEventListener('click', () => { pdfs.length = 0; $('raw-text').value = ''; $('file-name-display').textContent = ''; setStatus(''); });
  $('btn-ai').addEventListener('click', aiGenerate);
  $('btn-ai-edit').addEventListener('click', aiEdit);
  $('btn-go-play').addEventListener('click', () => switchTab('play-tab'));
  document.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => addItem(b.dataset.add)));
  $('btn-refresh').addEventListener('click', refreshGame);
  $('btn-export-html').addEventListener('click', exportStandaloneHTML);
});
