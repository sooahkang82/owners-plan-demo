/* 기능 화면 개편 3차 (2026-12-03): 버틸 가능성 올리기 · 세금 비교 · 대출 갈아타기 · 출점 후 관리
   index.html의 같은 이름 함수를 다시 정의해 화면만 바꾼다. 계산은 하지 않고 D(화면 데이터)와 /api/after 결과만 보여 준다.
   원칙(네 화면 공통): 맨 위에 답 하나(숫자 하나 + 한 줄) → 핵심 숫자 3개 이하 → 그림 하나 → 나머지는 '자세히 보기' → 버튼 하나.
   색은 답의 상태색(초록 양호 / 노랑 주의 / 빨강 위험) 하나만 쓰고 나머지는 회색과 흰색, 보라는 버튼에만 쓴다. */

/* 화면 표시에만 쓰는 기준값. 계산에는 쓰지 않는다 (판정과 목표선은 모두 D의 값을 그대로 쓴다) */
const FXTH = {
  변화없음: 0.005,   // 확률 차이가 이보다 작으면 '변화 없음'으로 적는다 (0.5%p, 화면은 1%p 단위로 반올림하므로)
  금액없음: 0.5      // 만 원 단위 금액이 이보다 작으면 0원으로 본다 (반올림하면 0이 되는 값)
};

/* ---------- 공통 ---------- */
function fxWon(v, d) {                      // won()은 만 원 단위로 반올림한다. 소수 한 자리가 필요한 곳(월 상환액 등)에서만 쓴다
  if (v == null) return '확인 필요';
  const a = Math.abs(v);
  if (!d || a >= 10000) return won(v);
  return (v < 0 ? '-' : '') + (Math.round(a * 10) / 10).toLocaleString('ko-KR', {maximumFractionDigits: 1}) + '만 원';
}
function fxP1(v) { return (v * 100).toFixed(1) + '%'; }
var FXPREV = {}, FXRAF = 0, FXDEMO = {}, FXOPEN = {};
function fxGrow(key, val, prop, init) {     // 막대가 이전 길이에서 새 길이로 움직이게 한다
  key = ((D && D.id) || '') + ':' + key; prop = prop || 'width';
  return `data-fxk="${esc(key)}" data-fxp="${prop}" data-fxw="${val}" style="${prop}:${FXPREV[key] != null ? FXPREV[key] : (init || '0%')}"`;
}
function fxAnim() {
  cancelAnimationFrame(FXRAF);
  FXRAF = requestAnimationFrame(() => requestAnimationFrame(() => $$('[data-fxw]').forEach(el => { el.style[el.dataset.fxp] = el.dataset.fxw; FXPREV[el.dataset.fxk] = el.dataset.fxw; })));
}
// 쉬운 말로 바꾸기 (데이터의 키는 그대로 두고 화면 글자만 바꾼다)
const FXWORDS = [[/시뮬레이션 중앙값/g, '보통의 경우'], [/하위 10%/g, '안 좋은 경우'], [/상환 밀림 확률/g, '대출금 갚기 어려워질 가능성'], [/생존 확률/g, '버틸 가능성']];
function fxEasy(s) { return FXWORDS.reduce((x, [a, b]) => x.replace(a, b), plain(s)); }
function fxList(a) { return `<ul class="srcs">${(a || []).map(s => `<li>${esc(fxEasy(s))}</li>`).join('')}</ul>`; }
function fxIcon(k) {                        // 상태 아이콘: good 초록 체크 / warn 노랑 느낌표 / bad 빨강 느낌표
  const p = k === 'good' ? '<path d="M6.5 12.5l3.6 3.6L17.5 8.6"/>' : '<path d="M12 6.5v7"/><path d="M12 17.2v.3"/>';
  return `<i class="fx-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg></i>`;
}
function fxAns(label, big, sub, tag) {      // 맨 위 답: 작은 제목 + 큰 한 줄(숫자는 <em>) + 설명 한 줄
  return `<div class="fx-ans">${fxIcon(FXK)}<div class="t">${label ? `<span class="lb">${label}</span>` : ''}<strong>${big}</strong>${sub || tag ? `<p>${sub || ''}${tag ? `<span class="fx-tag">${tag}</span>` : ''}</p>` : ''}</div></div>`;
}
var FXK = 'warn';
function fxWrap(cls, kind, html, id) { return `<div ${id ? `id="${id}" ` : ''}class="fx ${cls}" data-k="${kind}">${html}</div>`; }
function fxKf(items) {                      // 핵심 숫자: 많아도 3개
  items = items.filter(Boolean).slice(0, 3);
  return items.length ? `<div class="fx-kf">${items.map(([k, v]) => `<div class="fx-k"><small>${k}</small><b>${v}</b></div>`).join('')}</div>` : '';
}
function fxMore(k, html) {                  // 나머지는 모두 여기로. 다시 그려도 열림 상태를 기억한다
  const key = ((D && D.id) || '') + k;
  return `<details class="fx-more" data-fxm="${esc(key)}"${FXOPEN[key] ? ' open' : ''}><summary>자세히 보기</summary><div class="fx-mb">${html}</div></details>`;
}
function fxFoot(acts, more, end) {          // 맨 아래 한 줄: 버튼 하나 + 자세히 보기 (열면 아래로 펼쳐진다)
  return `<div class="fx-foot"><div class="fx-acts">${acts}</div>${end || ''}${more}</div>`;
}
function fxSrc(list, key) { return (list || []).find(t => typeof t === 'string' && t.indexOf(key) === 0) || ''; }
function fxSec(title, html) { return html ? `<div class="fx-sec"><h4>${title}</h4>${html}</div>` : ''; }
function fxDemoNote(k) { return `<span class="fx-demo" id="fxd-${k}" role="status">${FXDEMO[k] === (D && D.id) ? '시연 화면이라 실제로 연결되지 않아요' : ''}</span>`; }

/* ---------- 1. 버틸 가능성 올리기 ---------- */
function fxLevel(p, goals) {                // 목표선(D.역산.목표) 기준 상태: 높은 목표 이상 good, 낮은 목표 이상 warn, 그 아래 bad
  if (!goals.length) return 'warn';
  return p >= Math.max(...goals) ? 'good' : p >= Math.min(...goals) ? 'warn' : 'bad';
}
function revBody() {
  const r = D.역산; if (!r) return '<p class="mapnote">매물이 정해져야 계산할 수 있어요</p>';
  const tg = r.목표 || [], goals = tg.map(g => g.목표), eps = r.의미있는차이 || 0;
  const flat = r.거의그대로 != null ? r.거의그대로 : r.레버.every(l => l.해당없음 || l.단계.every(s => s.차이 < eps));
  const bestOf = l => { const ok = l.단계.filter(s => !s.안전기준초과); return ok.length ? ok.reduce((a, b) => b.생존확률 > a.생존확률 ? b : a) : l.단계[0]; };
  const live = r.레버.filter(l => !l.해당없음 && l.단계 && l.단계.length);
  let top = null;
  if (!flat) live.forEach(l => { const b = bestOf(l); if (b.차이 >= eps && !b.안전기준초과 && (!top || b.생존확률 > top[1].생존확률)) top = [l, b]; });
  FXK = top ? fxLevel(top[1].생존확률, goals) : fxLevel(r.기준, goals) === 'good' ? 'good' : 'warn';
  const src = fxSrc(r.출처, '생존 확률'), srcDot = src ? dot('가정', src) : '';
  const ans = top ? fxAns('', `버틸 가능성 <em>${pct(r.기준, 0)} → ${pct(top[1].생존확률, 0)}</em>${srcDot}`, `${esc(top[0].이름)} · ${esc(top[1].변경)}`)
    : fxAns('', `바꿔도 거의 그대로 · 지금 <em>${pct(r.기준, 0)}</em>${srcDot}`, esc(r.안내 || '대출 조건을 바꿔도 거의 그대로예요'));
  const lines = goals.map(g => `<em style="left:${g * 100}%"></em>`).join('');
  const bar = (key, p, cls) => `<span class="bar">${lines}<i class="${cls}" ${fxGrow(key, (p * 100) + '%')}></i></span>`;
  const sel = (l, li) => RVS[li] != null && l.단계[RVS[li]] ? l.단계[RVS[li]] : bestOf(l);
  const rows = r.레버.map((l, li) => {
    if (l.해당없음 || !l.단계 || !l.단계.length) return `<div class="fx-row na"><span class="nm">${esc(l.이름)}</span><span class="bar"></span><span class="val">해당 없음</span></div>`;
    const s = sel(l, li), isTop = top && top[0] === l && s === top[1];
    return `<div class="fx-row${isTop ? ' best' : ''}"><span class="nm"><b>${esc(l.이름)}</b><small>${esc(s.변경)}</small></span>${bar('rv' + li, s.생존확률, isTop ? 'a' : 'd')}<span class="val">${fxP1(s.생존확률)}</span></div>`;
  }).join('');
  const chart = `<div class="fx-card fx-viz fx-rv">
    <div class="fx-row ax"><span class="nm"></span><span class="bar">${goals.map((g, i) => `<b class="${i === 0 && goals.length > 1 ? 'l' : i === goals.length - 1 && goals.length > 1 ? 'r' : ''}" style="left:${g * 100}%">목표 ${Math.round(g * 100)}%</b>`).join('')}</span><span class="val"></span></div>
    <div class="fx-row now"><span class="nm">지금</span>${bar('rvnow', r.기준, 'g')}<span class="val">${fxP1(r.기준)}</span></div>${rows}</div>`;
  const whyFlat = (r.가정 || []).find(s => s.includes('부진 회차'));
  const steps = live.map(l => { const li = r.레버.indexOf(l), s = sel(l, li);
    return `<div class="fx-st"><b>${esc(l.이름)}</b><div class="fx-chips">${l.단계.map((x, i) => `<button type="button" data-rvs="${li}:${i}" aria-pressed="${x === s}" class="${x.안전기준초과 ? 'w' : ''}">${esc(x.변경)}</button>`).join('')}</div>
      <span>${fxP1(r.기준)} → ${fxP1(s.생존확률)}${s.방식 ? ' · ' + esc(s.방식) : ''}${s.안전기준초과 ? ' · 매달 감당하기 어려운 기간이에요' : ''}</span></div>`; }).join('');
  const perGoal = tg.map(g => { const G = Math.round(g.목표 * 100) + '%';
    const t = g.이미달성 ? [g.문장 || `이미 ${G} 이상이에요`] : (g.레버 || []).filter(l => l.문장).map(l => l.문장);
    return t.length ? `<p class="fx-gl"><b>${G} 목표</b></p>${fxList(t)}` : ''; }).join('');
  fxAnim();
  return fxWrap('fx-rev', FXK, `${ans}
    ${chart}
    ${fxFoot(flat ? '<button type="button" class="fx-btn" data-step="2">다른 상권 보기</button>' : '<button type="button" class="fx-btn" data-fxgo="try">직접 바꿔 보기</button>',
      fxMore('rev', fxSec('단계별로 바꿔 보기', steps) + fxSec('목표별로 보기', perGoal) + fxSec('가정', (flat && whyFlat ? `<p class="fx-note">${esc(fxEasy(whyFlat))}</p>` : '') + fxList(r.가정))))}`);
}

/* ---------- 2. 세금 비교 (세후·세전 확률은 이 화면 어디에도 내지 않는다) ---------- */
function taxBody() {
  const x = D.세금; if (!x) return '<p class="mapnote">매물이 정해져야 계산할 수 있어요</p>';
  const safe = s => (typeof s === 'string' && !/생존|버틸/.test(s)) ? s : '';       // 확률 이야기가 든 문장은 이 화면에서 뺀다
  const clean = a => (a || []).map(s => safe(typeof s === 'string' ? s : (s && s.이름) || '')).filter(Boolean);
  const list = x.시나리오 || [];
  if (!list.length) { FXK = 'warn'; return fxWrap('fx-tax', 'warn', fxAns('세금 비교', esc(safe(x.최종판단) || '세금을 계산하지 못했어요'), '')); }
  const ok = list.filter(s => s.상태 === '가능'), low = x.최저세금 || (ok.length ? ok.reduce((a, b) => b.세금합계 < a.세금합계 ? b : a).이름 : x.추천);
  const best = list.find(s => s.이름 === low), mx = Math.max(...list.map(s => s.세금합계), 1);
  const sorted = list.slice().sort((a, b) => (a.상태 === '가능' ? 0 : 1) - (b.상태 === '가능' ? 0 : 1) || a.세금합계 - b.세금합계);
  const nm = s => { const p = String(s.이름).split(' · '); return [p[0] || s.과세유형, p[1] || (s.감면적용 ? '창업 감면 적용' : '창업 감면 미적용')]; };
  const why = s => s.과세유형상태 && s.과세유형상태 !== '가능' ? String(s.과세유형상태).replace(/^해당 안 됨\s*\((.+)\)$/, '$1') : s.감면상태 ? '감면 ' + s.감면상태 : '참고용';
  const minus = v => v > FXTH.금액없음 ? '−' + won(v) : won(0);
  const j = x.감면판정, law = j && j.법령, cons = x.보수적추정 || x.표시;
  FXK = best ? 'good' : 'warn';
  const ans = best ? fxAns('', `${esc(nm(best)[0])}가 유리 · 연 <em>${won(best.세금합계)}</em>쯤`, `${esc(nm(best)[1])} · 월 ${won(best.월세금)}꼴`, cons ? '일부 공제 미반영, 보수적 추정' : '추정')
    : fxAns('', '가능한 방식이 없어 참고용이에요', '', '추정');
  const cards = `<div class="fx-card fx-viz fx-txr">${sorted.map(s => { const n = nm(s), na = s.상태 !== '가능', b = s.이름 === low;
    return `<div class="fx-row${na ? ' na' : ''}${b ? ' best' : ''}"><span class="nm"><b>${esc(n[0])}</b><small>${esc(n[1])}</small></span>
      <span class="bar"><i class="${b ? 'a' : 'g'}" ${fxGrow('tx' + s.이름, (s.세금합계 / mx * 100) + '%')}></i></span>
      <span class="val"><b>연 ${won(s.세금합계)}</b><small>${b ? '가장 유리' : na ? esc(safe(why(s)) || '참고용') : ''}</small></span></div>`; }).join('')}</div>`;
  const rowsDef = [['부가가치세', s => won(s.부가세)], ['의제매입세액공제 (재료 매입분)', s => s.의제매입세액공제 != null ? minus(s.의제매입세액공제) : '–'],
    ['신용카드 발행세액공제', s => s.카드발행세액공제 != null ? minus(s.카드발행세액공제) : '–'], ['종합소득세 + 지방소득세', s => won(s.소득세합계)],
    ['창업 세액감면 반영', s => s.감면세액 != null ? minus(s.감면세액) : '–'], ['감가상각비 (경비 인정)', s => s.감가상각비 != null ? won(s.감가상각비) : '–'], ['한 해 세금', s => won(s.세금합계)]];
  const table = `<div class="fx-tbw"><table class="fx-tb"><thead><tr><th></th>${sorted.map(s => `<th class="${s.이름 === low ? 'best' : ''}">${esc(nm(s)[0])}<small>${esc(nm(s)[1])}</small></th>`).join('')}</tr></thead>
    <tbody>${rowsDef.map(([k, f], i) => `<tr class="${i === rowsDef.length - 1 ? 'sum' : ''}"><td>${k}</td>${sorted.map(s => `<td>${f(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const reasons = [...new Set(sorted.map(s => safe(s.과세유형사유)).filter(Boolean))];
  const verdict = j ? `<p class="fx-note"><b>${esc(j.판정)}</b>${esc(safe(j.이유 || ''))}</p>${law ? `<p class="fx-note">근거: ${esc(law.법령명)} ${esc(law.조문번호)} “${esc(law.인용문)}”</p>` : ''}` : '';
  const miss = clean(x.미반영공제), src = x.출처 || [];
  const assume = (cons ? '<p class="fx-note">일부 공제를 넣지 않아 실제보다 세금이 많게 나온 보수적 추정이에요</p>' : '') + fxList(clean(x.가정))
    + (miss.length ? `<p class="fx-note">넣지 않은 공제: ${miss.map(esc).join(' · ')}</p>` : '')
    + (src.length ? `<p class="fx-note">근거 조문 ${src.length}개: ${src.map(s => typeof s === 'string' ? esc(s) : esc(s.법령명 + ' ' + s.조문번호)).join(' · ')}${(src[0] || {}).조회일 ? ` (조회일 ${esc(src[0].조회일)})` : ''}</p>` : '');
  fxAnim();
  return fxWrap('fx-tax', FXK, `${ans}
    ${cards}
    ${fxFoot(`<button type="button" class="fx-btn" data-fxdemo="tax">세무사 확인 요청 (시연)</button>${fxDemoNote('tax')}`,
      fxMore('tax', fxSec('세금 내역', table + reasons.map(t => `<p class="fx-note">${esc(t)}</p>`).join('')) + fxSec('창업 세액감면', verdict) + fxSec('가정', assume)
      + `<p class="fx-note">${esc(safe(x.최종판단) || '실제 세액은 세무 전문가 확인이 필요해요')}</p>`))}`);
}

/* ---------- 3. 대출 갈아타기 ---------- */
function fxRefiLine(총비용변화) {             // 답 한 줄: 줄면 '총이자 ○○ 절약', 늘면 '갈아타면 총비용 ○○ 늘어요'
  return 총비용변화 > 0 ? `갈아타면 총비용 ${won(Math.abs(총비용변화))} 늘어요` : `총이자 ${won(Math.abs(총비용변화))} 절약`;
}
function refiBig(월이자변화, 총비용변화, fee) {     // 예전 이름을 쓰는 곳을 위해 남겨 둔다: 답 한 줄 + 수수료 한 줄
  return `<div class="fx-hl">${fxRefiLine(총비용변화)}</div><div class="fx-hs">중도상환수수료 ${won(fee)}(추정) 반영</div>`;
}
function refiBlock() {
  const r = D.대환; if (!r) return '';
  const p = r.상품, good = r.판정 === '유리';
  FXK = good ? 'good' : 'warn';
  if (!(p && r.후)) return fxWrap('fx-refi', 'warn', fxAns('', esc(r.한줄 || '갈아탈 상품이 없어요'), `기존 대출 ${won(r.잔액)}`, '추정'), 'refi');
  const mx = Math.max(r.전.월상환, r.후.월상환, 1), amt = won(Math.abs(r.총비용변화));
  const sign = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + fxWon(Math.abs(v), d);
  const dp = r.생존_전 != null && r.생존_후 != null;
  const rows = [['월 상환액', fxWon(r.전.월상환, 1), fxWon(r.후.월상환, 1), sign(r.월상환변화, 1)],
    ['금리', '연 ' + r.전.금리.toFixed(2) + '%', '연 ' + r.후.금리.toFixed(2) + '%', ''],
    ['월 이자', '', '', sign(r.월이자변화, 1)],
    ['총이자', won(r.전.총이자), won(r.후.총이자), ''],
    ['중도상환수수료 (추정)', '', won(r.중도상환수수료), ''],
    ['총이자 + 수수료', won(r.전.총이자), won(r.후.총이자 + r.중도상환수수료), sign(r.총비용변화, 0)],
    dp ? ['버틸 가능성', pct(r.생존_전), pct(r.생존_후), ''] : null].filter(Boolean);
  const table = `<div class="fx-tbw"><table class="fx-tb"><thead><tr><th></th><th>지금 대출</th><th>갈아탄 뒤</th><th>차이</th></tr></thead>
    <tbody>${rows.map(([k, a, b, c]) => `<tr><td>${k}</td><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table></div>`;
  const notes = [`기존 대출 잔액 ${won(r.잔액)}`, r.못갈아탄잔액 > 0 ? `한도 때문에 ${won(r.못갈아탄잔액)}은 그대로예요` : '', r.기존금리표시 === '사장님 입력' ? '금리는 사장님이 넣은 값이에요' : '기존 금리와 남은 기간은 추정이에요',
    `갈아타기용 상품은 ${p.후보수}개예요${p.상태 ? ' (' + esc(p.상태) + ')' : ''}`].filter(Boolean);
  fxAnim();
  const src = (r.가정 || [])[0];
  return fxWrap('fx-refi', FXK, `${fxAns('', (good ? `총이자 <em>${amt}</em> 절약` : `갈아타면 총비용 <em>${amt}</em> 늘어요`) + (src ? dot('추정', src) : ''), `${esc(p.상품명)} · 중도상환수수료 ${won(r.중도상환수수료)}(추정) 반영`)}
    <div class="fx-card fx-viz fx-pair"><div class="fx-vh"><b>월 상환액</b><span class="fx-chg">${sign(r.월상환변화, 1)}</span></div>
      <div class="fx-row now"><span class="nm">지금</span><span class="bar"><i class="g" ${fxGrow('rf0', (r.전.월상환 / mx * 100) + '%')}></i></span><span class="val">${fxWon(r.전.월상환, 1)}</span></div>
      <div class="fx-row best"><span class="nm">갈아탄 뒤</span><span class="bar"><i class="a" ${fxGrow('rf1', (r.후.월상환 / mx * 100) + '%')}></i></span><span class="val">${fxWon(r.후.월상환, 1)}</span></div></div>
    ${fxFoot(`<button type="button" class="fx-btn" data-fxdemo="refi">대출 갈아타기</button>${fxDemoNote('refi')}`,
      fxMore('refi', fxSec('비교표', table) + fxSec('참고', `<p class="fx-note">${esc(p.상품명)} · ${esc(p.금융사)}</p>` + fxList(notes)) + fxSec('가정', fxList(r.가정))))}`, 'refi');
}

/* ---------- 4. 출점 후 관리 ---------- */
var FXCW = 700, FXG = null, FXDRAG = null, FXSEQ = 0, FXLAST = 0;
const FXHINT = '점을 끌어 매출을 바꿔 보세요';
function fxVals() { const e = $$('[data-af]'); return e.length ? e.map(x => +x.value || 0) : (AF ? AF.실제매출.slice() : []); }
function afChart(a, vals) {
  vals = vals || a.실제매출;
  const k = a.개월수, W = Math.max(280, Math.round(FXCW)), H = W < 520 ? 190 : 214, L = 8, R = 8, T = 26, B = 28;
  const hi = FXDRAG ? FXDRAG.hi : Math.max(...a.예상상한, ...vals) * 1.14;
  const col = (W - L - R) / k, x = i => L + col * (i + .5), y = v => T + (H - T - B) * (1 - Math.max(0, Math.min(hi, v)) / hi), bw = Math.min(46, col * .44);
  FXG = {W, H, T, B, hi, k, x, y, lo: a.예상하한};
  const up = a.예상상한.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`), dn = a.예상하한.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).reverse();
  const band = `M${L},${y(a.예상상한[0]).toFixed(1)} L${up.join(' L')} L${W - R},${y(a.예상상한[k - 1]).toFixed(1)} L${W - R},${y(a.예상하한[k - 1]).toFixed(1)} L${dn.join(' L')} L${L},${y(a.예상하한[0]).toFixed(1)}Z`;
  const fs = W < 520 ? 11.5 : 13;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="월별 실제 매출과 예상 범위" class="fx-svg${API ? ' drag' : ''}">
    <path class="band" d="${band}"/>
    <line class="base" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>
    ${vals.map((v, i) => `<rect class="bar${v < a.예상하한[i] ? ' low' : ''}" id="afr${i}" x="${(x(i) - bw / 2).toFixed(1)}" y="${y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, H - B - y(v)).toFixed(1)}" rx="7"/>`).join('')}
    <polyline class="ln" id="afl" points="${vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>
    ${vals.map((v, i) => { const low = v < a.예상하한[i]; return `<g class="pt${low ? ' low' : ''}" id="afg${i}">
      <text class="v" id="aft${i}" x="${x(i).toFixed(1)}" y="${(y(v) - 14).toFixed(1)}" font-size="${fs}">${Math.round(v).toLocaleString('ko-KR')}</text>
      <circle class="c" id="afc${i}" cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="7.5"/>
      <text class="m" x="${x(i).toFixed(1)}" y="${H - 8}" font-size="${fs}">${i + 1}개월</text>
      ${API ? `<circle class="hit" id="afh${i}" data-afm="${i}" cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="20"><title>${i + 1}개월 매출: 위아래로 끌어 바꾸기</title></circle>` : ''}</g>`; }).join('')}
  </svg>`;
}
function fxChartDraw(vals) {
  const w = $('#afchart'); if (!w || !AF) return;
  if (w.clientWidth) FXCW = w.clientWidth;
  w.innerHTML = afChart(AF, vals || fxVals());
}
function fxChartSet(i, v) {                 // 끄는 동안에는 그 달의 막대와 점만 옮긴다
  const g = FXG; if (!g) return;
  const yy = g.y(v), low = v < g.lo[i], r = $('#afr' + i), c = $('#afc' + i), h = $('#afh' + i), t = $('#aft' + i), gg = $('#afg' + i), ln = $('#afl');
  if (r) { r.setAttribute('y', yy.toFixed(1)); r.setAttribute('height', Math.max(0, g.H - g.B - yy).toFixed(1)); r.classList.toggle('low', low); }
  if (c) c.setAttribute('cy', yy.toFixed(1)); if (h) h.setAttribute('cy', yy.toFixed(1));
  if (t) { t.setAttribute('y', (yy - 14).toFixed(1)); t.textContent = Math.round(v).toLocaleString('ko-KR'); }
  if (gg) gg.classList.toggle('low', low);
  if (ln) ln.setAttribute('points', fxVals().map((x, k) => `${g.x(k).toFixed(1)},${g.y(x).toFixed(1)}`).join(' '));
}
function fxAfterState(a) {                  // 위험: 계산 결과의 위험 신호 / 주의: 매출이 예상 범위 아래이거나 처음보다 내려감 / 양호: 그 밖
  const ch = a.변화 != null ? a.변화 : a.지금생존확률 - a.처음생존확률;
  if (a.위험신호) return ['bad', '위험 신호'];
  if ((a.매출판정 && a.매출판정.예상범위아래) || ch < -FXTH.변화없음) return ['warn', '주의'];
  return ['good', '양호'];
}
function afterBody() {                      // 맨 위 답: 지금 버틸 가능성과 상태, 이유 한 줄
  const a = AF; if (!a) return '';
  const [kind, word] = fxAfterState(a); FXK = kind;
  const why = a.위험이유 || String(a.한줄 || '').split(': ').slice(1).join(': ') || (kind === 'good' ? '계획 범위 안이에요' : '');
  const s = (D && D.요약) || {};
  return fxAns(`${esc(s.관심지역 || s.지역 || '')} ${esc(s.업종 || '')} · 개점 ${a.개월수}개월`, `버틸 가능성 <em>${pct(a.처음생존확률, 0)} → <span id="afnow">${pct(a.지금생존확률, 0)}</span></em> · ${word}`, esc(why));
}
function fxAfterKf() {                      // 자세히 보기 안의 숫자 두 개
  const a = AF; if (!a) return '';
  const bal = a.실제잔고 || [], last = bal.length ? bal[bal.length - 1] : null;
  const avg = a.실제매출.length ? a.실제매출.reduce((x, y) => x + y, 0) / a.실제매출.length : null;
  return fxKf([avg != null ? ['월평균 매출', won(avg)] : null, last != null ? ['지금 잔고 (계산값)', won(last)] : null]);
}
function fxAfterRest() {                    // 갈아타기 제안 한 줄
  const a = AF; if (!a) return '';
  const g = a.대환; if (!g) return '';
  return `<p class="fx-line"><b>대출 갈아타기</b><span>${g.총비용변화 != null ? fxRefiLine(g.총비용변화).replace(/^총이자/, '갈아타면 총이자') : esc(g.한줄 || '')} (추정)</span>${D.대환 ? '<button type="button" class="fx-link" data-fxgo="refi">보기</button>' : ''}</p>`;
}
function fxAfterHow() { const a = AF; return a ? fxSec('이렇게 계산했어요', fxList((a.문장 || []).slice(1))) + fxSec('가정', fxList(a.가정)) : ''; }
function fxAfterFill() {
  [['#afb', afterBody], ['#afb1', fxAfterKf], ['#afb2', fxAfterRest], ['#afb3', fxAfterHow]].forEach(([id, f]) => { const el = $(id); if (el) el.innerHTML = f(); });
  const root = $('#afroot'); if (root && AF) root.dataset.k = fxAfterState(AF)[0];
  fxAnim();
}
function fxAfterTag() { return AF.예시데이터 ? esc(AF.예시표시 || '예시 데이터') : '직접 넣은 값 · 저장하지 않아요'; }
function after() {
  if (AFID !== D.id) { AF = D.출점후 || null; AFID = D.id; AFERR = ''; AFRATE = null; }
  const s = D.요약;
  if (!AF) return `<div class="kicker">출점 후 관리</div><h1>매물이 정해지면<br>볼 수 있어요</h1><p class="lead">출점 계획이 계산된 뒤에 쓸 수 있어요.</p>`;
  requestAnimationFrame(() => { fxChartDraw(AF.실제매출); fxAnim(); });
  const rate = AF.기존대출금리 != null ? AF.기존대출금리 : (D.대환 ? D.대환.전.금리 : null);
  const rateBox = D.대환 && API && rate != null ? `<span class="fx-ratew"><b>기존 대출 금리</b><span class="fx-rate"><input id="afrate" type="number" min="0.1" max="30" step="0.1" inputmode="decimal" aria-label="기존 대출 금리 (%)" value="${rate.toFixed(2).replace(/\.?0+$/, '')}"><em>%</em></span>
        <small id="afratetag">${AF.기존대출금리_입력 ? '직접 넣은 금리' : '평균 금리로 추정'}</small></span>` : '';
  const inputs = `<div class="fx-sec"><h4>매출 직접 입력 (만 원)</h4>
      <div class="af-in fx-in">${AF.실제매출.map((v, i) => `<div><label>${i + 1}개월</label><input data-af="${i}" type="number" min="0" inputmode="decimal" aria-label="${i + 1}개월 실제 매출 (만 원)" value="${Math.round(v)}" class="${v < AF.예상하한[i] ? 'low' : ''}" ${API ? '' : 'disabled'}></div>`).join('')}</div>
      <div class="af-tools fx-tools">${API ? `<button class="ghost" type="button" data-afset="good">계속 잘될 때</button><button class="ghost" type="button" data-afset="demo">예시로 되돌리기</button>` : '<span class="mapnote">서버로 열면 숫자를 고쳐 다시 계산할 수 있어요</span>'}</div></div>`;
  const kind = fxAfterState(AF)[0];
  return fxWrap('fx-after', kind, `<div id="afb">${afterBody()}</div>
  <div class="fx-card fx-viz fx-cc"><div class="fx-vh"><b>월 매출</b><span class="fx-tag" id="afbadge">${fxAfterTag()}</span>
      <span class="fx-leg"><span><i class="dotc"></i>실제 (만 원)</span><span><i class="b"></i>예상 범위</span></span><span class="fx-hint" id="afmsg">${API ? FXHINT : ''}</span></div>
    <div id="afchart" class="fx-chart">${afChart(AF)}</div></div>
  ${rateBox || AF.대환 ? `<div class="fx-card fx-rl">${rateBox}<div id="afb2">${fxAfterRest()}</div></div>` : '<div id="afb2"></div>'}
  ${fxFoot(API ? '<button type="button" class="fx-btn" data-fxgo="sales">매출 직접 입력</button>' : '<button type="button" class="fx-btn" data-fxgo="plan">처음 계획 다시 보기</button>',
    fxMore('after', inputs + `<div id="afb1">${fxAfterKf()}</div><div id="afb3">${fxAfterHow()}</div>`),
    '<span class="fx-end">판단 참고용 · 최종 대출 결정은 금융사 심사로 이루어집니다</span>')}`, 'afroot');
}
async function afCalc(actual) {
  if (!API) return;
  const id = D.id, seq = ++FXSEQ, m = $('#afmsg'); if (m) m.textContent = '다시 계산하는 중…';
  if (!FXDRAG) fxChartDraw();
  try {
    const r = await fetch('/api/after', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({id, live: !!D.실시간, actual, rate: AFRATE})});
    const j = await r.json(); if (D.id !== id || seq !== FXSEQ) return;
    if (j.오류) { if (m) m.textContent = j.오류; return; }
    AF = j; fxAfterFill();
    if (!FXDRAG) fxChartDraw();
    $$('[data-af]').forEach((e, i) => e.classList.toggle('low', +e.value < AF.예상하한[i]));
    const m2 = $('#afmsg'); if (m2) m2.textContent = FXHINT;
    const tag = $('#afbadge'); if (tag) tag.innerHTML = fxAfterTag();
    const rt = $('#afratetag'); if (rt) rt.textContent = AF.기존대출금리_입력 ? '직접 넣은 금리' : '평균 금리로 추정';
  } catch (e) { const m3 = $('#afmsg'); if (m3) m3.textContent = '다시 계산하지 못했어요'; }
}

/* 끌어서 매출 바꾸기 (포인터 이벤트). 숫자 칸과 같은 값을 쓰고, 계산은 기존 /api/after 호출로 한다 */
if (!window.FXBOUND) { window.FXBOUND = true;
  const dragTo = e => {
    const g = FXG, d = FXDRAG, svg = $('#afchart svg'); if (!g || !d || !svg) return;
    const r = svg.getBoundingClientRect(), py = (e.clientY - r.top) * g.H / r.height - d.off;
    let v = d.hi * (1 - (py - g.T) / (g.H - g.T - g.B)); v = Math.round(Math.max(0, Math.min(d.hi, v)) / 10) * 10;
    const inp = $(`[data-af="${d.i}"]`); if (!inp || +inp.value === v) return;
    inp.value = v; inp.classList.toggle('low', v < g.lo[d.i]); fxChartSet(d.i, v); d.moved = true;
    const now = Date.now(); if (now - FXLAST > 450) { FXLAST = now; afCalc(fxVals()); }
  };
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest ? e.target.closest('[data-afm]') : null; if (!h || !API || !AF || !FXG) return;
    e.preventDefault(); clearTimeout(AFT);
    const svg = $('#afchart svg'), r = svg.getBoundingClientRect(), i = +h.dataset.afm;
    FXDRAG = {i, hi: FXG.hi, id: e.pointerId, moved: false, off: (e.clientY - r.top) * FXG.H / r.height - FXG.y(fxVals()[i])};
    svg.classList.add('on'); try { h.setPointerCapture(e.pointerId); } catch (x) {}
  });
  document.addEventListener('pointermove', e => { if (FXDRAG && e.pointerId === FXDRAG.id) { e.preventDefault(); dragTo(e); } });
  const end = e => { if (!FXDRAG || e.pointerId !== FXDRAG.id) return; const moved = FXDRAG.moved; FXDRAG = null;
    const svg = $('#afchart svg'); if (svg) svg.classList.remove('on');
    if (moved) { FXLAST = Date.now(); afCalc(fxVals()); } };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.af != null && !FXDRAG) fxChartDraw(); });
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (view === 'after' && !FXDRAG) fxChartDraw(); }, 150); });

  /* '자세히 보기'를 열어 둔 채 다시 그려도 그대로 있게 한다 (toggle은 버블링하지 않아 캡처로 듣는다) */
  document.addEventListener('toggle', e => { const k = e.target && e.target.dataset ? e.target.dataset.fxm : null; if (k) FXOPEN[k] = e.target.open; }, true);

  /* 탭 안에 숨어 있는 곳이면 그 탭을 연다 (home.js의 hmTab이 있을 때만) */
  const openTabOf = el => { const pn = el && el.closest ? el.closest('[data-pn]') : null;
    if (pn && pn.hidden && typeof hmTab === 'function') hmTab(pn.dataset.pn); return el && el.offsetParent; };

  /* 다음 행동 버튼 */
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target.closest('[data-fxgo],[data-fxdemo]') : null; if (!t || !D) return;
    if (t.dataset.fxdemo) {                   // 시연 버튼: 실제로 연결하지 않고 안내만 보여 준다
      const k = t.dataset.fxdemo; FXDEMO[k] = D.id;
      const n = $('#fxd-' + k); if (n) n.textContent = '시연 화면이라 실제로 연결되지 않아요';
      return;
    }
    const k = t.dataset.fxgo;
    if (k === 'refi' || k === 'plan') {       // 출점 후 관리 → 결과 화면 (refi는 대출 갈아타기까지)
      view = 'owner'; step = 6; dir = 1; if (k === 'refi') X6 = 'refi'; render();
      if (k === 'plan') { scrollTo({top: 0}); return; }
      const o = $('#x6'); openTabOf(o);
      requestAnimationFrame(() => { const o2 = $('#x6'); if (o2 && o2.offsetParent) o2.scrollIntoView({block: 'start'}); else scrollTo({top: 0}); });
    } else if (k === 'sales') {               // '자세히 보기'를 열고 첫 달 매출 칸으로
      const i = $('[data-af]'), dt = i && i.closest('details');
      if (dt) dt.open = true;
      if (i && !i.disabled) { i.focus(); i.select(); }
      if (i) i.scrollIntoView({block: 'center'});
    } else if (k === 'try') {                 // 결과 화면의 조절 칸으로. 없으면 처음 입력 화면으로
      const s = $('#hm-own');
      if (s && openTabOf(s)) s.scrollIntoView({behavior: 'smooth', block: 'center'}); else go(1);
    }
  });
}
