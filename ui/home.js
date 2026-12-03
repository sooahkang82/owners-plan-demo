/* 결과 첫 화면(6단계) 개편 3차(단순화). index.html의 p6()를 같은 이름으로 다시 정의한다.
   숫자는 모두 engine이 만든 D(web/data/*.json)와 /api/whatif, /api/rate 응답을 그대로 보여 준다. 여기서는 계산하지 않는다.
   (화면 안내용 비율 두 가지만 여기서 나눈다: 월 상환액 ÷ 한 달 여유 현금, 대출 ÷ 필요 자금) */

/* 상태(좋음·주의·위험)를 정하는 기준. 화면 색과 한 단어 라벨에만 쓴다. 계산 결과는 바꾸지 않는다.
   - 버틸 가능성(생존 확률) 70% 이상 → 좋음, 40% 이상 70% 미만 → 주의, 40% 미만 → 위험
   - engine이 '출점 재검토'를 낸 경우(D.재검토)는 확률과 상관없이 위험 */
const HM_RULE = {
  버틸가능성: {좋음: 0.7, 주의: 0.4},
  재검토면: 'bad',
  라벨: {good: '좋음', warn: '주의', bad: '위험', none: '확인 전'}
};
const HM_DISC = '판단 참고용이며, 최종 대출 결정은 금융사 심사로 이루어집니다';

/* 화면 구성 (2026-12-03 단순화)
   첫 화면: 결론 한 줄 + 게이지 → 핵심 숫자 3개 → 기능 카드 4개 → 버튼 1개(+갈아타기)
   그 아래 탭 3개: 직접 바꿔 보기(슬라이더 + 잔고 그래프) · 자세히 보기(접힌 목록) · 물어보기
   금리: 기본은 D.시연금리.예측(이미 화면 숫자에 반영된 금리). '사업자대출 조건 비교하기'를 누르면 D.시연금리.조회 값을 그대로 보여 준다(시연).
   '대출금을 갚기 어려워질 가능성'은 이 화면에 보이지 않는다(심사 참고 화면에서만). */
let HM = {D: null};
const HM_SEG = ['#2B2E3A', '#6B7080', '#A3A8B8', '#D5D8E1'];
const hmSvg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const HM_IC = {
  up: hmSvg('<path d="M4 17l5-5 4 3 7-8"/><path d="M15 7h5v5"/>'),
  tax: hmSvg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8.5h5M9.5 12.5h5"/>'),
  swap: hmSvg('<path d="M4 8h14l-3-3M20 16H6l3 3"/>'),
  care: hmSvg('<path d="M3 12h4l2-5 4 10 2-5h6"/>'),
  go: hmSvg('<path d="M9 6l6 6-6 6"/>')
};
const hmP1 = v => (v * 100).toFixed(1);
const hmGrade = mark => /가정/.test(mark || '') ? ['asm', '가정'] : /추정|근사/.test(mark || '') ? ['est', '추정'] : ['data', '데이터'];
const hmGdot = (mark, src) => dot(mark, src).replace('class="dot ', `class="dot hm-g hm-g-${hmGrade(mark)[0]} `);
const hmSim = () => D.생존 && D.생존.기본;
function hmW() {                 // 지금 화면에 보여 줄 시뮬레이션 값: 바꿔 본 결과 → 처음 결과 → 5단계 결과
  const v = hmSim();
  return HM.res || D.바꿔보기 || (modelReady(v) ? {생존확률: v.생존확률, 개월: v.개월, 중앙값: v.중앙값, 하위10: v.하위10, 표본경로: [], 위기월: v.위기월, 최저월: v.최저월} : null);
}
function hmDefaults() { const r = D.바꿔보기.범위; return {own: 0, term: r.term.지금, sales: 1}; }
function hmIsDefault() { if (!D.바꿔보기 || !D.바꿔보기.범위) return true; const d = hmDefaults(); return HM.own === d.own && HM.term === d.term && Math.abs(HM.sales - d.sales) < 1e-9; }
const hmCombo0 = () => D.조합.기본 || D.조합.확인시;
const hmPeriod = m => m == null ? '' : m % 12 === 0 ? (m / 12) + '년' : m + '개월';
const hmToneP = p => { const r = HM_RULE.버틸가능성; return p == null ? 'none' : p >= r.좋음 ? 'good' : p >= r.주의 ? 'warn' : 'bad'; };
const hmTone = p => D.재검토 ? HM_RULE.재검토면 : hmToneP(p);      // 상태: good / warn / bad / none (기준은 맨 위 HM_RULE)
const hmFree = () => { const x = D.요약 && D.요약.월여유현금; return x && x.값 > 0 ? x : null; };
const hmRt = v => String(+(+v).toFixed(2));                      // 금리 표기: 7.15 → 7.15, 9.50 → 9.5
function hmPay(v) {              // 월 상환액 표기: 1,000만 원 아래는 소수 첫째 자리까지 (표기만 다르고 값은 그대로)
  if (v == null) return '-';
  const r = Math.round(v * 10) / 10;
  return r < 1000 && r % 1 !== 0 ? r.toFixed(1) + '만 원' : won(v);
}
function hmPaySub(v) {           // 월 상환액 옆 맥락: 한 달 여유 현금의 몇 %
  const f = hmFree(); if (!f || v == null) return '가장 많이 내는 달 기준';
  return `한 달 여유 현금의 <b>${Math.round(v / f.값 * 100)}%</b>${dot(f.표시, '월 상환액(가장 많이 내는 달) ÷ 한 달 여유 현금 ' + won(f.값) + '. ' + (f.출처 || ''))}`;
}
function hmLoanSub(v, n) {       // 대출 옆 맥락: 필요 자금의 몇 %
  return (D.총필요 && v != null ? `필요 자금의 <b>${Math.round(v / D.총필요 * 100)}%</b>` : '매물 확정 전 참고 금액') + (n ? ` · 상품 ${n}개` : '');
}

/* ---------- 첫 화면 ① 결론 한 줄 + 게이지 ---------- */
function hmRateHtml() {          // 결론 아래 회색 한 줄: 지금 어떤 금리 기준인지
  const S = D.시연금리, tip = S ? dot(S.표시 || '시연용', S.안내 || '실제 핀다 연동이 없어 넣은 시연용 금리예요') : '';
  const back = k => ` <button type="button" class="hm-back" data-hm="${k}">처음으로</button>`;
  if (HM.cmp === 'busy') return '<span class="hm-wait">조건을 비교하고 있어요…</span>';
  if (HM.cmp === 'on' && S) return `조건 비교 결과 금리 <b>${hmRt(S.조회.금리)}%</b> 적용 · 시연용(실제 핀다 연동 아님)${S.조회.총이자 != null ? ' · 총이자 ' + won(S.조회.총이자) : ''}${tip}${back('cmp0')}`;
  if (HM.rate && HM.rate.입력금리) { const x = HM.rate.입력금리; return `입력한 금리 <b>${hmRt(x.금리 != null ? x.금리 : HM.rateIn)}%</b> 기준${x.총이자 != null ? ' · 총이자 ' + won(x.총이자) : ''}${back('rate0')}`; }
  if (S && S.예측 && S.예측.금리 != null) return `핀다 AI 예측 금리 <b>${hmRt(S.예측.금리)}%</b> 기준 · 시연용${tip}`;
  return '';
}
function hmRateLine() { const l = $('#hm-rl'); if (!l) return; const h = hmRateHtml(); l.innerHTML = h; l.hidden = !h; }
function hmHero(W) {
  const k = D.결론 || {}, R = 50, C = 2 * Math.PI * R, v = hmSim(), has = !!W, tone = hmTone(has ? W.생존확률 : null), rl = hmRateHtml();
  return `<section class="hm-hero hm-t-${tone}" id="hm-hero">
    <div class="hm-gauge ${has ? '' : 'off'}" id="hm-g" data-c="${C}">
      <svg viewBox="0 0 120 120" role="img" aria-label="버틸 가능성 게이지"><circle class="bg" cx="60" cy="60" r="${R}"/><circle class="fg" id="hm-gf" cx="60" cy="60" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>
      <div class="c">${has ? `<b class="n"><span id="hm-gn">0.0</span><small>%</small></b>` : `<b class="t">${v ? '보완 중' : '계산 전'}</b>`}<em id="hm-gc">${HM_RULE.라벨[tone]}</em></div>
    </div>
    <div class="hm-main">
      <div class="hm-q"><span id="hm-q">${has ? hmPeriod(W.개월) + ' ' : ''}버틸 가능성</span>${has ? dot('가정', '월별 잔고를 여러 번 돌려 한 번도 0 아래로 내려가지 않은 비율(생존 확률)이에요. 가정이 많은 값이라 참고로 봐 주세요') : ''}${D.참고용 ? '<span class="hm-tag">참고용 · 매물 확정 전</span>' : ''}<span class="hm-chip" id="hm-chip"></span></div>
      <p class="hm-conc">${esc(k.한줄 || (has ? '' : '매물이 정해지면 계산해요'))}${k.근거 ? dot('가정', k.근거) : ''}</p>
      <p class="hm-rl" id="hm-rl" ${rl ? '' : 'hidden'}>${rl}</p>
    </div>
  </section>`;
}
/* ---------- 첫 화면 ② 핵심 숫자 3개 ---------- */
function hmK3() {
  const c = hmCombo0(), f = D.자금 && D.자금['총 필요 자금'];
  const card = (l, val, sub) => `<div class="hm-k"><div class="l">${l}</div><div class="v">${val}</div><div class="s">${sub}</div></div>`;
  return `<section class="hm-k3">
    ${card('필요 자금', D.총필요 ? cnt(D.총필요, 'won') + (f ? dot(f.표시, f.출처) : '') : '매물 확정 전', D.총필요 ? `대출 ${won(D.부족자금)} + 자기자본 ${won(D.총필요 - D.부족자금)}` : '매물이 정해지면 계산해요')}
    ${card('추천 대출', c ? `<span id="hm-loan">${won(c.금액)}</span>` : '없음', c ? `<span id="hm-loanc">${hmLoanSub(c.금액, c.rows.length)}</span>` : '조건에 맞는 조합이 없어요')}
    ${card('월 상환액', c ? `<span id="hm-pay">${hmPay(c.최대월)}</span>` : '-', c ? `<span id="hm-payc">${hmPaySub(c.최대월)}</span>` : '')}
  </section>`;
}
/* ---------- 첫 화면 ③ 기능 카드 4개 (제목 + 핵심 한 마디) ---------- */
function hmFeatures() {
  const out = [], card = (key, ic, title, big) => out.push(`<button type="button" class="hm-f" data-hm="${key}"><i>${ic}</i><span><b>${title}</b><small>${big}</small></span><em>${HM_IC.go}</em></button>`);
  const r = D.역산;
  if (r) {
    let best = null;
    (r.레버 || []).forEach(l => { if (!l.해당없음) (l.단계 || []).forEach(s => { if (!s.안전기준초과 && (!best || s.생존확률 > best.s.생존확률)) best = {l, s}; }); });
    const flat = r.거의그대로 != null ? r.거의그대로 : !best || best.s.생존확률 - r.기준 < (r.의미있는차이 || 0.01);
    card('rev', HM_IC.up, '버틸 가능성 올리기', flat || !best ? '조건을 바꿔도 거의 그대로' : `${hmP1(r.기준)}% → ${hmP1(best.s.생존확률)}%`);
  }
  const x = D.세금;
  if (x) {
    const list = x.시나리오 || [], ok = list.filter(s => s.상태 === '가능'), low = x.최저세금 || (ok.length ? ok.reduce((a, b) => b.세금합계 < a.세금합계 ? b : a).이름 : x.추천);
    const sel = list.find(s => s.이름 === low);
    card('tax', HM_IC.tax, '세금 비교', sel ? `가장 적은 방식 연 ${won(sel.세금합계)}` : '방식별 세금 보기');
  }
  const f = D.대환;
  if (f) {
    const sv = f.핵심 ? f.핵심.총이자절약_수수료반영 : null;
    card('refi', HM_IC.swap, '대출 갈아타기', sv == null || !f.상품 ? '갈아탈 상품이 없어요' : sv >= 0 ? `총이자 ${won(sv)} 절약` : `총비용 ${won(-sv)} 늘어요`);
  }
  const a = D.출점후;
  if (a) {
    const p0 = a.처음생존확률, p1 = a.지금생존확률;
    card('after', HM_IC.care, '출점 후 관리', p1 != null ? `${a.개월수 ? a.개월수 + '개월 뒤 ' : ''}${p0 != null ? pct(p0, 0) + ' → ' : ''}${pct(p1, 0)}` : '실제 매출로 다시 계산');
  }
  return out.length ? `<section class="hm-fs" style="--n:${out.length}">${out.join('')}</section>` : '';
}
/* ---------- 첫 화면 ④ 버튼 ---------- */
function hmAct(W) {
  const S = D.시연금리, z = D.위험 && D.위험.금리범위, pp = x => x == null ? '-' : hmP1(x) + '%';
  const rg = z && z.범위있음 && ((z.최고 || {}).생존확률 != null || (z.최저 || {}).생존확률 != null) ? `<span class="hm-rg">최고 금리면 ${pp((z.최고 || {}).생존확률)} · 최저 금리면 ${pp((z.최저 || {}).생존확률)}</span>` : '';
  const rate = API && W ? `<details class="hm-rd" id="hm-rd" ${HM.rdOpen ? 'open' : ''}><summary>다른 금리로 보기</summary>
      <form class="hm-rf" id="hm-rf" novalidate><span class="in"><input type="number" id="hm-ri" min="0.1" max="30" step="0.1" inputmode="decimal" placeholder="예: 6.5" aria-label="금리(%)" value="${HM.rateIn || ''}"><em>%</em></span><button type="submit">다시 계산</button>${rg}</form></details>` : '';
  return `<section class="hm-act" id="hm-act">
    <div class="hm-bt">
      <button type="button" class="pri" id="hm-cmp" ${S && S.조회 && W ? 'data-hm="cmp"' : 'data-demo="limit"'}>사업자대출 조건 비교하기</button>
      ${D.대환 ? '<button type="button" class="sub" data-demo="refi">대출 갈아타기</button>' : ''}
    </div>
    ${rate}
    <div class="hm-am"><span id="dmsg">${esc(DEMOMSG)}</span><span id="hm-rmsg"></span></div>
    <p class="hm-disc">${HM_DISC}</p>
  </section>`;
}

/* ---------- 아래 탭 ---------- */
function hmSliders() {
  if (!D.바꿔보기 || !D.바꿔보기.범위) return '';
  if (!API) return `<div class="hm-sl off"><span>서버로 열면 자기자본·대출 기간·월 매출을 바꿔 볼 수 있어요</span></div>`;
  const r = D.바꿔보기.범위, ti = Math.max(0, r.term.선택.indexOf(HM.term));
  return `<div class="hm-sl" id="hm-sl">
    <div class="hm-slh"><span class="hm-live" id="hm-live"></span><button type="button" class="hm-reset" data-hm="reset">처음으로</button></div>
    <div class="hm-slg">
      <label><span class="l">자기자본 더 넣기</span><output id="hm-o-own"></output><input type="range" id="hm-own" min="${r.own.최소}" max="${r.own.최대}" step="${r.own.단계}" value="${HM.own}"></label>
      <label><span class="l">대출 기간</span><output id="hm-o-term"></output><input type="range" id="hm-term" min="0" max="${r.term.선택.length - 1}" step="1" value="${ti}"></label>
      <label><span class="l">월 매출${dot('가정', '상권 매출구간 ' + r.sales.기준하한.toLocaleString('ko-KR') + '~' + r.sales.기준상한.toLocaleString('ko-KR') + '만 원에 배율을 곱해 다시 계산해요')}</span><output id="hm-o-sales"></output><input type="range" id="hm-sales" min="${r.sales.최소}" max="${r.sales.최대}" step="${r.sales.단계}" value="${HM.sales}"></label>
    </div>
    <div class="hm-fig" id="hm-fig"></div><div class="hm-err" id="hm-err"></div>
  </div>`;
}
function hmChartCard(W) {
  if (!W) return '';
  return `<div class="hm-ch"><div class="hm-h"><h2>월별 잔고</h2><span class="hm-cl"><span><i class="m"></i>보통의 경우</span><span><i class="d"></i>안 좋은 경우</span>${dot('가정', '보통의 경우는 여러 번 돌린 결과의 가운데 값(중앙값), 안 좋은 경우는 아래에서 10% 지점(하위 10%)이에요. 옅은 선은 여러 번 돌려 본 예예요')}</span></div>
    <div class="hm-chart" id="hm-cb"></div><p class="hm-cn hm-cnote"></p></div>`;
}
function hmCombo() {
  const c = hmCombo0();
  if (!c || !c.rows.length) return `<p class="hm-empty">조건에 맞는 조합이 없어요</p>`;
  const sum = c.rows.reduce((a, r) => a + r.금액, 0) || 1;
  return `<div class="hm-bar">${c.rows.map((r, i) => `<i style="width:${r.금액 / sum * 100}%;background:${HM_SEG[i % 4]}" title="${esc(r.상품명)} ${won(r.금액)}"></i>`).join('')}</div>
    <ul class="hm-prod">${c.rows.map((r, i) => `<li><i style="background:${HM_SEG[i % 4]}"></i><div><b>${esc(r.상품명)}</b><small>${esc(r.금융사)} · ${r.기간}개월${r.적용금리 != null ? ' · 연 ' + (+r.적용금리).toFixed(2) + '%' : ''}</small></div><span>${won(r.금액)}</span></li>`).join('')}</ul>
    <div class="hm-row2"><span>총이자 <b>${won(c.총이자)}</b>${dot('가정', '금리는 범위 중간값, 기간은 조합의 기간으로 계산한 이자 합계예요')}</span><span>첫 달 <b>${won(c.첫달)}</b></span>${c.선택 && c.선택.이유 ? `<span>고른 이유${dot('', c.선택.이유)}</span>` : ''}<button type="button" class="hm-lnk" data-step="4">4단계에서 보기</button></div>`;
}
function hmFunds() {
  const f = D.자금; if (!f) return `<p class="hm-empty">매물이 정해지면 항목별로 보여 드려요</p>`;
  const items = Object.entries(f).filter(([k, x]) => k !== '총 필요 자금' && x && x.값 > 0), sum = items.reduce((a, [, x]) => a + x.값, 0) || 1;
  return `<div class="hm-bar big" role="img" aria-label="항목별 필요 자금">${items.map(([k, x], i) => `<i style="width:${x.값 / sum * 100}%;background:${HM_SEG[i % 4]}" title="${esc(k)} ${won(x.값)}"></i>`).join('')}</div>
    <ul class="hm-leg">${items.map(([k, x], i) => `<li><i style="background:${HM_SEG[i % 4]}"></i><span>${esc(k)}${hmGdot(x.표시, x.출처)}</span><b>${won(x.값)}</b><em>${Math.round(x.값 / sum * 100)}%</em></li>`).join('')}</ul>
    <p class="hm-gl"><i class="hm-g-data"></i>데이터<i class="hm-g-est"></i>추정<i class="hm-g-asm"></i>가정</p>`;
}
function hmOpts() {              // 선택지 비교: 나란히 놓은 카드. 숫자는 D.선택지 그대로
  const os = D.선택지 || []; if (!os.length) return '';
  const crit = D.선택지기준 || {}, pick = crit.추천 || null, sug = crit.대안제안 || null;
  return `<div class="hm-os" style="--n:${os.length}">${os.map(o => o.해당없음 ? `<div class="hm-o na"><b>${esc(o.이름)}</b><small>${esc(o.설명 || '')}</small><p>해당 없음 · ${esc(o.해당없음)}</p></div>` : (() => {
    const p = o.생존확률;
    return `<div class="hm-o ${o.이름 === pick || o.이름 === sug ? 'pick' : ''}"><b>${esc(o.이름)}${o.이름 === pick ? ' <span class="hm-tag">추천</span>' : ''}${o.이름 === sug ? ' <span class="hm-tag">대안 제안</span>' : ''}</b><small>${esc(o.설명 || '')}</small>
      <div class="pv"><span>버틸 가능성</span><b>${p == null ? '-' : pct(p)}</b></div><div class="pb"><i style="width:${p == null ? 0 : Math.max(1.5, p * 100)}%"></i></div>
      <dl><div><dt>필요 자금</dt><dd>${won(o.총필요자금)}</dd></div><div><dt>대출</dt><dd>${won(o.대출금액)}</dd></div><div><dt>월 상환액</dt><dd>${o.월최대상환 == null ? '-' : won(o.월최대상환)}</dd></div></dl></div>`; })()).join('')}</div>
    <details class="hm-dt"><summary>추천 이유와 자세한 표</summary>${optionBlock()}</details>`;
}
function hmMore() {              // 자세히 보기: 모두 접어 둔다. 하나씩 펼쳐 본다
  const c = hmCombo0(), g = D.진단, k = D.결론 || {}, todo = todoItems(), f = D.자금 && D.자금['총 필요 자금'], A = [];
  const add = (key, title, hint, body) => { if (body) A.push(`<details class="hm-ac" id="hm-d-${key}" data-ac="${key}" ${HM.open[key] ? 'open' : ''}><summary><b>${title}</b><span>${hint || ''}</span></summary><div class="hm-ab">${body}</div></details>`); };
  add('combo', '추천 대출 조합', c ? won(c.금액) + ' · 상품 ' + c.rows.length + '개' : '없음', hmCombo());
  add('funds', '필요 자금', f ? won(f.값) : '매물 확정 전', hmFunds());
  add('area', '상권 위험도', g ? esc(g.판정) : '확인 필요', g ? `<p class="hm-ln">${g.연폐업률 != null ? `연 폐업률 <b>${pct(g.연폐업률)}</b>${dot('', g.연폐업률출처)}` : '폐업률 데이터가 없어요'} <button type="button" class="hm-lnk" data-step="2">2단계에서 보기</button></p>` : '');
  add('ai', 'AI 설명', '', aiBlock());
  add('opt', '선택지 비교', (D.선택지 || []).length ? D.선택지.length + '가지' : '', hmOpts());
  add('todo', '확인 필요', todo.length + '개', todo.length ? `<ul class="ck">${todo.map(([a, b]) => `<li><label><input type="checkbox"><span>${esc(a)}<small>${esc(b)}</small></span></label></li>`).join('')}</ul>` : '');
  add('rule', '판단 근거', D.규칙.length + '개', D.규칙.length ? `<div class="dl">${D.규칙.map(r => `<div data-rule="${esc(r.번호)}"><span><span class="hm-tag">${esc(ruleLabel(r.번호))}</span></span><span>${esc(r.내용)}</span></div>`).join('')}</div>` : '');
  return `${k.다음행동 ? `<p class="hm-next"><b>다음 행동</b>${esc(k.다음행동)}</p>` : ''}<div class="hm-acc">${A.join('')}</div>`;
}
function hmTabs(W) {
  const T = [], sl = hmSliders() + hmChartCard(W);
  if (sl) T.push(['sl', '직접 바꿔 보기', sl]);
  const x6 = x6Block(); if (x6) T.push(['x6', '더 살펴보기', x6]);
  T.push(['more', '자세히 보기', hmMore()]);
  T.push(['qa', '물어보기', '<div id="qa"></div>']);
  if (!T.some(t => t[0] === HM.tab)) HM.tab = T[0][0];
  return `<section class="hm-card hm-tabs" id="hm-tabs">
    <div class="hm-tb" role="tablist">${T.map(([k, n]) => `<button type="button" role="tab" data-hmtab="${k}" aria-selected="${k === HM.tab}">${n}</button>`).join('')}</div>
    ${T.map(([k, , h]) => `<div class="hm-pn hm-pn-${k}" data-pn="${k}" role="tabpanel" ${k === HM.tab ? '' : 'hidden'}>${h}</div>`).join('')}
  </section>`;
}

/* ---------- 6단계 화면 ---------- */
function p6() {
  if (HM.D !== D) { clearTimeout(HM.cmpT); HM = {D, res: null, seq: 0, timer: 0, prob: null, cs: null, raf: 0, tab: null, rate: null, cmp: null, open: {}}; if (D.바꿔보기 && D.바꿔보기.범위) Object.assign(HM, hmDefaults()); }
  HM.cs = null; HM.prob = null;
  const s = D.요약, W = hmW();
  setTimeout(hmInit, 0);
  return `<div class="hm" id="hm">
    <div class="hm-fold" id="hm-fold">
      <div class="hm-top"><span class="kicker">6 / 6 · 결과 요약</span><h1>${esc(s.관심지역 || s.지역)} ${esc(s.업종)} ${esc(s.희망용도 || '')}</h1><button type="button" class="hm-lnk hm-prev" data-step="5">이전 단계</button></div>
      ${hmHero(W)}
      ${hmK3()}
      ${hmFeatures()}
      ${hmAct(W)}
    </div>
    ${hmTabs(W)}
    <p class="hm-foot">기준일 ${esc(D.기준일)} · 모두 가상 데이터 · 버튼은 시연용이에요</p>
  </div>`;
}

/* ---------- 그린 뒤: 게이지, 그래프, 슬라이더 ---------- */
function hmFold() {              // 넓은 화면에서는 첫 화면이 창 높이를 채우게 해서 탭이 그 아래로 가게 한다
  const f = $('#hm-fold'); if (!f) return;
  f.style.minHeight = '';
  if (innerWidth <= 1000 || innerWidth > 1100 || innerHeight < 620) return;      // 1100px보다 넓으면 2단 배치라 채울 필요가 없다
  let y = 0, e = f; while (e) { y += e.offsetTop; e = e.offsetParent; }
  const h = innerHeight - y - 14, n = f.offsetHeight;
  if (h > n) f.style.minHeight = Math.min(h, n + 220) + 'px';
}
function hmInit() {
  const g = $('#hm-g'); if (!g || step !== 6 || view !== 'owner') return;
  const W = hmW(), S = D.시연금리;
  hmFold();
  if (W) { hmGauge(W.생존확률, 0); hmChartTo(W, false); hmNote(W); hmMetrics(W); }
  if ($('#hm-sl')) { hmLabels(); hmFig(W); }
  if (HM.cmp === 'on' && S && S.조회 && W) hmCmpOn(true);
  else if (HM.cmp === 'busy') hmCmpBusy(true);
  else if (HM.rate) hmRateApply(HM.rate, true);
  const cb = $('#hm-cb');
  if (cb) { cb.addEventListener('mousemove', hmHover); cb.addEventListener('mouseleave', () => { const t = $('#hm-tp'); if (t) t.classList.remove('on'); const l = $('#hm-hl'); if (l) l.setAttribute('opacity', 0); }); }
}
function hmToneSet(p) {
  const t = hmTone(p), hero = $('#hm-hero'), b = $('#hm-gc'); if (!hero) return;
  hero.className = hero.className.replace(/hm-t-\w+/, 'hm-t-' + t);
  if (b) b.textContent = HM_RULE.라벨[t];
}
function hmGauge(to, from) {
  const f = $('#hm-gf'), n = $('#hm-gn'), g = $('#hm-g'); if (!f || !n) return;
  const C = +g.dataset.c; if (from == null) from = HM.prob == null ? 0 : HM.prob;
  HM.prob = to; hmToneSet(to);
  requestAnimationFrame(() => requestAnimationFrame(() => { f.style.strokeDashoffset = C * (1 - to); }));
  const t0 = performance.now(), dur = 800, id = ++HM.gid || (HM.gid = 1);
  const tick = t => { if (HM.gid !== id || !n.isConnected) return; const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); n.textContent = hmP1(from + (to - from) * e); if (k < 1) requestAnimationFrame(tick); else n.textContent = hmP1(to); };
  requestAnimationFrame(tick);
}
function hmChipShow(diff) {
  const c = $('#hm-chip'); if (!c) return;
  const d = Math.round(diff * 1000) / 10;
  c.textContent = d === 0 ? '거의 그대로' : (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1) + '%p';
  c.className = 'hm-chip ' + (d > 0 ? 'up' : d < 0 ? 'dn' : 'eq');
  void c.offsetWidth; c.classList.add('on');
  clearTimeout(HM.chipT); HM.chipT = setTimeout(() => c.classList.remove('on'), 2200);
}
function hmNote(W) {
  const t = W.위기월 ? `보통의 경우 잔고가 ${W.위기월}개월차에 0 아래로 내려가요` : `보통의 경우 잔고가 ${hmPeriod(W.개월)} 동안 0 아래로 내려가지 않아요`;
  $$('.hm-cnote').forEach(n => { n.textContent = t; });
  const q = $('#hm-q'); if (q) q.textContent = hmPeriod(W.개월) + ' 버틸 가능성';
}
function hmLabels() {
  const r = D.바꿔보기.범위, o = (id, t) => { const e = $(id); if (e) e.textContent = t; };
  const r10 = x => (Math.round(x / 10) * 10).toLocaleString('ko-KR');
  o('#hm-o-own', HM.own > 0 ? '+' + won(HM.own) : '더 넣지 않음');
  o('#hm-o-term', HM.term + '개월' + (HM.term === r.term.지금 ? ' (지금)' : ''));
  o('#hm-o-sales', `약 ${r10(r.sales.기준하한 * HM.sales)}~${r10(r.sales.기준상한 * HM.sales)}만 원${Math.abs(HM.sales - 1) < 1e-9 ? ' (지금)' : ' · ' + Math.round(HM.sales * 100) + '%'}`);
  const rs = $('.hm-reset'); if (rs) rs.disabled = hmIsDefault();
}
function hmPaySet(v) { const b = $('#hm-pay'), bc = $('#hm-payc'); if (b) b.textContent = hmPay(v); if (bc) bc.innerHTML = hmPaySub(v); }
function hmMetrics(W) {          // 핵심 숫자: 추천 대출, 월 상환액 (바꿔 본 결과가 있으면 그 값)
  const c = hmCombo0(); if (!c) return;
  const pay = (W && W.월상환) || {}, a = $('#hm-loan'), ac = $('#hm-loanc');
  const loan = HM.res && W ? W.대출금액 : c.금액, pm = HM.res && pay.최대 != null ? pay.최대 : c.최대월;
  if (a) a.textContent = won(loan); if (ac) ac.innerHTML = hmLoanSub(loan, HM.res ? 0 : c.rows.length);
  hmPaySet(pm);
}
function hmFig(W) {
  const f = $('#hm-fig'), lv = $('#hm-live'); if (!f || !W) return;
  const base = W.기준생존확률 != null ? W.기준생존확률 : D.바꿔보기.생존확률;
  if (lv) lv.innerHTML = `버틸 가능성 <b>${hmP1(W.생존확률)}%</b>${HM.res ? ` <em>처음 ${hmP1(base)}%</em>` : ' <em>움직이면 바로 다시 계산해요</em>'}`;
  const pay = W.월상환 || {}, terms = (W.대출기간 || []).join('·');
  f.innerHTML = `<span>대출 <b>${won(W.대출금액)}</b></span><span>월 상환액 <b>${pay.최대 != null ? hmPay(pay.최대) : '-'}</b>${pay.첫달 != null && Math.round(pay.첫달) !== Math.round(pay.최대) ? ` (첫 달 ${won(pay.첫달)})` : ''}</span>${terms ? `<span>기간 <b>${terms}개월</b></span>` : ''}${W.자기자본방식 ? `<span>더 넣은 돈 <b>${esc(W.자기자본방식)}</b></span>` : ''}`;
}
function hmApply(W, chip) {      // 슬라이더 결과를 화면에 반영. 금리 비교·입력 상태는 처음으로 돌린다
  const prev = HM.prob;
  hmRateClear(); hmCmpClear();
  hmGauge(W.생존확률); hmChartTo(W, true); hmNote(W); hmFig(W); hmMetrics(W); hmRateLine();
  if (chip && prev != null) hmChipShow(W.생존확률 - prev);
}
function hmAsk() {
  const seq = ++HM.seq, err = $('#hm-err'), g = $('#hm-g'), me = HM;
  if (err) err.textContent = '';
  if (hmIsDefault()) { HM.res = null; if (g) g.classList.remove('busy'); hmApply(D.바꿔보기, true); return; }
  if (g) g.classList.add('busy');
  const d = hmDefaults();
  fetch('/api/whatif', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({id: D.id, live: !!D.실시간, own: HM.own, term: HM.term === d.term ? null : HM.term, sales: HM.sales})})
    .then(r => r.json()).then(j => {
      if (me !== HM || seq !== HM.seq) return;            // 늦게 온 답은 버린다
      if (g) g.classList.remove('busy');
      if (!j || j.오류 || j.생존확률 == null) { if (err) err.textContent = (j && j.오류) || '다시 계산하지 못했어요'; return; }
      HM.res = j; hmApply(j, true);
    }).catch(() => { if (me !== HM || seq !== HM.seq) return; if (g) g.classList.remove('busy'); if (err) err.textContent = '서버에 연결하지 못했어요'; });
}
function hmSlReset() {           // 슬라이더를 처음 값으로 (서버에 묻지 않는다. 처음 값은 D.바꿔보기에 있다)
  if (!D.바꿔보기 || !D.바꿔보기.범위) return;
  Object.assign(HM, hmDefaults()); HM.res = null; ++HM.seq; clearTimeout(HM.timer);
  const r = D.바꿔보기.범위, set = (id, v) => { const el = $(id); if (el) el.value = v; };
  set('#hm-own', HM.own); set('#hm-term', r.term.선택.indexOf(HM.term)); set('#hm-sales', HM.sales);
  if ($('#hm-sl')) hmLabels();
  const W = hmW(), g = $('#hm-g'); if (g) g.classList.remove('busy');
  if (W) { hmChartTo(W, true); hmNote(W); hmFig(W); }
}
function hmBase() {              // 예측 금리 기준(처음) 숫자로 되돌린다
  const W = hmW(); if (!W) return;
  hmGauge(W.생존확률); hmMetrics(W); hmRateLine();
}

/* ---------- 사업자대출 조건 비교하기 (시연: D.시연금리.조회를 그대로 보여 준다. 계산하지 않는다) ---------- */
function hmCmpBusy(on) { const b = $('#hm-cmp'), g = $('#hm-g'); if (b) b.classList.toggle('busy', on); if (g) g.classList.toggle('busy', on); }
function hmCmpClear() { if (!HM.cmp) return; clearTimeout(HM.cmpT); HM.cmp = null; hmCmpBusy(false); }
function hmCmpOn(quiet) {
  const q = D.시연금리.조회;
  if (HM.rate) hmRateClear();
  if (HM.res || !hmIsDefault()) hmSlReset();
  const W = hmW(), prev = W ? W.생존확률 : HM.prob;
  HM.cmp = 'on'; hmCmpBusy(false);
  if (q.생존확률 != null) { hmGauge(q.생존확률, quiet ? 0 : undefined); if (!quiet && prev != null && Math.abs(q.생존확률 - prev) >= 0.0005) hmChipShow(q.생존확률 - prev); }
  if (W) hmMetrics(W);
  if (q.월최대상환 != null) hmPaySet(q.월최대상환);
  hmRateLine();
}
function hmCmp() {
  const S = D.시연금리, me = HM; if (!S || !S.조회 || HM.cmp === 'busy') return;
  if (HM.cmp === 'on') { hmCmpClear(); hmBase(); return; }
  HM.cmp = 'busy'; hmCmpBusy(true); hmRateLine(); hmRateMsg('');
  HM.cmpT = setTimeout(() => { if (me !== HM || me.cmp !== 'busy') return; if (!$('#hm-g')) { me.cmp = null; return; } hmCmpOn(false); }, 1200);
}

/* ---------- 다른 금리로 보기 (/api/rate. 계산은 서버가 한다) ---------- */
function hmRateMsg(t) { const m = $('#hm-rmsg'); if (m) m.textContent = t || ''; }
function hmRateClear() {
  if (!HM.rate) return; HM.rate = null; HM.rateIn = '';
  const i = $('#hm-ri'); if (i) i.value = ''; hmRateMsg('');
}
function hmRateApply(j, quiet) {
  const x = j.입력금리 || {}, prev = HM.prob;
  if (x.생존확률 != null) { hmGauge(x.생존확률); if (!quiet && prev != null) hmChipShow(x.생존확률 - prev); }
  if (x.월최대상환 != null) hmPaySet(x.월최대상환);
  hmRateLine();
}
function hmRateAsk() {
  const i = $('#hm-ri'), v = i ? +i.value : NaN, g = $('#hm-g'), me = HM, seq = ++HM.rseq || (HM.rseq = 1);
  if (!(v >= 0.1 && v <= 30)) { hmRateMsg('금리는 0.1~30% 사이로 넣어 주세요'); return; }
  if (HM.cmp === 'busy') { hmCmpClear(); hmRateLine(); }
  HM.rateIn = String(v); hmRateMsg('다시 계산하고 있어요'); if (g) g.classList.add('busy');
  const done = () => { if (g) g.classList.remove('busy'); };
  fetch('/api/rate', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({id: D.id, live: !!D.실시간, rate: v})})
    .then(r => { if (r.status === 404 || r.status === 405 || r.status === 501) throw {soon: true}; return r.json(); })
    .then(j => {
      if (me !== HM || seq !== HM.rseq) return; done();
      if (!j || j.오류 || !j.입력금리) { hmRateMsg((j && j.오류) || '다시 계산하지 못했어요'); return; }
      if (HM.res || !hmIsDefault()) hmSlReset();
      hmCmpClear(); HM.rate = j; hmRateMsg(''); hmRateApply(j);
    }).catch(e => { if (me !== HM || seq !== HM.rseq) return; done(); hmRateMsg(e && e.soon ? '아직 준비 중이에요' : '서버에 연결하지 못했어요'); });
}
document.addEventListener('submit', e => { if (e.target.id !== 'hm-rf') return; e.preventDefault(); hmRateAsk(); });
document.addEventListener('toggle', e => {       // 펼친 항목을 기억해서 화면을 다시 그려도 그대로 둔다
  const t = e.target; if (!t || !t.matches) return;
  if (t.id === 'hm-rd') HM.rdOpen = t.open;
  else if (t.matches('.hm-ac') && HM.open) HM.open[t.dataset.ac] = t.open;
}, true);

/* ---------- 탭 ---------- */
function hmOpen(key) { const d = $('#hm-d-' + key); if (d) { d.open = true; if (HM.open) HM.open[key] = true; } return d; }
function hmTab(k, scroll, byUser) {
  if (k === 'more' && !byUser && $('[data-hmtab="x6"]')) k = 'x6';      // 기능 카드·갈아타기·features.js가 부르면 '더 살펴보기' 탭을 연다
  if (!$(`[data-hmtab="${k}"]`)) return;
  HM.tab = k;
  $$('[data-hmtab]').forEach(b => b.setAttribute('aria-selected', b.dataset.hmtab === k));
  $$('.hm-pn').forEach(p => { p.hidden = p.dataset.pn !== k; });
  if (k === 'sl') { const W = hmW(); if (HM.cs) hmDraw(HM.cs); else if (W) hmChartTo(W, false); }
  if (k === 'qa') drawQA();
  const el = $('#hm-tabs');
  if (scroll && el && el.getBoundingClientRect().top > 140) el.scrollIntoView({behavior: 'smooth', block: 'start'});
}
function hmGoX6() { hmTab('x6', true); }
document.addEventListener('input', e => {
  const id = e.target.id; if (id !== 'hm-own' && id !== 'hm-term' && id !== 'hm-sales') return;
  const r = D.바꿔보기.범위;
  if (id === 'hm-own') HM.own = +e.target.value;
  else if (id === 'hm-term') HM.term = r.term.선택[+e.target.value];
  else HM.sales = Math.round(+e.target.value * 100) / 100;
  hmLabels(); clearTimeout(HM.timer); HM.timer = setTimeout(hmAsk, 150);
});
document.addEventListener('click', e => {
  if (!$('#hm')) return;
  const tb = e.target.closest('[data-hmtab]'); if (tb) { hmTab(tb.dataset.hmtab, true, true); return; }
  if (e.target.closest('[data-demo="refi"]')) { hmGoX6(); return; }     // index.html이 X6을 'refi'로 바꾼 뒤에 연다
  if (e.target.closest('[data-scroll]')) { hmTab('more', false, true); const d = hmOpen('opt'); if (d) d.scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
  const t = e.target.closest('[data-hm]'); if (!t) return;
  const k = t.dataset.hm;
  if (k === 'cmp') { hmCmp(); return; }
  if (k === 'cmp0') { hmCmpClear(); hmBase(); return; }
  if (k === 'rate0') { hmRateClear(); hmBase(); return; }
  if (k === 'reset') {
    Object.assign(HM, hmDefaults()); const r = D.바꿔보기.범위, set = (id, v) => { const el = $(id); if (el) el.value = v; };
    set('#hm-own', HM.own); set('#hm-term', r.term.선택.indexOf(HM.term)); set('#hm-sales', HM.sales);
    hmLabels(); clearTimeout(HM.timer); hmAsk(); return;
  }
  if (k === 'after') { view = 'after'; dir = 1; render(); scrollTo({top: 0}); return; }
  if (k === 'rev' || k === 'tax' || k === 'refi') { X6 = k; x6Draw(); hmGoX6(); }
});
addEventListener('resize', () => { hmFold(); if (HM.cs && $('#hm-cb') && !$('#hm-cb').closest('[hidden]')) hmDraw(HM.cs); });

/* ---------- 잔고 그래프 ---------- */
function hmGeom(S) {
  const box = $('#hm-cb'), W = Math.max(280, box.clientWidth), H = W < 420 ? 210 : 236, L = 6, R = 6, T = 14, B = 28, n = S.med.length;
  const base = S.med.concat(S.low, [0]), lo = Math.min(...base), hi = Math.max(...base), span = (hi - lo) || 1;
  let pmin = lo, pmax = hi; S.paths.forEach(p => p.forEach(v => { if (v < pmin) pmin = v; if (v > pmax) pmax = v; }));
  const lo2 = Math.max(pmin, lo - span * .6), hi2 = Math.min(pmax, hi + span * .6);      // 표본 경로가 너무 멀리 가면 잘라서 가운데 선이 보이게
  return {W, H, L, R, T, B, n, x: i => L + (W - L - R) * i / Math.max(1, n - 1), y: v => T + (H - T - B) * (1 - (v - lo2) / ((hi2 - lo2) || 1))};
}
function hmDraw(S) {
  const box = $('#hm-cb'); if (!box) return;
  const G = hmGeom(S), {W, H, L, R, T, B, n, x, y} = G;
  const path = a => a.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const stepM = n > 60 ? 24 : n > 24 ? 12 : 6, ticks = []; for (let m = stepM; m <= n; m += stepM) ticks.push(m);
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="월별 잔고 그래프"><defs><clipPath id="hm-cp"><rect x="0" y="${T - 4}" width="${W}" height="${H - T - B + 8}"/></clipPath></defs>
    ${ticks.map(m => `<line x1="${x(m - 1)}" x2="${x(m - 1)}" y1="${T}" y2="${H - B}" stroke="#EEEFF4"/><text x="${x(m - 1)}" y="${H - 8}" font-size="12" fill="#8B90A0" text-anchor="${m === n ? 'end' : 'middle'}">${m}개월</text>`).join('')}
    <line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="#B9BDCB"/><text x="${L + 2}" y="${Math.max(T + 10, y(0) - 6)}" font-size="11.5" fill="#8B90A0">잔고 0</text>
    <g clip-path="url(#hm-cp)">${S.paths.map(p => `<path d="${path(p)}" fill="none" stroke="#6B7080" stroke-width="1" opacity=".16"/>`).join('')}
      <path d="${path(S.low)}" fill="none" stroke="#8B90A0" stroke-width="2" stroke-dasharray="5 5"/>
      <path d="${path(S.med)}" fill="none" stroke="#16171D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>
    <line id="hm-hl" y1="${T}" y2="${H - B}" stroke="#16171D" opacity="0"/></svg><div class="hm-tp" id="hm-tp"></div>`;
  HM.geo = G;
}
function hmChartTo(W, animate) {
  const to = {med: W.중앙값, low: W.하위10, paths: W.표본경로 || []}, from = HM.cs, box = $('#hm-cb'); if (!box) return;
  cancelAnimationFrame(HM.raf);
  const same = animate && from && from.med.length === to.med.length && from.paths.length === to.paths.length && !box.closest('[hidden]');
  if (!same) { HM.cs = to; hmDraw(to); if (animate) { box.classList.remove('fade'); void box.offsetWidth; box.classList.add('fade'); } return; }
  const t0 = performance.now(), dur = 450, mixA = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const tick = t => { const k0 = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - k0, 3);
    HM.cs = k0 < 1 ? {med: mixA(from.med, to.med, k), low: mixA(from.low, to.low, k), paths: from.paths.map((p, i) => mixA(p, to.paths[i], k))} : to;
    hmDraw(HM.cs); if (k0 < 1) HM.raf = requestAnimationFrame(tick); };
  HM.raf = requestAnimationFrame(tick);
}
function hmHover(e) {
  const S = HM.cs, G = HM.geo, box = $('#hm-cb'), svg = box && box.querySelector('svg'), tp = $('#hm-tp'), hl = $('#hm-hl'); if (!S || !G || !svg || !tp) return;
  const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(G.n - 1, Math.round((e.clientX - r.left - G.L) / (G.W - G.L - G.R) * (G.n - 1))));
  hl.setAttribute('x1', G.x(i)); hl.setAttribute('x2', G.x(i)); hl.setAttribute('opacity', .2);
  tp.innerHTML = `<b>${i + 1}개월차</b>보통의 경우 ${won(S.med[i])}<br>안 좋은 경우 ${won(S.low[i])}`;
  tp.style.left = Math.max(80, Math.min(G.W - 80, G.x(i))) + 'px'; tp.style.top = Math.max(50, G.y(S.med[i])) + 'px'; tp.classList.add('on');
}
