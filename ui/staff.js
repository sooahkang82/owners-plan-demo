/* 심사 참고 화면 (화면 구성만 다룬다)
   index.html 의 staff() 를 다시 정의한다. 숫자는 engine 결과(D), 의견·근거는 AI 판단 결과(ADV)를 그대로 보여 준다.
   여기서 새로 계산하는 것은 화면용 비율(예: 월 여유 현금 대비 %)뿐이다.
   구성: 판정 카드 1개(판정 + 이유 한 줄 + 상환 어려움 가능성) → 지표 3개 → 탭(걸린 항목 최대 3줄 · 확인할 것 3줄). 나머지는 접어 둔다.
   넓은 화면에서는 한 화면 높이에 맞추고, 탭 안쪽만 스크롤한다(staff.css). */
var SF = window.SF && window.SF.tab ? window.SF : {tab: 'why', id: null, note: ''};

var SF_ICON = {
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6v7.5"/><path d="M12 17.6v.4"/></svg>',
  no: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  chk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 9.2a3 3 0 1 1 4.6 2.5c-.9.6-1.6 1.2-1.6 2.3"/><path d="M12 17.6v.4"/></svg>',
};
var sfCut = s => { s = String(s || ''); const i = s.search(/[.!?](\s|$)/); return i < 0 || i + 1 >= s.length ? [s, ''] : [s.slice(0, i + 1), s.slice(i + 1).trim()]; };
var sfVc = s => ({'승인 권고': 'ok', '조건부': 'warn', '보류': 'no'}[s] || 'chk');
var sfRc = r => r === '충족' ? 'ok' : r === '미충족' ? 'no' : 'chk';
var sfLender = () => LND && D.금융사심사 ? (D.금융사심사.금융사 || []).find(l => l.이름 === LND) || null : null;
var sfOpinion = () => (ADV && ADV.심사의견 && ADV.심사의견.의견) ? ADV.심사의견 : null;
var sfCombo = () => D.조합 ? (D.조합.기본 || D.조합.확인시) : null;
var sfNum = v => typeof v === 'number' && isFinite(v);
var sfWord = h => String(h).replace(/상환\s?밀림/g, '상환 어려움');      // 화면에는 '상환 어려움'이라는 말만 쓴다
var sfLine = l => String(l.한줄 || '').split(' — ').slice(1).join(' — ') || l.한줄 || '';

function sfRisks() {      // 위험 신호: [이름, 설명]
  const s = D.요약, g = D.진단, c = sfCombo(), v = D.생존 ? D.생존.기본 : null, r = [];
  if (D.재검토) r.push(['출점 재검토 권고', '여유 현금 또는 희망자금 비율 미달 + 연체']);
  if (s.연체 !== '없음') r.push([`연체 ${s.연체}`, '최근 1년']);
  if (g && g.판정 !== '양호') r.push([`상권 ${g.판정}`, (g.신호 || [])[0] || '']);
  if (D.참고용) r.push(['매물 미확정', '필요 자금과 생존 확률을 계산하지 못함. 조합은 참고용']);
  if (D.안전상환 && c && c.최대월 > D.안전상환) r.push(['안전 상환 기준 초과', `가장 많이 내는 달 ${won(c.최대월)} > 기준 ${won(D.안전상환)} (월 여유 현금의 50%, 가정)`]);
  ((c && c.경고) || []).forEach(x => r.push([x.includes('만기일시') ? '만기에 원금 한 번에 상환' : '거치 뒤 상환액 증가', x]));
  if (c && c.못채움 > 0) r.push([`한도 부족 ${won(c.못채움)}`, '상품 한도로 희망 금액을 다 채우지 못함']);
  if (s.사업장확인) r.push(['현재 사업장 미확인', '보증금·월세가 모두 0']);
  ((v && v.경고) || []).forEach(x => r.push(['대출 기간 > 평균영업기간', x.split(' (')[0]]));
  return r;
}
function sfEst() {        // 추정·가정으로 채운 값
  const s = D.요약, v = D.생존 ? D.생존.기본 : null, e = [];
  if (s.월여유현금 && s.월여유현금.표시) e.push(['월 여유 현금', s.월여유현금.표시]);
  if (s.근사) e.push(['업종 매핑', '근사']);
  if (D.자금) Object.entries(D.자금).forEach(([k, x]) => { if (x && x.표시) e.push([k, x.표시]); });
  e.push(['기존 대출 금리', '가정 · 확인 필요']);
  if (v) e.push(['생존 확률', '가정으로 만든 값']);
  return e;
}
var sfKv = rows => `<div class="sf-rows k">${rows.map(([a, b]) => `<div><span>${a}</span><span>${b}</span></div>`).join('')}</div>`;

/* ---------- 탭 1: 판정 근거 ---------- */
function sfReasons() {    // 첫 화면에 보이는 근거: 최대 3줄
  const o = sfOpinion(), LD = sfLender(), risks = sfRisks();
  let rows = [], head;
  if (LD) {
    const hold = LD.보류사유 || [], cond = LD.조건부사유 || [], names = new Set(LD.항목.map(r => r.항목));
    const bad = LD.항목.filter(r => r.결과 === '미충족').concat(LD.항목.filter(r => r.결과 !== '미충족' && r.결과 !== '충족'));
    const others = hold.concat(cond).filter(k => !names.has(k));
    head = bad.length + others.length ? `걸린 항목 ${bad.length + others.length}개` : '걸린 항목 없음';
    rows = bad.map(r => { const k = sfRc(r.결과), hit = hold.includes(r.항목) || cond.includes(r.항목);
      return `<li class="sf-r it ${hit ? 'hit' : ''}"><span class="sf-ic ${k}">${SF_ICON[k]}</span><b>${esc(r.항목)}${r.표시 ? `<span class="sf-tg">${esc(r.표시)}</span>` : ''}</b><span class="c" title="${esc(r.기준 == null ? '' : r.기준)}"><i>기준</i>${esc(r.기준 == null ? '-' : r.기준)}</span><span class="c" title="${esc(r.값 == null ? '' : r.값)}"><i>이 사장님</i>${esc(r.값 == null ? '-' : r.값)}</span><em>${esc(r.결과)}</em></li>`; })
      .concat(others.map(k => `<li class="sf-r hit"><span class="sf-ic chk">${SF_ICON.chk}</span><span class="t">${esc(k)}</span></li>`));
    if (!rows.length) rows = [`<li class="sf-r hit"><span class="sf-ic ok">${SF_ICON.ok}</span><span class="t">기준 항목 ${LD.항목.length}개를 모두 충족해요</span></li>`];
  } else if (o) {
    head = 'AI 의견 근거';
    rows = o.근거.map((x, i) => `<li class="sf-r"><span class="sf-ic num">${i + 1}</span><span class="t">${esc(sfCut(x)[0])}</span></li>`);
  } else {
    head = '위험 신호';
    rows = risks.map(([a, b]) => `<li class="sf-r"><span class="sf-ic chk">${SF_ICON.chk}</span><span class="t">${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</span></li>`);
    if (!rows.length) rows = [`<li class="sf-r"><span class="sf-ic chk">${SF_ICON.chk}</span><span class="t">${AIWAIT ? 'AI 의견을 만드는 중이에요' : 'AI 의견이 아직 없어요. 숫자로 판단해 주세요'}</span></li>`];
  }
  const more = rows.length - 3;
  const sig = (LD || o) && risks.length ? `<p class="sf-sig"><i>함께 볼 신호</i>${risks.map(([a, b]) => `<span title="${esc(b)}">${esc(a)}</span>`).join('')}</p>` : '';
  return `<section id="sf-why"><h3>${head}${more > 0 ? `<small>3개만 표시 · ${more}개 더 있음</small>` : ''}</h3><ul class="sf-rs">${rows.slice(0, 3).join('')}</ul>${sig}</section>`;
}
function sfTable(LD) {    // 금융사 기준 항목 전체 표
  const hold = LD.보류사유 || [], cond = LD.조건부사유 || [];
  const rank = r => (hold.includes(r.항목) ? 0 : cond.includes(r.항목) ? 1 : 2) * 10 + ({'미충족': 0, '확인 필요': 1, '충족': 2}[r.결과] ?? 1);
  const rows = LD.항목.map((r, i) => [r, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(a => a[0]);
  return `<div class="sf-lt" role="table">
    <div class="h" role="row"><span></span><span>항목</span><span>금융사 기준</span><span>이 사장님</span><span>결과</span></div>
    ${rows.map(r => { const k = sfRc(r.결과), w = hold.includes(r.항목) ? '보류 사유' : cond.includes(r.항목) ? '조건부 사유' : '';
      return `<div role="row" class="${w ? 'hit' : ''}"><span class="sf-ic ${k}" title="${esc(r.결과)}">${SF_ICON[k]}</span>
      <span><b>${esc(r.항목)}</b>${r.표시 ? `<span class="sf-tg">${esc(r.표시)}</span>` : ''}${w ? `<span class="sf-tg">${w}</span>` : ''}${r.설명 ? `<small>${esc(r.설명)}</small>` : ''}</span>
      <span data-l="금융사 기준">${esc(r.기준 == null ? '-' : r.기준)}</span><span data-l="이 사장님">${esc(r.값 == null ? '-' : r.값)}</span><span class="r">${esc(r.결과)}</span></div>`; }).join('')}
  </div>`;
}
function sfDetail() {     // 자세히 보기: 첫 화면에서 뺀 숫자
  const g = D.진단, c = sfCombo(), v = D.생존 ? D.생존.기본 : null, W = D.위험 || null, R = D.대환, risks = sfRisks();
  const rg = W && W.금리범위 && W.금리범위.범위있음 ? W.금리범위 : null, rows = [];
  rows.push(['부족 자금' + dot('가정', '자기자본 데이터가 없어 희망자금을 부족 자금으로 봤어요'), `<b>${won(D.부족자금)}</b>${D.총필요 ? ` · 총 필요 자금 ${won(D.총필요)}의 ${pct(D.부족자금 / D.총필요, 0)}` : ' · 총 필요 자금 확인 필요'}`]);
  if (D.안전상환) rows.push(['안전 상환 기준' + dot('가정', '월 여유 현금의 50%'), `<b>${won(D.안전상환)}</b>${c ? ` · 가장 많이 내는 달 ${won(c.최대월)}${c.최대월 > D.안전상환 ? ' (초과)' : ''}` : ''}`]);
  if (c) rows.push(['총이자' + (c.보증료 > 0.5 ? ' + 보증료' : ''), `<b>${won(c.총이자)}${c.보증료 > 0.5 ? ' + ' + won(c.보증료) : ''}</b> · 첫 달 상환액 ${won(c.첫달)}${c.못채움 > 0 ? ' · 못 채움 ' + won(c.못채움) : ''}`]);
  if (rg && rg.최저 && rg.최고) { const a = [];
    if (sfNum(rg.최저.상환밀림확률) && sfNum(rg.최고.상환밀림확률)) a.push(`상환 어려움 가능성 ${pct(rg.최저.상환밀림확률, 0)} ~ ${pct(rg.최고.상환밀림확률, 0)}`);
    if (sfNum(rg.최저.생존확률) && sfNum(rg.최고.생존확률)) a.push(`생존 확률 ${pct(rg.최고.생존확률, 0)} ~ ${pct(rg.최저.생존확률, 0)}`);
    if (a.length) rows.push(['금리 범위 (최저 ~ 최고)' + dot('추정', W.한줄 || ''), a.join(' · ')]); }
  if (v && sfNum(v.생존확률_36)) rows.push(['36개월까지 생존 확률' + dot('가정', '가정이 많은 값이에요'), `<b>${pct(v.생존확률_36, 0)}</b>`]);
  rows.push(['상권 연 폐업률' + (g ? dot('', g.연폐업률출처) : ''), g && sfNum(g.연폐업률) ? `<b>${pct(g.연폐업률)}</b> · ${esc(g.상권명)} · 평균 영업 ${g.평균영업기간}개월` : '상권 진단 없음']);
  if (R) { const ok = R.후 && R.전 && sfNum(R.월상환변화);
    rows.push(['대환 시 월 상환 변화' + dot('추정', (R.가정 || []).join(' · ')), ok ? `<b>${signed(R.월상환변화)}</b> · ${won(R.전.월상환)} → ${won(R.후.월상환)} · 추정` : esc(R.한줄 || '갈아탈 상품이 없어요')]); }
  return `<details class="sf-more"><summary>숫자 자세히<small>부족 자금 · 금리 범위 · 상권${risks.length ? ` · 위험 신호 ${risks.length}개` : ''}</small></summary>${sfKv(rows)}
    ${risks.length ? `<h4>위험 신호 ${risks.length}개</h4>${sfKv(risks.map(([a, b]) => [esc(a), esc(b)]))}` : ''}</details>`;
}
function sfPanelWhy() {   // 왼쪽: 걸린 항목(최대 3) · 오른쪽: 확인할 것(최대 3) · 아래: 접힌 항목
  const o = sfOpinion(), LD = sfLender(), x = D.금융사심사, todo = todoItems();
  const cks = (o ? (o.확인할것 || []) : []).map(t => String(t).replace(/\s*AI 의견은 참고이고 최종 결정은 사람이 해요\.?/, '').trim()).filter(Boolean);
  const ck = ([a, b]) => `<li><label><input type="checkbox"><span>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</span></label></li>`;
  const ck1 = ([a, b]) => `<li><label title="${esc(b || '')}"><input type="checkbox"><span>${esc(a)}</span></label></li>`;      // 첫 화면: 한 줄만 (나머지 설명은 마우스를 올리면 보임)
  const all = cks.length ? cks.map(sfCut).concat(todo) : todo, rest = all.slice(3);
  let fold = '';
  if (LD) {
    fold = `<details class="sf-more"><summary>전체 표<small>기준 항목 ${LD.항목.length}개${LD.예시기준수 ? ' · 예시 기준 ' + LD.예시기준수 + '개' : ''}</small></summary>${sfTable(LD)}
        <p class="sf-fine">${esc(x.안내 || '')} ‘예시 기준’은 금융사 유형에 맞춰 넣은 값이라 실제 기준서를 받으면 바꿔야 해요.</p></details>`;
  } else if (x && (x.금융사 || []).length) {
    fold = `<details class="sf-more"><summary>금융사별 의견 ${x.금융사.length}곳</summary><div class="sf-lall">${x.금융사.map(l => `<button type="button" data-lnd="${esc(l.이름)}"><b>${esc(l.이름)}</b><em>${esc(l.의견)}</em><span>${esc(sfLine(l))}</span></button>`).join('')}</div></details>`;
  }
  return sfWord(`<div class="sf-2">${sfReasons()}
    <section id="sf-todo"><h3>확인할 것</h3><ul class="sf-ck one">${all.slice(0, 3).map(ck1).join('') || '<li class="sf-empty">없어요</li>'}</ul></section></div>
    <div class="sf-folds">${fold}
    ${rest.length ? `<details class="sf-more"><summary>확인할 것 ${rest.length}개 더</summary><ul class="sf-ck">${rest.map(ck).join('')}</ul></details>` : ''}
    ${sfDetail()}</div>`);
}

/* ---------- 탭 2: AI 해석·출처 ---------- */
function sfPanelAi() {    // 왼쪽: AI 의견 · 오른쪽: 대출 조합 · 아래: 접힌 항목
  const o = sfOpinion(), c = sfCombo(), a = (ADV && ADV.자격해석) || [], rules = D.규칙 || [], est = sfEst();
  const rec = ADV && ADV.선택지추천 && ADV.선택지추천.추천 ? ADV.선택지추천 : null;
  const rn = r => `<span class="rn">${esc(r)}</span>`;
  const op = o ? `<section><h3>AI 심사 의견 · ${esc(o.의견)}${(o.규칙 || []).map(rn).join('')}</h3>
      <ol class="sf-ol">${o.근거.map(t => `<li>${esc(t)}</li>`).join('')}</ol></section>`
    : `<section><h3>AI 심사 의견</h3><p class="sf-empty">${AIWAIT ? 'AI 의견을 만드는 중이에요. 숫자는 먼저 볼 수 있어요.' : AIERR ? 'AI 의견을 받지 못했어요 (' + esc(AIERR) + ')' : 'AI 의견이 아직 없어요.'}</p></section>`;
  const why = c && c.선택 && c.선택.이유 ? `<details class="sf-in"><summary>왜 이 조합인가요</summary><p>${esc(c.선택.이유)}</p></details>` : '';
  const rc = c && rec ? `<details class="sf-in"><summary>사장님에게 보인 추천: ${esc(rec.추천)}${rn('R8-1 · R8-2')}</summary><ul class="sf-ul">${(rec.이유 || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>` : '';
  const cb = `<section id="sf-combo"><h3>대출 조합${c ? ' ' + won(c.금액) : ''}${D.참고용 ? '<span class="sf-tg">참고용</span>' : ''}</h3>${c ? `
      <div class="sf-rows">${c.rows.map(r => `<div><span><b>${esc(r.상품명)}</b><small>${esc(r.금융사)} · ${esc(r.상환방식)} · ${r.기간}개월 · 연 ${r.최저금리}~${r.최고금리}% · ${esc(r.상태)}</small></span><span>${won(r.금액)}</span></div>`).join('')}
        <div class="sum"><span>총이자${c.보증료 > 0.5 ? ' + 보증료' : ''}</span><span>${won(c.총이자)}${c.보증료 > 0.5 ? ' + ' + won(c.보증료) : ''}</span></div></div>${why}${rc}` : '<p class="sf-empty">조합할 상품이 없어요.</p>'}</section>`;
  const el = a.length ? `<details class="sf-more"><summary>AI 자격 해석 ${a.length}건${rn('R7-1')}</summary>
      <div class="sf-rows">${a.map(q => { const [r1, r2] = sfCut(q.이유); return `<div><span><b>${esc(q.상품명)}</b><em>${esc(r1)}</em><details class="sf-in"><summary>인용·자세히</summary><p>${esc(q.상품코드)} · “${esc(q.인용)}”</p>${r2 ? `<p>${esc(r2)}</p>` : ''}${q.법령 ? `<p>${esc(q.법령.법령명)} ${esc(q.법령.조문번호)} · “${esc(q.법령.인용문)}”</p>` : ''}</details></span><span>${esc(q.AI판정)}</span></div>`; }).join('')}</div></details>` : '';
  return sfWord(`<div class="sf-2 wide">${op}${cb}</div>
    <div class="sf-folds">${el}
    <details class="sf-more"><summary>적용 규칙 ${rules.length}개</summary>${sfKv(rules.map(r => [`<span class="rn">${esc(r.번호)}</span>`, esc(r.내용)]))}</details>
    <details class="sf-more"><summary>가정 값 ${est.length}개</summary>${sfKv(est.map(([k, t]) => [esc(k), esc(t)]))}
      ${D.대환 && (D.대환.가정 || []).length ? `<h4>대환 계산에 쓴 가정</h4><ul class="sf-ul">${D.대환.가정.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</details></div>`);
}
var sfPanel = () => (SF.tab === 'ai' ? sfPanelAi : sfPanelWhy)();
var sfTabBar = () => [['why', '판정 근거'], ['ai', 'AI 해석·출처']].map(([k, l]) => `<button type="button" role="tab" data-stab="${k}" aria-selected="${SF.tab === k}">${l}</button>`).join('');

/* ---------- 화면 ---------- */
function staff() {
  const s = D.요약, c = sfCombo(), v = D.생존 ? D.생존.기본 : null, W = D.위험 || null;
  const o = sfOpinion(), LD = sfLender(), x = D.금융사심사, hasL = x && (x.금융사 || []).length;
  if (SF.id !== D.id) { SF.id = D.id; SF.tab = 'why'; SF.note = ''; }
  if (SF.tab !== 'ai') SF.tab = 'why';

  // 1) 판정: 색 + 아이콘 + 한 단어 + 이유 한 줄
  let vk, vWord, vBy, vWhy;
  if (LD) { vk = sfVc(LD.의견); vWord = LD.의견; vBy = `${LD.이름} 기준`; vWhy = sfLine(LD); }
  else if (o) { vk = sfVc(o.의견); vWord = o.의견; vBy = 'AI 의견'; vWhy = sfCut(o.근거[0])[0]; }
  else { vk = 'chk'; vWord = AIWAIT ? '준비 중' : '의견 없음'; vBy = 'AI 의견';
    vWhy = AIWAIT ? 'AI 의견을 만드는 중이에요' : AIERR ? 'AI 의견을 받지 못했어요' : '숫자와 위험 신호로 판단해 주세요'; }

  // 2) 이 화면에서 가장 큰 숫자 하나: 상환 어려움 가능성
  const late = W && sfNum(W.상환밀림확률);
  const big = late ? pct(W.상환밀림확률, 0) : '계산 전';
  const bigD = late ? `${W.개월 != null ? W.개월 + '개월 기준 · ' : ''}추정` : '매물이 정해져야 계산해요';

  // 3) 지표 3개
  const cash = s.월여유현금 ? s.월여유현금.값 : null, sim = modelReady(v);
  const share = c && sfNum(c.최대월) && sfNum(cash) && cash > 0 ? c.최대월 / cash : null;
  const m = (l, val, d) => `<div class="sf-m"><div class="l">${l}</div><div class="v">${val}</div><div class="d">${d || '&nbsp;'}</div></div>`;
  const ms = [
    m('필요 대출 금액', c ? won(c.금액) : '없음', c ? `상품 ${c.rows.length}개 조합${D.참고용 ? ' · 참고용' : ''}` : '조합할 상품이 없어요'),
    m('가장 많이 내는 달 상환액', c ? won(c.최대월) : '-', share != null ? `월 여유 현금의 ${pct(share, 0)}` : ''),
    m('생존 확률' + dot('가정', '새 점포 잔고를 여러 번 돌려 한 번도 0 아래로 내려가지 않은 비율. 가정이 많은 값이에요'), sim ? pct(v.생존확률, 0) : '계산 전', sim ? `${v.개월}개월 기준` : '매물이 정해져야 계산해요'),
  ];

  return sfWord(`<div class="sf v-${vk}">
  <div class="sf-top">
    <div><h1 class="sf-h">심사 참고 화면</h1>
      <p class="sf-meta">${esc(s.업종)} · ${esc(s.관심지역 || s.지역)} ${esc(s.희망용도 || '')} · ${esc(D.id)} · 신용점수 ${s.신용점수} · 업력 ${s.업력}개월</p></div>
    ${hasL ? `<label class="sf-sel"><span>기준</span><select id="sf-lnd" aria-label="금융사 기준으로 보기"><option value="">전체 (AI 의견)</option>${x.금융사.map(l => `<option value="${esc(l.이름)}"${LND === l.이름 ? ' selected' : ''}>${esc(l.이름)} · ${esc(l.의견)}</option>`).join('')}</select></label>` : ''}
  </div>
  <div class="sf-vd" id="sf-vd">
    <div class="a"><span class="sf-vi">${SF_ICON[vk]}</span>
      <div><div class="by">${esc(vBy)}</div><div class="w">${esc(vWord)}</div><p class="why">${esc(vWhy)}</p></div></div>
    <div class="b" id="sf-big"><div class="l">상환 어려움 가능성${late ? dot('추정', W.한줄 || '시뮬레이션에서 상환할 돈이 모자란 달이 생긴 비율이에요') : ''}</div><div class="n ${late ? '' : 'na'}">${big}</div><div class="d">${esc(bigD)}</div></div>
  </div>
  <div class="sf-ms" id="sf-ms">${ms.join('')}</div>
  <div class="sf-box">
    <div class="sf-tabs" role="tablist" id="sf-tabs">${sfTabBar()}</div>
    <div class="sf-panel" role="tabpanel" id="sf-panel">${sfPanel()}</div>
  </div>
  <div class="sf-act">
    <button type="button" class="pri" data-sdemo="확인 요청">확인 요청 (시연)</button>
    <button type="button" data-sdemo="심사 메모">메모 남기기 (시연)</button>
    <span class="sf-note" id="sf-note" role="status">${esc(SF.note)}</span>
    <p class="sf-foot">판단 참고용이며, 최종 대출 결정은 금융사 심사로 이루어집니다 · 기준일 ${esc(D.기준일 || '')} · 가상 데이터</p></div>
  </div>`);
}

if (!window.__sfBound2) { window.__sfBound2 = true;
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('button'); if (!t) return;
    if (t.dataset.stab) {            // 탭: 패널만 바꾼다 (화면 전체를 다시 그리지 않음)
      SF.tab = t.dataset.stab === 'ai' ? 'ai' : 'why';
      const b = document.getElementById('sf-tabs'), p = document.getElementById('sf-panel');
      if (b) b.innerHTML = sfTabBar(); if (p) p.innerHTML = sfPanel();
      return;
    }
    if (t.dataset.lnd != null) SF.tab = 'why';      // 금융사별 의견 목록에서 고르면 판정 근거부터 (다시 그리기는 index.html 이 한다)
    if (t.dataset.sdemo) {
      SF.note = `시연이라 실제로 보내지 않아요 (${t.dataset.sdemo})`;
      const n = document.getElementById('sf-note'); if (n) n.textContent = SF.note;
    }
  }, true);
  document.addEventListener('change', e => {          // 금융사 고르기 (드롭다운)
    if (!e.target || e.target.id !== 'sf-lnd') return;
    LND = e.target.value || null; SF.tab = 'why';
    const y = scrollY; dir = 1; render(); scrollTo({top: y});
  });
}
// 이 파일이 늦게 실리면 이미 그려진 심사 참고 화면을 새 구성으로 다시 그린다
try { if (typeof view !== 'undefined' && view === 'staff' && D) render(); } catch (e) {}
