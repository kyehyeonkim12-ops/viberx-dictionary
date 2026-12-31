{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const CATS = ['전체', '조제', '환자', '의약품', '안전', '보험', '제도'];
const T = window.TERMS.map((t, i) => ({ i, id: t['번호'], name: t['용어'], han: t['한자'] === '-' ? '' : t['한자'], en: t['영어'], cat: t['분류'],
  law: t['원문 뜻'], easy: t['쉬운 뜻'], act: t['법령 이름'], art: t['조문'], from: t['시행일'], url: t['링크'], seen: t['확인한 날짜'], state: t['상태'], alias: window.ALIAS[t['용어']] || [] }));
const G = window.GUIDE;
const twin = t => T.filter(x => x.name === t.name).length > 1;
const label = t => twin(t) ? `${t.name}(${t.han})` : t.name;
const byName = n => T.find(t => label(t) === n);
const pairs = G.find(g => g.id === 'pairs').blocks[0].pairs;
const steps = G.find(g => g.id === 'flow').blocks[0].steps;

// 조사 자료에서 검색에 잡히는 말. 사전에 이미 있는 말은 뺀다.
const R = [];
const add = (name, text, g) => { if (!byName(name) && !R.some(r => r.name === name)) R.push({ name, text, g }); };
G.forEach(g => { (g.extra || []).forEach(x => add(x[0], x[1], g)); g.blocks.forEach(b => {
  if (b.find) b.rows.forEach(r => add(r[0], r.slice(1).join('. '), g));
  if (b.senses) add(b.senses, b.rows.map(r => `${r[0]}: ${r[1]}`).join(' / '), g);
  if (b.abbr) b.abbr.forEach(r => add(r[0], r[1], g)); }); });
pairs.forEach(p => p[0].forEach(n => add(n, p[1], G.find(g => g.id === 'pairs'))));

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = s => [...s].map(c => { const k = c.charCodeAt(0) - 44032; return k >= 0 && k < 11172 ? CHO[k / 588 | 0] : c; }).join('');
const norm = s => s.toLowerCase().replace(/[\sㆍ·]/g, '');
const onlyCho = q => /^[ㄱ-ㅎ]+$/.test(q);
const nameScore = (n, q) => onlyCho(q) ? (cho(n).startsWith(q) ? 5 : cho(n).includes(q) ? 4 : 0) : n === q ? 7 : n.startsWith(q) ? 5 : n.includes(q) ? 4 : 0;
let cat = '전체', query = '', sort = 'law', pick = -1;
const inCat = t => cat === '전체' || t.cat === cat;
function search(raw) {
  const q = norm(raw); if (!q) return [];
  return T.filter(inCat).map(t => { let s = nameScore(norm(t.name), q);
    if (t.alias.some(a => norm(a) === q)) s = 7;
    if (!s && !onlyCho(q)) { if (norm(t.en).includes(q) || t.han.includes(q) || norm(label(t)).includes(q) || t.alias.some(a => norm(a).includes(q))) s = 3;
      else if (q.length > 1 && norm(t.easy).includes(q)) s = 2; else if (q.length > 1 && norm(t.law).includes(q)) s = 1; }
    return [s, t]; }).filter(x => x[0]).sort((a, b) => b[0] - a[0] || a[1].i - b[1].i).map(x => x[1]);
}
function searchGuide(raw) {
  const q = norm(raw); if (!q || cat !== '전체') return [];
  return R.map(r => [nameScore(norm(r.name), q) || (!onlyCho(q) && q.length > 1 && norm(r.text).includes(q) ? 1 : 0), r]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
const hit = s => { const q = query.trim(), k = q.length > 1 ? s.toLowerCase().indexOf(q.toLowerCase()) : -1; return k < 0 ? esc(s) : esc(s.slice(0, k)) + '<mark>' + esc(s.slice(k, k + q.length)) + '</mark>' + esc(s.slice(k + q.length)); };
const go = (t, cls = '') => `<button${cls ? ` class="${cls}"` : ''} data-t="${t.id}">${esc(label(t))}</button>`;
const word = n => { const t = byName(n); return t ? go(t, 'tl') : `<span>${esc(n)}</span>`; };
const chip = n => { const t = byName(n), r = R.find(x => x.name === n); return t ? go(t) : r ? `<button data-q="${esc(n)}">${esc(n)}</button>` : `<span>${esc(n)}</span>`; };
const pairRow = p => `<div class="pair"><h3>${word(p[0][0])}<i>와</i>${word(p[0][1])}</h3><p>${esc(p[1])}</p></div>`.replace('<i>와</i>', `<i>${/[가-힣]/.test(p[0][0].replace(/\(.*/, '').slice(-1)) && (p[0][0].replace(/\(.*/, '').slice(-1).charCodeAt(0) - 44032) % 28 ? '과' : '와'}</i>`);
const item = t => `<article class="item"><div class="word"><button data-t="${t.id}">${hit(t.name)}</button>${t.han ? `<i lang="zh-Hant">${esc(t.han)}</i>` : ''}<i lang="en">${hit(t.en)}</i><span class="state">${esc(t.state)}</span></div><p>${hit(t.easy)}</p><small>${esc(t.cat)} 분류, ${esc(t.act)} ${esc(t.art)}</small></article>`;
const aside = (title, l) => `<aside><h2>${esc(title)}</h2><ul>${l.map(t => `<li>${go(t)}</li>`).join('')}</ul></aside>`;

const views = {
  home: () => `<section class="index wrap"><h2>분류별로 찾아보기</h2><div class="cols">${CATS.slice(1).map(c => { const l = T.filter(t => t.cat === c); return `<section><h3><button data-c="${c}">${c}<span>${l.length}</span></button></h3><ul>${l.slice(0, 6).map(t => `<li>${go(t)}</li>`).join('')}${l.length > 6 ? `<li><button class="more" data-c="${c}">더 보기</button></li>` : ''}</ul></section>`; }).join('')}</div></section>
<section class="navy flow"><div class="wrap"><div class="hd"><h2>약국에서 약이 나가는 순서</h2><a href="#learn-flow">단계별 용어 보기</a></div><ol>${steps.map(s => `<li><b>${esc(s[0])}</b><p>${esc(s[1])}</p></li>`).join('')}</ol></div></section>
<section class="twins wrap"><div class="hd"><h2>헷갈리기 쉬운 말</h2><a href="#learn-pairs">${pairs.length}쌍 모두 보기</a></div><div class="pairs">${[0, 2, 3, 4].map(i => pairRow(pairs[i])).join('')}</div></section>`,

  list: () => {
    let l = query ? search(query) : T.filter(inCat);
    if (sort === 'abc') l = [...l].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    const g = query ? searchGuide(query) : [];
    const near = !l.length && !g.length ? T.map(t => [[...new Set(norm(query))].filter(c => t.name.includes(c)).length / Math.max(t.name.length, query.length), t]).filter(x => x[0] >= .4).sort((a, b) => b[0] - a[0]).slice(0, 5).map(x => x[1]) : [];
    const main = l.length ? `<div class="count"><p>${query ? `<b>${esc(query)}</b> 검색 결과` : cat === '전체' ? '전체 용어' : cat + ' 용어'} ${l.length}개</p><div class="sort" role="group" aria-label="정렬"><button data-s="law" aria-pressed="${sort === 'law'}">${query ? '관련도순' : '법령순'}</button><button data-s="abc" aria-pressed="${sort === 'abc'}">가나다순</button></div></div>${l.map(item).join('')}`
      : `<div class="none"><b>'${esc(query)}'에 맞는 법령 용어가 ${cat === '전체' ? '아직 없어요' : cat + ' 분류에는 없어요'}</b><p>${g.length ? '대신 조사 자료에서 찾은 말이 있어요.' : near.length ? '혹시 이 용어를 찾으셨나요?' : '다른 말이나 초성으로 찾아보세요.'}</p><div class="chips">${near.map(t => go(t)).join('')}</div></div>`;
    const more = g.length ? `<section class="found"><h2>조사 자료에서 찾은 말 ${g.length}개</h2>${g.map(r => `<article class="item"><b>${hit(r.name)}</b><p>${hit(r.text)}</p><small><a class="tl" href="#learn-${r.g.id}">알아보기의 '${esc(r.g.title)}'에서 보기</a></small></article>`).join('')}</section>` : '';
    const c = cat !== '전체' ? cat : l[0] ? l[0].cat : '조제', others = T.filter(t => t.cat === c && !l.includes(t)).slice(0, 8);
    return `<div class="wrap res"><div>${main}${more}</div>${others.length ? aside(`${c} 분류의 다른 용어`, others) : aside('먼저 볼 만한 용어', ['약사(藥師)', '약국', '조제', '복약지도', '대체조제'].map(byName))}</div>`;
  },

  term: t => {
    const p = pairs.filter(x => x[0].includes(label(t))), s = steps.filter(x => x[2].includes(t.name)), ex = window.EXAMPLE[t.name];
    const same = T.filter(x => x !== t && x.act === t.act && x.art === t.art), prev = T[t.i - 1], next = T[t.i + 1];
    return `<div class="wrap res"><article class="term"><button class="back" data-list>목록으로 돌아가기</button><div class="word"><h2>${esc(t.name)}</h2>${t.han ? `<i lang="zh-Hant">${esc(t.han)}</i>` : ''}<i lang="en">${esc(t.en)}</i><span class="state">${esc(t.state)}</span></div>
<p class="easy">${esc(t.easy)}</p>
<section class="sec"><h3>법령 원문</h3><blockquote>${esc(t.law)}</blockquote><div class="src"><a href="${esc(encodeURI(decodeURI(t.url)))}" target="_blank" rel="noopener">${esc(t.act)} ${esc(t.art)}</a><span>${esc(t.from)} 시행</span><span>${esc(t.seen)} 확인</span></div></section>
${ex ? `<section class="sec"><h3>예문</h3><p>${esc(ex)}</p></section>` : ''}
${p.length ? `<section class="sec"><h3>헷갈리는 말</h3>${p.map(x => { const o = x[0].find(n => n !== label(t)); return `<p><b>${word(o)}</b><br>${esc(x[1])}</p>`; }).join('')}</section>` : ''}
${s.length ? `<section class="sec"><h3>쓰이는 업무 단계</h3><div class="chips">${steps.map(x => s.includes(x) ? `<b>${esc(x[0])}</b>` : `<span>${esc(x[0])}</span>`).join('')}</div></section>` : ''}
${same.length ? `<section class="sec"><h3>같은 조문에 나오는 말</h3><div class="chips">${same.map(x => go(x)).join('')}</div></section>` : ''}
<nav class="pn" aria-label="앞뒤 용어">${prev ? `<button data-t="${prev.id}">이전 용어 ${esc(label(prev))}</button>` : ''}${next ? `<button data-t="${next.id}">다음 용어 ${esc(label(next))}</button>` : ''}</nav></article>${aside(`${t.cat} 분류의 다른 용어`, T.filter(x => x.cat === t.cat && x !== t).slice(0, 10))}</div>`;
  },

  learn: g => `<section class="navy hero"><div class="wrap"><svg aria-hidden="true"><use href="#flake"/></svg><div><h1>약무용어 알아보기</h1><p>사전을 만들며 조사한 배경지식이에요.</p></div></div></section>
<div class="wrap guide"><nav class="toc" aria-label="알아보기 목차"><ul>${G.map(x => `<li><a href="#learn-${x.id}"${x === g ? ' aria-current="page"' : ''}>${esc(x.title)}</a></li>`).join('')}</ul></nav>
<article class="doc"><h2>${esc(g.title)}</h2><p class="lead">${esc(g.lead)}</p>${g.blocks.map(block).join('')}${g.note ? `<p class="note">${esc(g.note)}</p>` : ''}${g.refs.length ? `<section class="refs"><h3>출처</h3><ul>${g.refs.map(r => `<li><a href="${esc(encodeURI(decodeURI(r[1])))}" target="_blank" rel="noopener">${esc(r[0])}</a></li>`).join('')}</ul></section>` : ''}</article></div>`,

  info: () => { const n = k => Object.entries(T.reduce((o, t) => (o[t[k]] = (o[t[k]] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1]); const l = n('act');
    return `<div class="wrap infos"><h1>용어 ${T.length}개를 법령에서 찾았어요</h1><p>국가법령정보센터의 현행 법령 원문을 그대로 옮기고, 옆에 쉬운 뜻을 붙였다. 확인한 날짜는 <span style="white-space:nowrap">${esc(T[0].seen)}</span>이다.</p>
<div class="bars">${l.map(x => `<div><span>${esc(x[0])}</span><i style="width:${x[1] / l[0][1] * 100}%"></i><span>${x[1]}</span></div>`).join('')}</div>
<h2>확인 상태</h2><p>상태는 후보, 검수 중, 확정 세 가지다. 지금은 모두 후보라서 아직 사람이 검수하지 않은 뜻이다. 확정된 정의로 인용하지 않는 것이 좋다.</p>
<h2>칸마다 온 곳</h2><p>원문 뜻은 법령 문장을 그대로 옮긴 것이다. 쉬운 뜻과 분류는 AI로 쓴 초안이다. 영어 이름은 영문 법령에서 찾은 것으로, 두 번째 자료와는 아직 비교하지 않았다. 영문 법령이 현행 법령보다 오래된 판인 경우도 있다.</p>
<h2>아직 없는 것</h2><p>한자는 확인한 용어에만 적었다. 예문은 거의 비어 있고, 법에 뜻이 없는 약료나 처방중재 같은 말은 사전 대신 알아보기에 있다.</p></div>`; }
};
function block(b) {
  if (b.p) return `<p>${esc(b.p)}</p>`;
  if (b.h) return `<h3 class="s">${esc(b.h)}</h3>`;
  if (b.pairs) return `<div class="pairs">${b.pairs.map(pairRow).join('')}</div>`;
  if (b.steps) return `<ol class="steps">${b.steps.map(s => `<li><b>${esc(s[0])}</b><p>${esc(s[1])}</p><div class="chips">${s[2].map(chip).join('')}</div></li>`).join('')}</ol>`;
  if (b.abbr) return `<div class="abbr">${b.abbr.map(r => `<div><b>${esc(r[0])}</b>${esc(r[1])}</div>`).join('')}</div>`;
  if (b.tree) return `<div class="tree">${b.tree.map(r => `<div><b>${esc(r[0])}</b><div class="chips">${r[1].map(chip).join('')}</div></div>`).join('')}</div>`;
  if (b.senses) return `<div class="tb senses">${b.rows.map(r => `<div class="tr"><div>${esc(r[0])}</div><div>${esc(r[1])}</div></div>`).join('')}</div>`;
  const k = b.table.length === 3 ? ' t3' : '';
  return `<div class="tb"><div class="tr${k}">${b.table.map(h => `<div>${esc(h)}</div>`).join('')}</div>${b.rows.map(r => `<div class="tr${k}">${r.map((c, i) => `<div${k && i ? ` data-l="${esc(b.table[i])}"` : ''}>${esc(c)}</div>`).join('')}</div>`).join('')}</div>`;
}

function render(top = true) {
  const h = location.hash.slice(1), t = /^t\d+$/.test(h) && T.find(x => x.id === +h.slice(1)), m = h.match(/^learn(?:-([a-z]+))?$/);
  const mode = t ? 'term' : m ? 'learn' : h === 'list' || h === 'info' ? h : 'home';
  if (mode === 'home') { query = ''; cat = '전체'; }
  const g = m && (G.find(x => x.id === m[1]) || G[0]);
  document.body.className = { term: 'sub', list: 'sub' }[mode] || mode;
  document.title = (t ? label(t) + ' - ' : g ? g.title + ' - ' : '') + '약무용어 사전';
  $('q').value = t ? t.name : query;
  $('cats').innerHTML = CATS.map(c => `<button data-c="${c}" aria-pressed="${c === cat}">${c}</button>`).join('');
  document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === (mode === 'learn' || mode === 'info' ? mode : 'dict') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('auto').hidden = true;
  $('view').innerHTML = views[mode](t || g);
  if (top) scrollTo(0, 0);
  const cur = document.querySelector('.toc [aria-current]'), box = document.querySelector('.toc');
  if (cur && box.scrollWidth > box.clientWidth) box.scrollLeft = cur.offsetLeft - 20;
}
const to = h => location.hash === '#' + h ? render() : (location.hash = h);
const run = q => { query = q.trim(); sort = 'law'; to(query || cat !== '전체' ? 'list' : 'home'); };
$('q').addEventListener('input', () => { const q = $('q').value, l = search(q).slice(0, 6), g = searchGuide(q).slice(0, 8 - l.length); pick = -1; $('auto').hidden = !(l.length + g.length);
  $('auto').innerHTML = l.map(t => `<button type="button" data-t="${t.id}"><b>${esc(label(t))}</b><span>${esc(t.easy)}</span></button>`).join('') + g.map(r => `<button type="button" data-q="${esc(r.name)}"><b>${esc(r.name)}</b><span>${esc(r.text)}</span></button>`).join(''); });
$('q').addEventListener('keydown', e => { const o = [...$('auto').children]; if (e.key === 'Escape') $('auto').hidden = true;
  if (!$('auto').hidden && !e.isComposing && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); pick = e.key === 'ArrowDown' ? (pick + 1) % o.length : (pick <= 0 ? o.length : pick) - 1; o.forEach((b, i) => b.classList.toggle('on', i === pick)); } });
$('form').addEventListener('submit', e => { e.preventDefault(); const o = $('auto').children[pick]; if (o && !$('auto').hidden) o.click(); else run($('q').value); $('q').blur(); });
$('skip').addEventListener('click', e => { e.preventDefault(); $('view').focus(); });
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!e.target.closest('.box')) $('auto').hidden = true; if (!b) return; const d = b.dataset;
  if (d.t) to('t' + d.t);
  else if ('q' in d) { cat = '전체'; run(d.q); }
  else if (d.c) { cat = d.c; run(document.body.className === 'sub' && !location.hash.startsWith('#t') ? query : ''); }
  else if (d.s) { sort = d.s; render(false); }
  else if ('list' in d) to('list'); });
addEventListener('hashchange', () => render());
render();
}
