/* Spirit Family – web (akcie, rezervácie, novinky, galéria) */
(() => {
  'use strict';

  const CFG = window.SF_CONFIG || {};
  const API = String(CFG.API_URL || '').trim();
  const DEMO = !API;
  // Kým nie je pripojená Google tabuľka, rezervácia sa odošle e-mailom na adresu baru.
  const MAILOM = DEMO && CFG.REZERVACIA_MAILOM !== false;
  const MAX_OSOB = CFG.MAX_OSOB || 6;
  const TEL = CFG.TELEFON || '';
  const TEL_HREF = 'tel:+421' + TEL.replace(/\D/g, '').replace(/^0/, '');
  const FB = CFG.FACEBOOK || '#';

  const MES = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
  const MES_GEN = ['januára', 'februára', 'marca', 'apríla', 'mája', 'júna', 'júla', 'augusta', 'septembra', 'októbra', 'novembra', 'decembra'];
  const MES_LOK = ['januári', 'februári', 'marci', 'apríli', 'máji', 'júni', 'júli', 'auguste', 'septembri', 'októbri', 'novembri', 'decembri'];
  const DNI = ['nedeľa', 'pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota'];
  const DNI_KR = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'];
  const ALKO = ['rum', 'whisky', 'tequila', 'gin', 'pivo', 'degustacia'];
  const ONLINE_DNI = CFG.ONLINE_UZAVIERKA_DNI || 5; // online vzorky treba objednať aspoň toľko dní vopred
  const DOPRAVA = Number(CFG.ONLINE_DOPRAVA) || 0; // Packeta, € za balíček
  const DOPRAVA_TEXT = DOPRAVA ? `+ ${DOPRAVA} € doprava (Packeta)` : '';
  // Platba kartou (Stripe) – backend ju zapne, keď má kľúč; web sa to dozvie z odpovede ?a=akcie / ?a=info
  let PLATBY = false;
  let darcekZHashu = false; // akcie.html#<id>-darcek otvorí rezerváciu s predvoleným darčekom
  const DARCEK_KLUC = 'sf_darcek';
  const ulozDarcek = d => { try { localStorage.setItem(DARCEK_KLUC, JSON.stringify(d)); } catch (e) { /* súkromné okno */ } };
  const nacitajDarcek = () => {
    try {
      const d = JSON.parse(localStorage.getItem(DARCEK_KLUC) || 'null');
      return d && Date.now() - d.t < 1000 * 60 * 60 * 24 * 60 ? d : null;
    } catch (e) { return null; }
  };
  const cisloCeny = c => { const m = String(c ?? '').replace(/\s/g, '').match(/\d+(?:[.,]\d+)?/); return m ? Number(m[0].replace(',', '.')) : 0; };
  const eur = n => `${(Math.round(n * 100) / 100).toFixed(2).replace('.', ',').replace(',00', '')} €`;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pauza = ms => new Promise(r => setTimeout(r, ms));

  const sklon = (n, jeden, dva, vela) => (n === 1 ? jeden : n >= 2 && n <= 4 ? dva : vela);
  const miesta = n => `${n} ${sklon(n, 'voľné miesto', 'voľné miesta', 'voľných miest')}`;
  const osob = n => `${n} ${sklon(n, 'osobu', 'osoby', 'osôb')}`;
  const fKratko = d => `${d.getDate()}.${d.getMonth() + 1}.`;
  const fDlho = d => `${d.getDate()}. ${MES_GEN[d.getMonth()]}`;
  const fDatum = iso => {
    const d = new Date(iso);
    return isNaN(d) ? '' : `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`;
  };
  const cena = c => (/^\d+([.,]\d+)?$/.test(String(c || '').trim()) ? `${String(c).trim()} €` : String(c || ''));

  const svg = p => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const IKONY = {
    rum: svg('<ellipse cx="18" cy="11" rx="10" ry="3.2"/><path d="M8 11c-2.2 8.7-2.2 17.3 0 26M28 11c2.2 8.7 2.2 17.3 0 26"/><ellipse cx="18" cy="37" rx="10" ry="3.2"/><path d="M7 19.5h22M7 28.5h22"/><circle cx="18" cy="24" r="1.6"/><path d="M33 23h10l-1.2 15.5a1.5 1.5 0 0 1-1.5 1.5h-4.6a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M34 31h8"/>'),
    whisky: svg('<path d="M13 5h7v7c4.5 1.8 7 5 7 9.5V41a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V21.5C6 17 8.5 13.8 13 12z"/><rect x="9.5" y="25" width="14" height="9" rx="1"/><path d="M36 20c-3.5 5.5-3.5 11.5 1.5 14 5-2.5 5-8.5 1.5-14z"/><path d="M37.5 34v6M33.5 41h8"/>'),
    tequila: svg('<path d="M24 41C21 29 20 18 24 6c4 12 3 23 0 35z"/><path d="M23 41C19 31 13 22 5 17c4 10 10 18 18 24z"/><path d="M25 41c4-10 10-19 18-24-4 10-10 18-18 24z"/><path d="M22 41C16 35 10 32 3 31c6 4 12 8 19 10z"/><path d="M26 41c6-6 12-9 19-10-6 4-12 8-19 10z"/><path d="M14 43h20"/>'),
    tanec: svg('<path d="M19 36V11l20-5v25"/><path d="M19 17l20-5"/><circle cx="14" cy="36" r="5"/><circle cx="34" cy="31" r="5"/>'),
    gin: svg('<path d="M17 5h8v6l3 4v26a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V15l3-4z"/><path d="M14 24h14"/><path d="M33 18h10l-3 22h-4z"/><path d="M34.5 26h7"/>'),
    pivo: svg('<path d="M11 13h20v26a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z"/><path d="M31 18h4a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-4"/><path d="M11 13c0-4 3-6 6-5 1-3 6-3 8 0 3-1 6 1 6 5"/><path d="M17 21v15M25 21v15"/>'),
    ine: svg('<path d="M9 6h12l-1.2 12a4.8 4.8 0 0 1-9.6 0z"/><path d="M15 23v14M10 38h10"/><path d="M27 10h12l-1.2 12a4.8 4.8 0 0 1-9.6 0z"/><path d="M33 27v11M28 38h10"/>')
  };
  IKONY.latino = IKONY.tanec;
  IKONY.degustacia = IKONY.whisky;

  /* ---------- Dáta ---------- */
  async function getJSON(url) {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    if (d && d.ok === false) throw new Error(d.chyba || 'Chyba servera');
    return d;
  }

  let akcieCache = null;
  function nacitajAkcie() {
    if (!akcieCache) {
      // data/akcie-doplnky.json: popis, podnadpis či obrázok k akcii podľa id, má prednosť pred tabuľkou
      const doplnky = getJSON('data/akcie-doplnky.json').then(d => d.akcie || {}).catch(() => ({}));
      akcieCache = Promise.all([getJSON(DEMO ? 'data/akcie.json' : API + '?a=akcie'), doplnky])
        .then(([d, dopl]) => (PLATBY = !!d.platby, d.akcie || []).map(a => pripravAkciu({ ...a, ...dopl[a.id] })).filter(Boolean).sort((a, b) => a.start - b.start));
    }
    return akcieCache;
  }

  function pripravAkciu(a) {
    const [y, m, d] = String(a.datum || '').split('-').map(Number);
    if (!y || !m || !d) return null;
    const bezCasu = !/^\d{1,2}:\d{2}$/.test(String(a.cas || ''));
    const [hh, mm] = bezCasu ? [23, 59] : String(a.cas).split(':').map(Number);
    const start = new Date(y, m - 1, d, hh, mm);
    const kapacita = Number(a.kapacita) || 0;
    const volne = kapacita ? Math.max(0, Number(a.volne ?? kapacita)) : 0;
    const online = a.online === true || /^(true|áno|ano|1)$/i.test(String(a.online || ''));
    const onlineOtvorene = online && start - new Date() >= ONLINE_DNI * 864e5;
    return { ...a, typ: String(a.typ || 'ine'), cas: bezCasu ? '' : a.cas, start, kapacita, volne, online, onlineOtvorene, minula: start < new Date() };
  }

  function nacitajNovinky() {
    return getJSON(DEMO ? 'data/novinky.json' : API + '?a=novinky').then(d =>
      (d.novinky || [])
        .map(n => ({ ...n, video: n.video_id || ytId(n.odkaz) }))
        .sort((a, b) => String(b.datum).localeCompare(String(a.datum)))
    );
  }

  function ytId(url) {
    const m = String(url || '').match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
    return m ? m[1] : '';
  }

  function posliMailom(a, d) {
    const termin = `${DNI[a.start.getDay()]} ${fDlho(a.start)}${a.cas ? ' o ' + a.cas : ''}`;
    const telo = [
      'Dobrý deň,', '',
      `${d.ucast === 'online' ? 'objednávam si vzorky na online degustáciu' : 'rezervujem si miesto na akciu'} ${a.nazov}.`, '',
      `Termín: ${termin}`,
      d.ucast === 'online'
        ? `Účasť: online – prosím o zaslanie vzoriek (${d.pocet} ${sklon(d.pocet, 'balíček', 'balíčky', 'balíčkov')})`
        : `Počet miest v bare: ${d.pocet}`,
      d.ucast === 'online' ? `Adresa na doručenie: ${d.adresa}` : null,
      `Meno: ${d.meno}`,
      `E-mail: ${d.email}`,
      `Telefón: ${d.telefon}`,
      d.poznamka ? `Poznámka: ${d.poznamka}` : null,
      '', 'Ďakujem.'
    ].filter(x => x !== null).join('\r\n');
    const adresa = 'mailto:' + (CFG.EMAIL || '') +
      '?subject=' + encodeURIComponent(`${d.ucast === 'online' ? 'Online degustácia' : 'Rezervácia'}: ${a.nazov} (${termin})`) +
      '&body=' + encodeURIComponent(telo);
    window.location.href = adresa;
  }

  async function rezervuj(data, akcia) {
    if (MAILOM) {
      posliMailom(akcia, data);
      return { ok: true, mailom: true };
    }
    if (DEMO) {
      await pauza(700);
      const a = (await nacitajAkcie()).find(x => x.id === data.akcia_id);
      if (!a) return { ok: false, chyba: 'Akciu sme nenašli.' };
      if (data.pocet > a.volne) return { ok: false, chyba: `Zostáva už len ${miesta(a.volne)}.` };
      return { ok: true, volne: a.volne - data.pocet };
    }
    // text/plain = bez CORS preflightu, Apps Script si JSON prečíta z postData
    const r = await fetch(API, { method: 'POST', body: JSON.stringify({ a: 'rezervacia', ...data }) });
    return r.json();
  }

  /* ---------- Akcie ---------- */
  function stav(a) {
    if (a.minula) return { cls: 'st-past', text: 'Prebehlo', moze: false };
    if (!a.kapacita) return { cls: 'st-free', text: 'Bez rezervácie', moze: false };
    if (MAILOM) return { cls: 'st-open', text: 'Rezervovať miesto', moze: true };
    if (a.volne <= 0) return a.onlineOtvorene
      ? { cls: 'st-low', text: 'V bare plno · online voľné', moze: true }
      : { cls: 'st-full', text: 'Vypredané', moze: false };
    if (a.volne <= 5) return { cls: 'st-low', text: 'Už len ' + miesta(a.volne), moze: true };
    return { cls: 'st-open', text: miesta(a.volne), moze: true };
  }

  const kedy = a => `${DNI[a.start.getDay()]}${a.cas ? ' · ' + esc(a.cas) : ''}`;

  function kartaAkcie(a) {
    const s = stav(a);
    return `<article class="ev-card t-${esc(a.typ)}${a.minula ? ' is-past' : ''}">
      <a class="ev-link" href="akcie.html#${encodeURIComponent(a.id)}" data-akcia="${esc(a.id)}">
        <span class="ev-ico" aria-hidden="true">${IKONY[a.typ] || IKONY.ine}</span>
        <span class="ev-date"><span class="ev-d">${fKratko(a.start)}</span><span class="ev-w">${kedy(a)}</span></span>
        <h3 class="ev-title">${esc(a.nazov)}</h3>
        ${a.podnadpis ? `<p class="ev-sub">${esc(a.podnadpis)}</p>` : ''}
        ${a.online && !a.minula ? '<span class="ev-tag">V bare aj online</span>' : ''}
        <span class="ev-foot"><span class="ev-price">${esc(cena(a.cena))}</span><span class="ev-state ${s.cls}">${s.text}</span></span>
      </a>
    </article>`;
  }

  // Popis z tabuľky: každý riadok je odsek, riadky začínajúce „•“ alebo „-“ tvoria zoznam (napr. vzorky degustácie).
  // „Názov – doplnok“ v zozname: názov tučne, doplnok menším písmom.
  function textPopisu(txt) {
    let html = '', zoznam = [];
    const zavri = () => { if (zoznam.length) html += `<ul class="ev-list">${zoznam.join('')}</ul>`; zoznam = []; };
    String(txt || '').split(/\n+/).map(r => r.trim()).filter(Boolean).forEach(r => {
      const m = r.match(/^[•\-–·*]\s*(.+)$/);
      if (!m) { zavri(); html += `<p>${esc(r)}</p>`; return; }
      const [nazov, ...doplnok] = m[1].split(' – ');
      zoznam.push(`<li><strong>${esc(nazov)}</strong>${doplnok.length ? `<span>${esc(doplnok.join(' – '))}</span>` : ''}</li>`);
    });
    zavri();
    return html;
  }

  function detailAkcie(a) {
    const s = stav(a);
    const popis = textPopisu(a.popis);
    const obsadene = a.kapacita ? a.kapacita - a.volne : 0;
    const pct = a.kapacita ? Math.min(100, Math.round((obsadene / a.kapacita) * 100)) : 0;
    const fakty = [
      ['Termín', `${DNI[a.start.getDay()]} ${fDlho(a.start)}`],
      a.cas && (a.koniec ? ['Čas', `${a.cas} – ${a.koniec}`] : ['Začiatok', a.cas]),
      a.cena && [a.online ? 'Cena v bare' : 'Cena', cena(a.cena)],
      a.cena && a.online && ['Online', `${cena(a.cena)} ${DOPRAVA_TEXT}`.trim()],
      ['Kde', a.online ? 'Stromová 1, Trenčín · aj online' : 'Stromová 1, Trenčín']
    ].filter(Boolean);

    let spodok;
    if (s.moze) spodok = formular(a);
    else if (a.minula) spodok = `<p class="note">Táto akcia už prebehla. Pozrite si <a href="akcie.html" data-close>ďalšie termíny</a>.</p>`;
    else if (!a.kapacita) spodok = `<p class="note">Na túto akciu sa miesto nerezervuje, stačí prísť.</p>`;
    else spodok = `<p class="note">Kapacita je naplnená. Ak sa miesto uvoľní, dáme vedieť na <a href="${esc(FB)}" target="_blank" rel="noopener">Facebooku</a>, alebo sa informujte na <a href="${TEL_HREF}">${esc(TEL)}</a>.</p>`;

    return `<div class="ev-detail t-${esc(a.typ)}">
      <div class="ev-detail-head">
        <span class="ev-ico" aria-hidden="true">${IKONY[a.typ] || IKONY.ine}</span>
        <div>
          <p class="eyebrow">${fKratko(a.start)} · ${kedy(a)}</p>
          <h2>${esc(a.nazov)}</h2>
          ${a.podnadpis ? `<p class="ev-sub">${esc(a.podnadpis)}</p>` : ''}
        </div>
      </div>
      ${a.obrazok ? `<img class="ev-img" src="${esc(a.obrazok)}" alt="">` : ''}
      ${popis ? `<div class="ev-body">${popis}</div>` : ''}
      ${a.odkaz ? `<p><a class="btn btn-ghost btn-sm" href="${esc(a.odkaz)}">${esc(a.odkaz_text || 'Všetko o akcii')}</a></p>` : ''}
      <dl class="ev-facts">${fakty.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${a.kapacita && !a.minula && !MAILOM ? `<div class="cap"><span class="cap-bar"><i style="width:${pct}%"></i></span><span>${s.text}</span></div>` : ''}
      ${spodok}
    </div>`;
  }

  function formular(a) {
    const barPlno = !MAILOM && a.kapacita > 0 && a.volne <= 0;
    const max = MAILOM || barPlno ? MAX_OSOB : Math.max(1, Math.min(MAX_OSOB, a.volne));
    const ucast = a.online ? `<fieldset class="ucast">
        <legend>Ako sa zúčastníte</legend>
        <label class="opt"><input type="radio" name="ucast" value="bar"${barPlno ? ' disabled' : ' checked'}><span><strong>V bare</strong>${barPlno ? 'kapacita baru je naplnená' : 'Stromová 1, Trenčín'}</span></label>
        <label class="opt"><input type="radio" name="ucast" value="online"${a.onlineOtvorene ? (barPlno ? ' checked' : '') : ' disabled'}><span><strong>Online</strong>${a.onlineOtvorene ? `vzorky vám pošleme domov${DOPRAVA ? ` cez Packetu (${DOPRAVA} € doprava)` : ''}, degustujete s nami cez prenos alebo zo záznamu` : `objednávky vzoriek sme uzavreli ${ONLINE_DNI} dní pred degustáciou`}</span></label>
      </fieldset>
      <div class="adresa-box" hidden>
        <label class="fld"><span>Adresa na doručenie vzoriek</span><input name="adresa" autocomplete="street-address" maxlength="200" placeholder="Ulica a číslo, PSČ, mesto"></label>
      </div>` : '';
    const moznosti = Array.from({ length: max }, (_, i) => `<option value="${i + 1}">${osob(i + 1)}</option>`).join('');
    const alko = ALKO.includes(a.typ);
    const platene = !DEMO && cisloCeny(a.cena) > 0;
    const karta = PLATBY && platene;
    const platba = platene ? `<fieldset class="ucast platba-volba">
        <legend>Platba</legend>
        ${karta ? '<label class="opt"><input type="radio" name="platba" value="karta" checked><span><strong>Kartou teraz <b class="suma"></b></strong>kartou, Apple Pay alebo Google Pay cez zabezpečenú bránu Stripe</span></label>' : ''}
        <label class="opt"><input type="radio" name="platba" value="neskor"${karta ? '' : ' checked'}><span class="neskor"><strong>Len rezervovať, zaplatím na mieste</strong>v hotovosti alebo kartou v bare</span></label>
        <label class="opt opt-voucher"><input type="radio" name="platba" value="voucher"><span><strong>Mám voucher zo Zľavomatu</strong>len rezervácia, nič neplatíte – voucher ukážete pri vstupe</span></label>
      </fieldset>
      <div class="voucher-box" hidden>
        <label class="fld"><span>Kód voucheru <em>(nepovinné, ak ho máte po ruke)</em></span><input name="voucher" maxlength="40" autocomplete="off" placeholder="napr. ZM-1234-5678"></label>
      </div>` : '';
    return `<form class="book" novalidate>
      <h3>Rezervovať miesto</h3>
      ${ucast}
      <div class="hp" aria-hidden="true"><label>Nevypĺňajte <input name="web" tabindex="-1" autocomplete="off"></label></div>
      <div class="row2">
        <label class="fld"><span>Meno a priezvisko</span><input name="meno" autocomplete="name" maxlength="80" required></label>
        <label class="fld"><span class="pocet-lbl">Počet miest</span><select name="pocet">${moznosti}</select></label>
      </div>
      <div class="row2">
        <label class="fld"><span>E-mail</span><input type="email" name="email" autocomplete="email" maxlength="120" required></label>
        <label class="fld"><span>Telefón</span><input type="tel" name="telefon" autocomplete="tel" maxlength="30" placeholder="09xx xxx xxx" required></label>
      </div>
      <label class="fld"><span>Poznámka <em>(nepovinné)</em></span><textarea name="poznamka" rows="2" maxlength="500"></textarea></label>
      ${karta ? `<label class="opt opt-darcek"><input type="checkbox" name="darcek"${darcekZHashu ? ' checked' : ''}><span><strong>🎁 Kupujem ako darček</strong>zaplatíte kartou a hneď si vytlačíte darčekovú poukážku s menom obdarovaného</span></label>
      <div class="darcek-box"${darcekZHashu ? '' : ' hidden'}>
        <div class="row2">
          <label class="fld"><span>Pre koho je darček</span><input name="darcek_pre" maxlength="60" placeholder="meno na poukážku"></label>
          <label class="fld"><span>Venovanie <em>(nepovinné)</em></span><input name="darcek_text" maxlength="90" placeholder="Všetko najlepšie!"></label>
        </div>
      </div>` : ''}
      ${platba}
      ${alko ? '<label class="chk"><input type="checkbox" name="vek"> <span>Všetci, pre ktorých rezervujem, majú viac ako 18 rokov.</span></label>' : ''}
      <label class="chk"><input type="checkbox" name="suhlas"> <span>Beriem na vedomie <a href="ochrana-udajov.html" target="_blank">informácie o spracovaní osobných údajov</a>.</span></label>
      <p class="form-msg" role="alert"></p>
      <button class="btn" type="submit">Rezervovať</button>
      <p class="fine">${karta ? 'Pri platbe kartou vás presmerujeme na zabezpečenú bránu Stripe a miesto vám medzitým podržíme. Platbou súhlasíte s <a href="podmienky.html" target="_blank">obchodnými podmienkami</a>.' : a.online ? 'V bare sa platí na mieste, pri online degustácii vám platobné údaje pošleme e-mailom.' : 'Platí sa na mieste.'}${platene ? ' Voucher zo Zľavomatu platí len na degustáciu v bare.' : ''} ${MAILOM ? 'Rezerváciu vám potvrdíme e-mailom alebo telefonicky.' : DEMO ? '' : 'Potvrdenie vám príde e-mailom.'}</p>
    </form>`;
  }

  async function odoslat(e, a, f) {
    e.preventDefault();
    const msg = $('.form-msg', f);
    const btn = $('button[type=submit]', f);
    const fd = new FormData(f);
    const txt = k => String(fd.get(k) || '').trim();
    const data = {
      akcia_id: a.id, meno: txt('meno'), email: txt('email'), telefon: txt('telefon'),
      pocet: parseInt(fd.get('pocet'), 10) || 1, poznamka: txt('poznamka'), suhlas: !!fd.get('suhlas'), web: txt('web'),
      ucast: String(fd.get('ucast') || 'bar'), adresa: txt('adresa'),
      platba: ['karta', 'voucher'].includes(fd.get('platba')) ? fd.get('platba') : 'neskor', voucher: txt('voucher')
    };
    if (data.ucast === 'online' && data.platba === 'voucher') data.platba = 'neskor';
    if (data.platba !== 'voucher') data.voucher = '';
    const darcek = !!fd.get('darcek');
    const darcekPre = txt('darcek_pre');
    if (darcek) {
      data.platba = 'karta';
      data.voucher = '';
      // venovanie ide aj do tabuľky (Rezervácie → poznámka), aby sa poukážka dala vystaviť znova
      const venovanie = txt('darcek_text');
      data.poznamka = [`DARČEK pre: ${darcekPre}`, venovanie ? `Venovanie: „${venovanie}“` : '', data.poznamka].filter(Boolean).join(' | ').slice(0, 500);
    }

    $$('.bad', f).forEach(x => x.classList.remove('bad'));
    const chyby = [];
    const zle = (meno, text) => { f.elements[meno] && f.elements[meno].classList.add('bad'); chyby.push(text); };
    if (data.meno.length < 2) zle('meno', 'Vyplňte meno.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) zle('email', 'Skontrolujte e-mail.');
    if (data.telefon.replace(/\D/g, '').length < 9) zle('telefon', 'Skontrolujte telefónne číslo.');
    if (data.ucast === 'online' && data.adresa.length < 10) zle('adresa', 'Doplňte adresu, kam pošleme vzorky.');
    if (f.elements.vek && !f.elements.vek.checked) zle('vek', 'Degustácie sú len pre plnoletých.');
    if (!data.suhlas) zle('suhlas', 'Potvrďte, prosím, informácie o spracovaní údajov.');
    if (darcek && darcekPre.length < 2) zle('darcek_pre', 'Napíšte, pre koho je darček – meno pôjde na poukážku.');
    if (chyby.length) {
      msg.textContent = chyby[0];
      $('.bad', f).focus();
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Odosielam…';
    msg.textContent = '';
    try {
      const res = await rezervuj(data, a);
      if (!res || !res.ok) throw new Error((res && res.chyba) || 'Rezerváciu sa nepodarilo uložiť.');
      if (darcek) ulozDarcek({
        pre: darcekPre, venovanie: txt('darcek_text'), od: data.meno, akcia: a.nazov, podnadpis: a.podnadpis || '',
        datum: isoDen(a.start), cas: a.cas || '', koniec: a.koniec || '', pocet: data.pocet,
        online: data.ucast === 'online', typ: a.typ, obj: res.obj || '', t: Date.now()
      });
      if (res.platba) {
        btn.textContent = 'Presmerúvam na platbu…';
        window.location.href = res.platba;
        return;
      }
      if (typeof res.volne === 'number') a.volne = res.volne;
      const box = document.createElement('div');
      box.className = 'ok-box';
      box.tabIndex = -1;
      const online = data.ucast === 'online';
      const balicky = `<strong>${data.pocet} ${sklon(data.pocet, 'balíček', 'balíčky', 'balíčkov')}</strong>`;
      const kedyText = `${esc(a.nazov)}, ${DNI[a.start.getDay()]} ${fDlho(a.start)}${a.cas ? ' o ' + esc(a.cas) : ''}`;
      box.innerHTML = res.mailom
        ? `<h3>Ešte jedno kliknutie</h3>
        <p>Otvorili sme vám e-mail ${online ? `s objednávkou vzoriek (${balicky})` : `s rezerváciou pre <strong>${osob(data.pocet)}</strong>`} na ${kedyText}. Stačí ho odoslať.</p>
        <p>Ak sa e-mail neotvoril, napíšte nám na <a href="mailto:${esc(CFG.EMAIL || '')}">${esc(CFG.EMAIL || '')}</a> alebo zavolajte na <a href="${TEL_HREF}">${esc(TEL)}</a>. Rezerváciu vám potvrdíme.</p>`
        : `<h3>${online ? 'Objednávka prijatá' : 'Miesto je vaše'}</h3>
        <p>Ďakujeme, ${esc(data.meno.split(/\s+/)[0])}! Zapísali sme ${online ? `objednávku vzoriek (${balicky})` : `miesto pre <strong>${osob(data.pocet)}</strong>`} na ${kedyText}.</p>
        ${online ? '<p>Platobné údaje a informácie k doručeniu vzoriek vám pošleme e-mailom. Odkaz na prenos pošleme pred degustáciou a záznam vám zostane.</p>' : ''}
        ${data.platba === 'voucher' ? '<p>Voucher zo Zľavomatu si pripravte pri vstupe – vytlačený alebo v mobile.</p>' : ''}
        ${darcek ? '<p><a class="btn btn-sm" href="darcek.html">🎁 Darčeková poukážka</a></p>' : ''}
        <p>${DEMO ? '<em>Ukážkový režim – nič sa neuložilo.</em>' : `Potvrdenie sme poslali na <strong>${esc(data.email)}</strong>.`} Ak niečo potrebujete zmeniť, zavolajte na <a href="${TEL_HREF}">${esc(TEL)}</a>.</p>`;
      f.replaceWith(box);
      box.focus();
      const cap = $('.cap', box.parentNode);
      if (cap) cap.remove();
      document.dispatchEvent(new CustomEvent('sf:zmena'));
    } catch (err) {
      msg.textContent = /fetch|network/i.test(err.message)
        ? `Nepodarilo sa spojiť so serverom. Skúste to znova alebo zavolajte na ${TEL}.`
        : err.message;
      btn.disabled = false;
      if (f._suma) f._suma(); else btn.textContent = 'Rezervovať';
    }
  }

  function otvorAkciu(a) {
    const m = otvorModal(detailAkcie(a), 'm-akcia', `Detail akcie ${a.nazov}`);
    const f = $('form.book', m);
    if (f) f.addEventListener('submit', e => odoslat(e, a, f));
    if (f && f.elements.platba) {
      // suma na tlačidle a texty podľa spôsobu platby
      f._suma = () => {
        const online = f.elements.ucast && f.elements.ucast.value === 'online';
        const pocet = parseInt(f.elements.pocet.value, 10) || 1;
        const suma = (cisloCeny(a.cena) + (online ? DOPRAVA : 0)) * pocet;
        const vOpt = $('.opt-voucher', f);
        const darcek = !!(f.elements.darcek && f.elements.darcek.checked);
        vOpt.hidden = online || darcek;
        $('input[value=neskor]', f).closest('.opt').hidden = darcek;
        if (darcek && $('input[value=karta]', f)) $('input[value=karta]', f).checked = true;
        if ($('.darcek-box', f)) $('.darcek-box', f).hidden = !darcek;
        if (online && f.elements.platba.value === 'voucher') $('input[value=neskor]', f).checked = true;
        const sposob = f.elements.platba.value;
        const kartou = sposob === 'karta';
        if ($('.suma', f)) $('.suma', f).textContent = '· ' + eur(suma);
        $('.neskor', f).innerHTML = online
          ? '<strong>Prevodom</strong>platobné údaje vám pošleme e-mailom'
          : '<strong>Len rezervovať, zaplatím na mieste</strong>v hotovosti alebo kartou v bare';
        $('.voucher-box', f).hidden = sposob !== 'voucher';
        $('button[type=submit]', f).textContent = kartou ? `Zaplatiť ${eur(suma)}` : online ? 'Objednať vzorky' : 'Rezervovať';
      };
      f.addEventListener('change', () => f._suma());
      f._suma();
    }
    if (f && a.online) {
      // prepínač V bare / Online: adresa, názov poľa a počet možností
      const prepni = () => {
        const online = f.elements.ucast.value === 'online';
        $('.adresa-box', f).hidden = !online;
        $('.pocet-lbl', f).textContent = online ? 'Počet balíčkov vzoriek' : 'Počet miest';
        const max = online || MAILOM ? MAX_OSOB : Math.max(1, Math.min(MAX_OSOB, a.volne));
        const sel = f.elements.pocet;
        const bolo = parseInt(sel.value, 10) || 1;
        sel.innerHTML = Array.from({ length: max }, (_, i) =>
          `<option value="${i + 1}">${online ? `${i + 1} ${sklon(i + 1, 'balíček', 'balíčky', 'balíčkov')}` : osob(i + 1)}</option>`).join('');
        sel.value = String(Math.min(bolo, max));
        if (f._suma) f._suma();
      };
      f.addEventListener('change', e => { if (e.target.name === 'ucast') prepni(); });
      prepni();
    }
    history.replaceState(null, '', '#' + encodeURIComponent(a.id));
  }

  /* ---------- Súkromné akcie (dopyt) ---------- */
  const DRUHY = {
    degustacia: { nazov: 'Súkromná degustácia', kratko: 'Degustácia', popis: CFG.SUKROMNA_CENA || '', typ: 'whisky' },
    podujatie: { nazov: 'Teambuilding / firemná akcia', kratko: 'Teambuilding, firemná akcia, oslava', popis: 'priestor zadarmo, platíte len konzumáciu', typ: 'ine' }
  };

  const STYLY = ['Bez degustácie', 'Whisky', 'Rum', 'Cesta okolo sveta alkoholu', 'Ešte neviem'];
  const JEDLO = ['Prinesieme si vlastné', 'Vybavte nám catering', 'Ešte neviem', 'Bez jedla'];

  function formularDopyt(druh) {
    const zajtra = new Date(Date.now() + 864e5);
    const min = `${zajtra.getFullYear()}-${String(zajtra.getMonth() + 1).padStart(2, '0')}-${String(zajtra.getDate()).padStart(2, '0')}`;
    return `<form class="book" novalidate>
      <fieldset class="ucast dopyt-druh">
        <legend>Čo si objednávate</legend>
        ${Object.entries(DRUHY).map(([k, d]) => `<label class="opt"><input type="radio" name="druh" value="${k}"${k === druh ? ' checked' : ''}><span><strong>${d.kratko}</strong>${esc(d.popis)}</span></label>`).join('')}
      </fieldset>
      <div class="hp" aria-hidden="true"><label>Nevypĺňajte <input name="web" tabindex="-1" autocomplete="off"></label></div>
      <label class="fld destilat"><span>Čo chcete ochutnať</span><select name="destilat"><option>Whisky</option><option>Rum</option><option>Whisky aj rum</option><option>Cesta okolo sveta alkoholu</option><option>Nechám na vás</option></select></label>
      <div class="row2 akcia-volby">
        <label class="fld"><span>Riadená degustácia</span><select name="styl">${STYLY.map(s => `<option>${s}</option>`).join('')}</select></label>
        <label class="fld"><span>Jedlo</span><select name="jedlo">${JEDLO.map(s => `<option>${s}</option>`).join('')}</select></label>
      </div>
      <div class="row2">
        <label class="fld"><span>Termín</span><input type="date" name="datum" min="${min}" required></label>
        <label class="fld"><span>Čas <em>(približne)</em></span><input type="time" name="cas" step="900"></label>
      </div>
      <div class="row2">
        <label class="fld"><span>Meno a priezvisko</span><input name="meno" autocomplete="name" maxlength="80" required></label>
        <label class="fld"><span>Počet osôb</span><input type="number" name="pocet" min="1" max="80" inputmode="numeric" value="4" required></label>
      </div>
      <div class="row2">
        <label class="fld"><span>E-mail</span><input type="email" name="email" autocomplete="email" maxlength="120" required></label>
        <label class="fld"><span>Telefón</span><input type="tel" name="telefon" autocomplete="tel" maxlength="30" placeholder="09xx xxx xxx" required></label>
      </div>
      <label class="fld"><span>Poznámka <em>(príležitosť, želania)</em></span><textarea name="poznamka" rows="3" maxlength="800"></textarea></label>
      <label class="chk vek-chk"><input type="checkbox" name="vek"> <span>Všetci účastníci degustácie majú viac ako 18 rokov.</span></label>
      <label class="chk"><input type="checkbox" name="suhlas"> <span>Beriem na vedomie <a href="ochrana-udajov.html" target="_blank">informácie o spracovaní osobných údajov</a>.</span></label>
      <p class="form-msg" role="alert"></p>
      <button class="btn" type="submit">Odoslať dopyt</button>
      <p class="fine">Termín vám potvrdíme e-mailom alebo telefonicky, ${MAILOM ? 'zvyčajne do dvoch dní' : 'podrobnosti a cenu nájdete v e-maile, ktorý vám hneď príde'}.</p>
    </form>`;
  }

  function otvorDopyt(druh, styl) {
    druh = DRUHY[druh] ? druh : 'degustacia';
    const m = otvorModal(`<div class="ev-detail t-${DRUHY[druh].typ}">
      <div class="ev-detail-head">
        <span class="ev-ico" aria-hidden="true">${IKONY[DRUHY[druh].typ]}</span>
        <div>
          <p class="eyebrow">Na objednávku</p>
          <h2>Súkromná akcia</h2>
          <p class="ev-sub">Napíšte nám termín a počet ľudí, ozveme sa s potvrdením.</p>
        </div>
      </div>
      ${formularDopyt(druh)}
    </div>`, 'm-akcia', 'Súkromná akcia');
    const f = $('form.book', m);
    if (styl && STYLY.includes(styl)) f.elements.styl.value = styl;
    if (druh === 'podujatie') f.elements.pocet.value = 10;
    const prepni = () => {
      const deg = f.elements.druh.value === 'degustacia';
      $('.destilat', f).hidden = !deg;
      $('.akcia-volby', f).hidden = deg;
      $('.vek-chk', f).hidden = !deg;
      const det = $('.ev-detail', m);
      det.className = `ev-detail t-${deg ? 'whisky' : 'ine'}`;
      $('.ev-detail-head .ev-ico', m).innerHTML = IKONY[deg ? 'whisky' : 'ine'];
    };
    f.addEventListener('change', e => { if (e.target.name === 'druh') prepni(); });
    f.addEventListener('submit', e => odoslatDopyt(e, f));
    prepni();
  }

  function dopytMailom(d) {
    const druh = DRUHY[d.druh];
    const kedy = `${fDatum(d.datum + 'T12:00')}${d.cas ? ' okolo ' + d.cas : ''}`;
    const telo = [
      'Dobrý deň,', '',
      d.druh === 'degustacia' ? 'mám záujem o súkromnú degustáciu.' : 'mám záujem o firemnú akciu alebo oslavu u vás.', '',
      `Termín: ${kedy}`,
      `Počet osôb: ${d.pocet}`,
      d.druh === 'degustacia' ? `Destilát: ${d.destilat}` : null,
      `Meno: ${d.meno}`,
      `E-mail: ${d.email}`,
      `Telefón: ${d.telefon}`,
      d.poznamka ? `Poznámka: ${d.poznamka}` : null,
      '', 'Ďakujem.'
    ].filter(x => x !== null).join('\r\n');
    window.location.href = 'mailto:' + (CFG.EMAIL || '') +
      '?subject=' + encodeURIComponent(`${druh.nazov}: ${kedy}, ${d.pocet} os.`) +
      '&body=' + encodeURIComponent(telo);
  }

  async function odoslatDopyt(e, f) {
    e.preventDefault();
    const msg = $('.form-msg', f);
    const btn = $('button[type=submit]', f);
    const fd = new FormData(f);
    const txt = k => String(fd.get(k) || '').trim();
    const d = {
      druh: txt('druh') === 'podujatie' ? 'podujatie' : 'degustacia', datum: txt('datum'), cas: txt('cas'),
      pocet: parseInt(fd.get('pocet'), 10) || 0, destilat: txt('destilat'), meno: txt('meno'), email: txt('email'),
      telefon: txt('telefon'), poznamka: txt('poznamka'), suhlas: !!fd.get('suhlas'), web: txt('web')
    };
    if (d.druh === 'podujatie') {
      d.destilat = '';
      d.poznamka = [`Degustácia: ${txt('styl')}`, `Jedlo: ${txt('jedlo')}`, d.poznamka].filter(Boolean).join(' | ').slice(0, 800);
    }

    $$('.bad', f).forEach(x => x.classList.remove('bad'));
    const chyby = [];
    const zle = (meno, text) => { f.elements[meno] && f.elements[meno].classList.add('bad'); chyby.push(text); };
    const den = new Date(d.datum + 'T23:59');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.datum) || isNaN(den) || den < new Date()) zle('datum', 'Vyberte termín, najskôr zajtra.');
    if (!(d.pocet >= 1 && d.pocet <= 80)) zle('pocet', 'Zadajte počet osôb.');
    if (d.meno.length < 2) zle('meno', 'Vyplňte meno.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) zle('email', 'Skontrolujte e-mail.');
    if (d.telefon.replace(/\D/g, '').length < 9) zle('telefon', 'Skontrolujte telefónne číslo.');
    if (d.druh === 'degustacia' && !f.elements.vek.checked) zle('vek', 'Degustácie sú len pre plnoletých.');
    if (!d.suhlas) zle('suhlas', 'Potvrďte, prosím, informácie o spracovaní údajov.');
    if (chyby.length) {
      msg.textContent = chyby[0];
      $('.bad', f).focus();
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Odosielam…';
    msg.textContent = '';
    try {
      let res;
      if (MAILOM) { dopytMailom(d); res = { ok: true, mailom: true }; }
      else if (DEMO) { await pauza(700); res = { ok: true }; }
      else res = await (await fetch(API, { method: 'POST', body: JSON.stringify({ a: 'dopyt', ...d }) })).json();
      if (!res || !res.ok) throw new Error((res && res.chyba) || 'Dopyt sa nepodarilo odoslať.');
      const kedyText = `${fDatum(d.datum + 'T12:00')}, ${osob(d.pocet)}`;
      const box = document.createElement('div');
      box.className = 'ok-box';
      box.tabIndex = -1;
      box.innerHTML = res.mailom
        ? `<h3>Ešte jedno kliknutie</h3>
        <p>Otvorili sme vám e-mail s dopytom (${esc(kedyText)}). Stačí ho odoslať.</p>
        <p>Ak sa e-mail neotvoril, napíšte nám na <a href="mailto:${esc(CFG.EMAIL || '')}">${esc(CFG.EMAIL || '')}</a> alebo zavolajte na <a href="${TEL_HREF}">${esc(TEL)}</a>.</p>`
        : `<h3>Dopyt prijatý</h3>
        <p>Ďakujeme, ${esc(d.meno.split(/\s+/)[0])}! Máme váš dopyt na ${esc(kedyText)}.</p>
        <p>${DEMO ? '<em>Ukážkový režim – nič sa neodoslalo.</em>' : `Podrobnosti sme poslali na <strong>${esc(d.email)}</strong>. Termín vám potvrdíme čo najskôr.`}</p>`;
      f.replaceWith(box);
      box.focus();
    } catch (err) {
      msg.textContent = /fetch|network/i.test(err.message)
        ? `Nepodarilo sa spojiť so serverom. Skúste to znova alebo zavolajte na ${TEL}.`
        : err.message;
      btn.disabled = false;
      btn.textContent = 'Odoslať dopyt';
    }
  }

  /* ---------- Súkromná degustácia v bare: výber voľného dňa + platba vopred ---------- */
  let sukromnaCache = null;
  function nacitajSukromnu() {
    if (!sukromnaCache) sukromnaCache = getJSON(API + '?a=sukromna').catch(err => { sukromnaCache = null; throw err; });
    return sukromnaCache;
  }
  const isoDen = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const zIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const DESTILATY = ['Whisky', 'Rum', 'Whisky aj rum', 'Cesta okolo sveta alkoholu', 'Nechám na vás'];

  async function otvorSukromnu(sprava) {
    const cenaTxt = CFG.SUKROMNA_CENA || '120 € pre 4 osoby';
    const m = otvorModal(`<div class="ev-detail t-whisky">
      <div class="ev-detail-head">
        <span class="ev-ico" aria-hidden="true">${IKONY.whisky}</span>
        <div>
          <p class="eyebrow">Súkromná degustácia v bare</p>
          <h2>Vyberte si termín</h2>
          <p class="ev-sub">${esc(cenaTxt)} · zaplatíte hneď online a večer je len váš</p>
        </div>
      </div>
      <div class="sk-obsah"><div class="skel sk-skel"></div></div>
    </div>`, 'm-akcia', 'Súkromná degustácia – výber termínu');
    const obsah = $('.sk-obsah', m);
    const naDopyt = text => {
      obsah.innerHTML = `<div class="note sk-note"><p>${text}</p><button class="btn" type="button">Poslať dopyt</button><p class="fine">Alebo zavolajte na <a href="${TEL_HREF}">${esc(TEL)}</a>.</p></div>`;
      $('button', obsah).addEventListener('click', () => otvorDopyt('degustacia'));
    };
    if (DEMO) { naDopyt('Online výber termínu je dočasne nedostupný. Napíšte nám, kedy by ste chceli prísť.'); return; }
    let info;
    try {
      info = await nacitajSukromnu();
    } catch (err) {
      console.error(err);
      if (m.isConnected) naDopyt('Voľné termíny sa nepodarilo načítať. Pošlite nám dopyt a termín potvrdíme.');
      return;
    }
    if (!m.isConnected) return;
    if (!info.platby) { naDopyt('Platba kartou je dočasne nedostupná. Pošlite nám dopyt a termín potvrdíme.'); return; }

    const obsadene = new Set(info.obsadene || []);
    const prvy = zIso(info.od);
    const posl = zIso(info.do);
    const volny = iso => iso >= info.od && iso <= info.do && !obsadene.has(iso);
    let mes = new Date(prvy.getFullYear(), prvy.getMonth(), 1);
    // ak v prvom mesiaci nič voľné nie je, začneme ďalším
    for (let k = 0; k < 3; k++) {
      const koniec = new Date(mes.getFullYear(), mes.getMonth() + 1, 0);
      let ma = false;
      for (let d = new Date(mes); d <= koniec; d.setDate(d.getDate() + 1)) if (volny(isoDen(d))) { ma = true; break; }
      if (ma || koniec >= posl) break;
      mes = new Date(mes.getFullYear(), mes.getMonth() + 1, 1);
    }
    let vybrany = '';
    const osobZaklad = info.osob || 4;
    const dalsia = Number(info.dalsia) || 0;
    const osobMax = dalsia ? Math.max(osobZaklad, Number(info.max) || osobZaklad) : osobZaklad;
    const sumaPre = n => info.cena + Math.max(0, n - osobZaklad) * dalsia;
    const casy = info.casy || [];
    const predvolenyCas = casy.includes('18:00') ? '18:00' : casy[0];

    obsah.innerHTML = `<div class="sk-cal"></div>
      <form class="book sk-form" novalidate>
        <p class="sk-vybrane" aria-live="polite">Kliknite na voľný deň v kalendári.</p>
        <div class="hp" aria-hidden="true"><label>Nevypĺňajte <input name="web" tabindex="-1" autocomplete="off"></label></div>
        <div class="row2">
          <label class="fld"><span>Začiatok</span><select name="cas">${casy.map(c => `<option${c === predvolenyCas ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
          <label class="fld"><span>Počet osôb</span><select name="pocet">${Array.from({ length: osobMax }, (_, i) => `<option value="${i + 1}"${i + 1 === osobZaklad ? ' selected' : ''}>${osob(i + 1)}${i + 1 > osobZaklad ? ` (+${esc(eur((i + 1 - osobZaklad) * dalsia))})` : ''}</option>`).join('')}</select></label>
        </div>
        <label class="fld"><span>Čo chcete ochutnať</span><select name="destilat">${DESTILATY.map(x => `<option>${x}</option>`).join('')}</select></label>
        <div class="row2">
          <label class="fld"><span>Meno a priezvisko</span><input name="meno" autocomplete="name" maxlength="80" required></label>
          <label class="fld"><span>Telefón</span><input type="tel" name="telefon" autocomplete="tel" maxlength="30" placeholder="09xx xxx xxx" required></label>
        </div>
        <label class="fld"><span>E-mail</span><input type="email" name="email" autocomplete="email" maxlength="120" required></label>
        <label class="fld"><span>Poznámka <em>(príležitosť, obľúbené značky – nepovinné)</em></span><textarea name="poznamka" rows="2" maxlength="800"></textarea></label>
        <label class="chk"><input type="checkbox" name="vek"> <span>Všetci účastníci degustácie majú viac ako 18 rokov.</span></label>
        <label class="chk"><input type="checkbox" name="suhlas"> <span>Beriem na vedomie <a href="ochrana-udajov.html" target="_blank">informácie o spracovaní osobných údajov</a>.</span></label>
        <label class="chk"><input type="checkbox" name="podmienky"> <span>Súhlasím s <a href="podmienky.html" target="_blank">obchodnými podmienkami</a>.</span></label>
        <dl class="sum-list sk-sum"></dl>
        <p class="sum-total"><span>Spolu</span><strong class="sk-spolu">${esc(eur(info.cena))}</strong></p>
        <p class="form-msg" role="alert">${sprava ? esc(sprava) : ''}</p>
        <button class="btn" type="submit">Zaplatiť ${esc(eur(info.cena))}</button>
        <p class="fine">Zaplatíte kartou, Apple Pay alebo Google Pay cez zabezpečenú bránu Stripe a termín vám medzitým podržíme. Potvrdenie príde e-mailom. Zrušenie najneskôr 48 hodín vopred – vrátime celú sumu. Máte voucher zo Zľavomatu alebo chcete iný termín? <button class="link-btn sk-dopyt" type="button">Pošlite nám dopyt</button>.</p>
      </form>`;
    const cal = $('.sk-cal', obsah);
    const f = $('form', obsah);
    const vybraneText = $('.sk-vybrane', f);

    const render = () => {
      const y = mes.getFullYear();
      const mm = mes.getMonth();
      const posun = (new Date(y, mm, 1).getDay() + 6) % 7;
      const pocetDni = new Date(y, mm + 1, 0).getDate();
      const skor = new Date(y, mm, 1) > new Date(prvy.getFullYear(), prvy.getMonth(), 1);
      const neskor = new Date(y, mm + 1, 1) <= posl;
      let h = `<div class="cal-head">
          <button class="cal-nav" type="button" data-sk="-1" aria-label="Predchádzajúci mesiac"${skor ? '' : ' disabled'}>&lsaquo;</button>
          <h3 aria-live="polite">${MES[mm]} ${y}</h3>
          <button class="cal-nav" type="button" data-sk="1" aria-label="Nasledujúci mesiac"${neskor ? '' : ' disabled'}>&rsaquo;</button>
        </div><div class="sk-grid">${DNI_KR.map(d => `<div class="cal-dow">${d}</div>`).join('')}`;
      for (let k = 0; k < posun; k++) h += '<span class="sk-day prazdny" aria-hidden="true"></span>';
      for (let den = 1; den <= pocetDni; den++) {
        const d = new Date(y, mm, den);
        const iso = isoDen(d);
        const ok = volny(iso);
        h += `<button type="button" class="sk-day" data-den="${iso}"${ok ? '' : ' disabled'} aria-pressed="${iso === vybrany}" aria-label="${DNI[d.getDay()]} ${den}. ${MES_GEN[mm]}${ok ? ' – voľné' : ' – obsadené'}">${den}</button>`;
      }
      cal.innerHTML = h + `</div><p class="sk-legend"><span><i></i>voľné</span><span><i class="x"></i>obsadené</span></p>`;
    };
    cal.addEventListener('click', e => {
      const nav = e.target.closest('[data-sk]');
      if (nav && !nav.disabled) { mes = new Date(mes.getFullYear(), mes.getMonth() + Number(nav.dataset.sk), 1); render(); return; }
      const b = e.target.closest('[data-den]');
      if (!b || b.disabled) return;
      vybrany = b.dataset.den;
      const d = zIso(vybrany);
      vybraneText.innerHTML = `Vybraný termín: <strong>${DNI[d.getDay()]} ${d.getDate()}. ${MES_GEN[d.getMonth()]}</strong>`;
      $('.form-msg', f).textContent = '';
      render();
      const fokus = $(`[data-den="${vybrany}"]`, cal);
      if (fokus) fokus.focus({ preventScroll: true });
      if (window.matchMedia('(max-width: 700px)').matches) vybraneText.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('.sk-dopyt', f).addEventListener('click', () => otvorDopyt('degustacia'));
    // rozpis ceny a suma na tlačidle podľa počtu osôb
    const prepocitaj = () => {
      const n = parseInt(f.elements.pocet.value, 10) || osobZaklad;
      const navyse = Math.max(0, n - osobZaklad);
      $('.sk-sum', f).innerHTML = `<div><dt>Súkromná degustácia <small>${osob(osobZaklad)} v cene</small></dt><dd>${esc(eur(info.cena))}</dd></div>` +
        (navyse ? `<div><dt>${navyse} × ďalšia osoba <small>po ${esc(eur(dalsia))}</small></dt><dd>${esc(eur(navyse * dalsia))}</dd></div>` : '');
      $('.sk-spolu', f).textContent = eur(sumaPre(n));
      const btn = $('button[type=submit]', f);
      if (!btn.disabled) btn.textContent = `Zaplatiť ${eur(sumaPre(n))}`;
    };
    f.elements.pocet.addEventListener('change', prepocitaj);
    prepocitaj();
    render();

    f.addEventListener('submit', async e => {
      e.preventDefault();
      const msg = $('.form-msg', f);
      const btn = $('button[type=submit]', f);
      const fd = new FormData(f);
      const txt = k => String(fd.get(k) || '').trim();
      const d = {
        datum: vybrany, cas: txt('cas'), pocet: parseInt(fd.get('pocet'), 10) || osobZaklad, destilat: txt('destilat'),
        meno: txt('meno'), email: txt('email'), telefon: txt('telefon'), poznamka: txt('poznamka'),
        vek: !!fd.get('vek'), suhlas: !!fd.get('suhlas'), podmienky: !!fd.get('podmienky'), web: txt('web')
      };
      $$('.bad', f).forEach(x => x.classList.remove('bad'));
      const chyby = [];
      const zle = (meno, text) => { f.elements[meno] && f.elements[meno].classList.add('bad'); chyby.push(text); };
      if (!d.datum) chyby.push('Najprv vyberte voľný deň v kalendári.');
      if (d.meno.length < 2) zle('meno', 'Vyplňte meno.');
      if (d.telefon.replace(/\D/g, '').length < 9) zle('telefon', 'Skontrolujte telefónne číslo.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) zle('email', 'Skontrolujte e-mail.');
      if (!d.vek) zle('vek', 'Degustácia je len pre osoby staršie ako 18 rokov.');
      if (!d.suhlas) zle('suhlas', 'Potvrďte, prosím, informácie o spracovaní údajov.');
      if (!d.podmienky) zle('podmienky', 'Potvrďte, prosím, obchodné podmienky.');
      if (chyby.length) {
        msg.textContent = chyby[0];
        if (!d.datum) { const prvyVolny = $('.sk-day:not(:disabled):not(.prazdny)', cal); cal.scrollIntoView({ behavior: 'smooth', block: 'start' }); if (prvyVolny) prvyVolny.focus({ preventScroll: true }); }
        else $('.bad', f).focus();
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Pripravujem platbu…';
      msg.textContent = '';
      try {
        const res = await (await fetch(API, { method: 'POST', body: JSON.stringify({ a: 'sukromna', ...d }) })).json();
        if (!res || !res.ok) throw new Error((res && res.chyba) || 'Objednávku sa nepodarilo odoslať.');
        btn.textContent = 'Presmerúvam na platbu…';
        window.location.href = res.platba;
      } catch (err) {
        msg.textContent = /fetch|network/i.test(err.message)
          ? `Nepodarilo sa spojiť so serverom. Skúste to znova alebo zavolajte na ${TEL}.`
          : err.message;
        if (/obsadil/.test(err.message)) {
          obsadene.add(vybrany);
          sukromnaCache = null;
          vybrany = '';
          vybraneText.textContent = 'Kliknite na voľný deň v kalendári.';
          render();
        }
        btn.disabled = false;
        prepocitaj();
      }
    });
  }

  /* ---------- Degustácia u vás ---------- */
  const OS = Object.assign({
    CENA_VLASTNE_FLASE: 169, CENA_OSOBA: 29, VZORKY: 7, ML: 25, ZADARMO_KM: 30, CENA_KM: 0.4,
    LEN_NAD_LIMIT: false, TAM_A_SPAT: false, MIN_OSOB: 1, MAX_OSOB: 80, MIN_DNI_VOPRED: 2
  }, CFG.OSLAVA || {});

  // rovnaký výpočet ako cenaOslavy_ v Code.gs (záväzná je cena zo servera)
  function cenaOslavy(variant, pocet, km) {
    const zaklad = variant === 'vlastne' ? OS.CENA_VLASTNE_FLASE : OS.CENA_OSOBA * pocet;
    const kmPlatene = km == null || km <= OS.ZADARMO_KM ? 0 : (OS.LEN_NAD_LIMIT ? km - OS.ZADARMO_KM : km) * (OS.TAM_A_SPAT ? 2 : 1);
    const doprava = Math.round(kmPlatene * OS.CENA_KM * 100) / 100;
    return { zaklad, kmPlatene, doprava, spolu: zaklad + doprava };
  }

  const kmCache = {};
  async function zistiKm(adresa) {
    const k = adresa.toLowerCase();
    if (!kmCache[k]) {
      kmCache[k] = getJSON(API + '?a=vzdialenost&adresa=' + encodeURIComponent(adresa))
        .catch(err => { delete kmCache[k]; throw err; });
    }
    return kmCache[k];
  }

  async function initOslava() {
    const f = $('#oslava-form');
    if (!f) return;
    const sumar = $('#oslava-sumar');
    const msg = $('.form-msg', f);
    const btn = $('button[type=submit]', f);
    const platbaBox = $('.platba-volba', f);
    const najskor = new Date(Date.now() + OS.MIN_DNI_VOPRED * 864e5);
    f.elements.datum.min = `${najskor.getFullYear()}-${String(najskor.getMonth() + 1).padStart(2, '0')}-${String(najskor.getDate()).padStart(2, '0')}`;
    f.elements.pocet.min = OS.MIN_OSOB;
    f.elements.pocet.max = OS.MAX_OSOB;

    let km = null;
    let kmStav = 'prazdne'; // prazdne | pocitam | ok | chyba
    let kmPre = '';

    if (new URLSearchParams(location.search).get('platba') === 'zrusena') {
      msg.textContent = 'Platbu ste zrušili, nič sme nestrhli. Objednávku môžete odoslať znova.';
      history.replaceState(null, '', location.pathname + location.hash);
    }

    const prepocitaj = () => {
      const variant = f.elements.variant.value;
      const pocet = Math.max(0, parseInt(f.elements.pocet.value, 10) || 0);
      const kartou = !platbaBox.hidden && f.elements.platba.value === 'karta';
      $('.destilat', f).hidden = variant !== 'nase';
      $('.podm-chk', f).hidden = !kartou;
      const c = cenaOslavy(variant, pocet, km);
      const dopravaText = kmStav === 'pocitam' ? 'počítam…'
        : kmStav === 'ok' ? (c.doprava ? `${eur(c.doprava)} <small>${km} km</small>` : `zadarmo <small>${km} km</small>`)
        : kmStav === 'chyba' ? 'dopočítame' : 'podľa adresy';
      sumar.innerHTML = `
        <p class="eyebrow">Vaša degustácia</p>
        <dl class="sum-list">
          <div><dt>${variant === 'vlastne' ? 'Degustácia s vašimi fľašami' : `${pocet || '–'} × ${eur(OS.CENA_OSOBA)} <small>${OS.VZORKY} vzoriek po ${OS.ML} ml</small>`}</dt><dd>${eur(c.zaklad)}</dd></div>
          <div><dt>Doprava</dt><dd>${dopravaText}</dd></div>
        </dl>
        <p class="sum-total"><span>Spolu</span><strong>${eur(c.spolu)}</strong></p>
        <p class="fine">${kmStav === 'ok' ? '' : `Do ${OS.ZADARMO_KM} km od Trenčína je doprava zadarmo, ďalej ${eur(OS.CENA_KM)} za km. `}Trvanie 1,5 – 2 hodiny podľa dohody.</p>`;
      btn.textContent = kartou ? `Zaplatiť ${eur(c.spolu)}` : 'Odoslať objednávku';
    };

    const overAdresu = async () => {
      const adresa = f.elements.adresa.value.trim();
      if (adresa === kmPre) return;
      kmPre = adresa;
      if (adresa.length < 3 || DEMO) { km = null; kmStav = 'prazdne'; $('.km-msg', f).textContent = ''; prepocitaj(); return; }
      kmStav = 'pocitam';
      prepocitaj();
      try {
        const d = await zistiKm(adresa);
        if (kmPre !== adresa) return;
        if (typeof d.km !== 'number') throw new Error('');
        km = d.km;
        kmStav = 'ok';
      } catch (err) {
        if (kmPre !== adresa) return;
        km = null;
        kmStav = 'chyba';
        $('.km-msg', f).textContent = err.message && !/HTTP|fetch/i.test(err.message) ? err.message : 'Vzdialenosť sa nepodarilo vypočítať, dopočítame ju pri potvrdení.';
      }
      if (kmStav === 'ok') $('.km-msg', f).textContent = `Vzdialenosť z Trenčína autom: ${km} km.`;
      prepocitaj();
    };

    let casovac;
    f.addEventListener('input', e => {
      if (e.target.name === 'adresa') { clearTimeout(casovac); casovac = setTimeout(overAdresu, 900); }
      else prepocitaj();
    });
    f.addEventListener('change', e => { if (e.target.name === 'adresa') overAdresu(); else prepocitaj(); });

    // predvolba variantu z tlačidiel v cenníku
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-variant]');
      if (!t) return;
      const r = f.querySelector(`input[name=variant][value="${t.dataset.variant}"]`);
      if (r) { r.checked = true; prepocitaj(); }
    });

    // platba kartou len keď ju backend má zapnutú
    platbaBox.hidden = true;
    prepocitaj();
    if (!DEMO) {
      getJSON(API + '?a=info').then(d => { PLATBY = !!d.platby; platbaBox.hidden = !PLATBY; prepocitaj(); }).catch(() => {});
    }

    f.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(f);
      const txt = k => String(fd.get(k) || '').trim();
      const kartou = !platbaBox.hidden && fd.get('platba') === 'karta';
      const d = {
        variant: txt('variant') === 'vlastne' ? 'vlastne' : 'nase', pocet: parseInt(fd.get('pocet'), 10) || 0,
        destilat: txt('variant') === 'nase' ? txt('destilat') : '', datum: txt('datum'), cas: txt('cas'), adresa: txt('adresa'),
        meno: txt('meno'), email: txt('email'), telefon: txt('telefon'), poznamka: txt('poznamka'),
        vek: !!fd.get('vek'), suhlas: !!fd.get('suhlas'), podmienky: !!fd.get('podmienky'), platba: kartou ? 'karta' : 'neskor', web: txt('web')
      };
      $$('.bad', f).forEach(x => x.classList.remove('bad'));
      const chyby = [];
      const zle = (meno, text) => { f.elements[meno] && f.elements[meno].classList.add('bad'); chyby.push(text); };
      const den = new Date(d.datum + 'T12:00');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d.datum) || isNaN(den) || d.datum < f.elements.datum.min) zle('datum', `Vyberte termín najskôr o ${OS.MIN_DNI_VOPRED} dni.`);
      if (!/^\d{1,2}:\d{2}$/.test(d.cas)) zle('cas', 'Zadajte čas začiatku.');
      if (!(d.pocet >= OS.MIN_OSOB && d.pocet <= OS.MAX_OSOB)) zle('pocet', `Počet osôb môže byť ${OS.MIN_OSOB} až ${OS.MAX_OSOB}.`);
      if (d.adresa.length < 5) zle('adresa', 'Doplňte adresu, kde sa degustácia uskutoční.');
      if (d.meno.length < 2) zle('meno', 'Vyplňte meno.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) zle('email', 'Skontrolujte e-mail.');
      if (d.telefon.replace(/\D/g, '').length < 9) zle('telefon', 'Skontrolujte telefónne číslo.');
      if (!d.vek) zle('vek', 'Degustácia je len pre osoby staršie ako 18 rokov.');
      if (!d.suhlas) zle('suhlas', 'Potvrďte, prosím, informácie o spracovaní údajov.');
      if (kartou && !d.podmienky) zle('podmienky', 'Pri platbe kartou potvrďte obchodné podmienky.');
      if (chyby.length) {
        msg.textContent = chyby[0];
        $('.bad', f).focus();
        return;
      }
      btn.disabled = true;
      btn.textContent = kartou ? 'Pripravujem platbu…' : 'Odosielam…';
      msg.textContent = '';
      try {
        let res;
        if (DEMO) { await pauza(700); res = { ok: true }; }
        else res = await (await fetch(API, { method: 'POST', body: JSON.stringify({ a: 'oslava', ...d }) })).json();
        if (!res || !res.ok) throw new Error((res && res.chyba) || 'Objednávku sa nepodarilo odoslať.');
        if (res.platba) {
          btn.textContent = 'Presmerúvam na platbu…';
          window.location.href = res.platba;
          return;
        }
        const box = document.createElement('div');
        box.className = 'ok-box ok-page';
        box.tabIndex = -1;
        box.innerHTML = `<h3>Objednávka prijatá</h3>
          <p>Ďakujeme, ${esc(d.meno.split(/\s+/)[0])}! Máme vašu objednávku na ${esc(fDatum(d.datum + 'T12:00'))} o ${esc(d.cas)}${res.suma ? `, spolu <strong>${esc(eur(res.suma))}</strong>${res.km == null ? ' + doprava' : ''}` : ''}.</p>
          <p>${DEMO ? '<em>Ukážkový režim – nič sa neodoslalo.</em>' : `Rekapituláciu sme poslali na <strong>${esc(d.email)}</strong>.`} Termín vám čo najskôr potvrdíme a dohodneme podrobnosti aj platbu. Ak sa ponáhľate, zavolajte na <a href="${TEL_HREF}">${esc(TEL)}</a>.</p>`;
        f.replaceWith(box);
        box.focus();
      } catch (err) {
        msg.textContent = /fetch|network/i.test(err.message)
          ? `Nepodarilo sa spojiť so serverom. Skúste to znova alebo zavolajte na ${TEL}.`
          : err.message;
        btn.disabled = false;
        prepocitaj();
      }
    });
  }

  async function initPlatba() {
    const box = $('#platba-vysledok');
    const sid = new URLSearchParams(location.search).get('sid') || '';
    const kontakt = `zavolajte na <a href="${TEL_HREF}">${esc(TEL)}</a> alebo napíšte na <a href="mailto:${esc(CFG.EMAIL || '')}">${esc(CFG.EMAIL || '')}</a>`;
    if (!sid || DEMO) {
      box.innerHTML = `<h2>Platbu sme nenašli</h2><p>V odkaze chýba číslo platby. Ak ste platili, ${kontakt}.</p>`;
      return;
    }
    for (let pokus = 0; pokus < 6; pokus++) {
      try {
        const d = await getJSON(API + '?a=platba&sid=' + encodeURIComponent(sid));
        if (d.zaplatene) {
          const oslava = d.druh === 'oslava';
          const sukromna = d.druh === 'sukromna';
          let darcek = !oslava && !sukromna ? nacitajDarcek() : null;
          if (darcek && !darcek.obj && Date.now() - darcek.t < 1000 * 60 * 60 * 3) { darcek.obj = d.obj || ''; ulozDarcek(darcek); }
          if (darcek && darcek.obj !== (d.obj || '')) darcek = null;
          box.className = 'pay-box ok';
          box.innerHTML = `<p class="eyebrow">Zaplatené · ${esc(d.obj || '')}</p>
            <h2>Ďakujeme${d.meno ? ', ' + esc(d.meno) : ''}!</h2>
            <p class="pay-sum">${esc(eur(d.suma))}</p>
            <p>${esc(d.popis || '')}</p>
            <p>${oslava
              ? 'Termín vám čo najskôr potvrdíme telefonicky alebo e-mailom a dohodneme podrobnosti. Ak by sme v tomto termíne nemohli prísť, celú sumu vám vrátime.'
              : sukromna
                ? 'Súkromná degustácia je zarezervovaná, bar bude v tom čase len pre vás. Ak chcete upresniť výber fliaš, odpovedzte na potvrdzovací e-mail.'
                : darcek ? `Darček pre <strong>${esc(darcek.pre)}</strong> je zaplatený. Vytlačte si poukážku alebo ju uložte ako PDF a pošlite.` : 'Miesto je vaše, tešíme sa na vás.'}</p>
            <p>Potvrdenie sme poslali na <strong>${esc(d.email)}</strong>. Doklad o platbe vám pošle aj Stripe.</p>
            ${darcek ? '<a class="btn" href="darcek.html">🎁 Darčeková poukážka</a> ' : ''}<a class="btn${darcek ? ' btn-ghost' : ''}" href="${oslava ? 'index.html' : 'akcie.html'}">${oslava ? 'Späť na úvod' : 'Ďalšie akcie'}</a>`;
          return;
        }
        if (d.stav === 'expired') {
          box.innerHTML = `<h2>Platba vypršala</h2><p>Nič sme nestrhli. Objednávku môžete zopakovať, alebo ${kontakt}.</p>`;
          return;
        }
      } catch (err) {
        console.error(err);
        if (pokus === 5) {
          box.innerHTML = `<h2>Platbu overujeme</h2><p>Stav platby sa nepodarilo načítať. Ak platba prebehla, potvrdenie vám príde e-mailom do 15 minút. Inak ${kontakt}.</p>`;
          return;
        }
      }
      await pauza(2500);
    }
    box.innerHTML = `<h2>Platbu ešte spracúvame</h2><p>Potvrdenie vám príde e-mailom do 15 minút. Ak nepríde, ${kontakt}.</p>`;
  }

  function initDarcek() {
    const d = nacitajDarcek();
    const box = $('#darcek-poukazka');
    if (!d || !box) return;
    const [y, m, dd] = String(d.datum).split('-').map(Number);
    const den = new Date(y, m - 1, dd);
    const cas = d.cas ? (d.koniec ? `${d.cas} – ${d.koniec}` : `od ${d.cas}`) : '';
    box.innerHTML = `<article class="poukazka t-${esc(d.typ || 'ine')}">
      <div class="pk-ram">
        <img class="pk-logo" src="img/logo-zlate.png" alt="Spirit Family">
        <p class="pk-eyebrow">Darčeková poukážka</p>
        <p class="pk-pre">pre <strong>${esc(d.pre)}</strong></p>
        <h2 class="pk-akcia">${esc(d.akcia)}</h2>
        ${d.podnadpis ? `<p class="pk-sub">${esc(d.podnadpis)}</p>` : ''}
        <dl class="pk-fakty">
          <div><dt>Kedy</dt><dd>${DNI[den.getDay()]} ${den.getDate()}. ${den.getMonth() + 1}. ${y}</dd></div>
          ${cas ? `<div><dt>Čas</dt><dd>${esc(cas)}</dd></div>` : ''}
          <div><dt>${d.online ? 'Balíčky' : 'Vstup'}</dt><dd>${d.online ? `${d.pocet} ${sklon(d.pocet, 'balíček', 'balíčky', 'balíčkov')}` : osob(d.pocet)}</dd></div>
          <div><dt>Kde</dt><dd>${d.online ? 'online + vzorky domov' : 'Stromová 1, Trenčín'}</dd></div>
        </dl>
        ${d.venovanie ? `<p class="pk-venovanie">„${esc(d.venovanie)}“</p>` : ''}
        <p class="pk-od">${d.od ? `Daruje ${esc(d.od)}` : ''}</p>
        <p class="pk-fine">Vstupné je zaplatené${d.obj ? ` · číslo ${esc(d.obj)}` : ''} · rezervácia na meno ${esc(d.od || '')} · len pre 18+ · spiritfamily.sk · 0914 365 920</p>
      </div>
    </article>`;
    const akcie = $('.darcek-akcie');
    akcie.hidden = false;
    $('[data-tlac]', akcie).addEventListener('click', () => window.print());
  }

  /* ---------- Modálne okno ---------- */
  let poslednyFokus = null;
  function otvorModal(html, cls, label) {
    zatvorModal(true);
    poslednyFokus = document.activeElement;
    const m = document.createElement('div');
    m.className = 'modal ' + (cls || '');
    m.innerHTML = `<div class="modal-bg" data-close></div>
      <div class="modal-box" role="dialog" aria-modal="true" aria-label="${esc(label || 'Okno')}">
        <button class="modal-x" type="button" data-close aria-label="Zavrieť">&times;</button>${html}
      </div>`;
    document.body.appendChild(m);
    document.body.classList.add('modal-open');
    requestAnimationFrame(() => m.classList.add('in'));
    m.addEventListener('click', e => { if (e.target.closest('[data-close]')) { zatvorModal(); } });
    $('.modal-x', m).focus({ preventScroll: true });
    return m;
  }

  function zatvorModal(tiho) {
    const m = $('.modal');
    if (!m) return;
    m.remove();
    document.body.classList.remove('modal-open');
    if (tiho) return;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (poslednyFokus && poslednyFokus.focus) poslednyFokus.focus({ preventScroll: true });
  }

  function otvorVideo(id, titul) {
    otvorModal(`<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0" title="${esc(titul || 'Video')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`, 'm-video', titul);
  }

  /* ---------- Novinky ---------- */
  function kartaNovinky(n) {
    const img = n.obrazok || (n.video ? `https://i.ytimg.com/vi/${n.video}/hqdefault.jpg` : 'img/galeria/bar-pult-m.webp');
    const href = n.odkaz || (n.video ? 'https://www.youtube.com/watch?v=' + n.video : 'novinky.html');
    const ext = /^https?:/i.test(href);
    return `<article class="nw-card">
      <a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}${n.video ? ` data-video="${esc(n.video)}" data-title="${esc(n.titulok)}"` : ''}>
        <span class="nw-img"><img src="${esc(img)}" alt="" loading="lazy">${n.video ? '<span class="play" aria-hidden="true"></span>' : ''}</span>
        <span class="nw-meta">${n.video ? 'Video' : 'Oznam'}${n.datum ? ' · ' + fDatum(n.datum) : ''}</span>
        <h3>${esc(n.titulok)}</h3>
        ${!n.video && n.text ? `<p>${esc(n.text)}</p>` : ''}
      </a>
    </article>`;
  }

  const prazdne = html => `<p class="empty">${html}</p>`;
  const chybaHtml = t => prazdne(`${t} Aktuality nájdete na <a href="${esc(FB)}" target="_blank" rel="noopener">Facebooku</a> alebo zavolajte na <a href="${TEL_HREF}">${esc(TEL)}</a>.`);

  /* ---------- Stránky ---------- */
  async function initHomeAkcie() {
    const grid = $('#home-akcie');
    const bar = $('#nextbar');
    try {
      const buduce = (await nacitajAkcie()).filter(a => !a.minula);
      grid.innerHTML = buduce.length
        ? buduce.slice(0, 3).map(kartaAkcie).join('')
        : prazdne(`Program na ďalšie týždne práve pripravujeme. Sledujte nás na <a href="${esc(FB)}" target="_blank" rel="noopener">Facebooku</a>.`);
      const a = buduce[0];
      if (a && bar) {
        bar.innerHTML = `<div class="wrap"><span class="lbl">Najbližšie</span><strong>${fKratko(a.start)} ${esc(a.nazov)}</strong><span class="muted">${kedy(a)}</span><a class="btn btn-sm" href="akcie.html#${encodeURIComponent(a.id)}">${stav(a).moze ? 'Rezervovať miesto' : 'Detail akcie'}</a></div>`;
        bar.hidden = false;
      }
    } catch (err) {
      console.error(err);
      grid.innerHTML = chybaHtml('Program sa nepodarilo načítať.');
    }
  }

  async function initHomeNovinky() {
    const grid = $('#home-novinky');
    if (!grid) return;
    try {
      const n = await nacitajNovinky();
      grid.innerHTML = n.length ? n.slice(0, 3).map(kartaNovinky).join('') : prazdne('Zatiaľ tu nič nie je.');
    } catch (err) {
      console.error(err);
      grid.innerHTML = chybaHtml('Novinky sa nepodarilo načítať.');
    }
  }

  async function initAkcie() {
    const cal = $('#kalendar');
    const list = $('#zoznam');
    const listTitul = $('#zoznam-titul');
    let akcie;
    try {
      akcie = await nacitajAkcie();
    } catch (err) {
      console.error(err);
      cal.innerHTML = chybaHtml('Kalendár sa nepodarilo načítať.');
      list.innerHTML = '';
      return;
    }

    const dnes = new Date();
    const vMesiaci = (y, m) => akcie.filter(a => a.start.getFullYear() === y && a.start.getMonth() === m);
    let mes = new Date(dnes.getFullYear(), dnes.getMonth(), 1);
    if (!vMesiaci(mes.getFullYear(), mes.getMonth()).some(a => !a.minula)) {
      const dalsia = akcie.find(a => !a.minula);
      if (dalsia) mes = new Date(dalsia.start.getFullYear(), dalsia.start.getMonth(), 1);
    }

    const render = () => {
      const y = mes.getFullYear();
      const m = mes.getMonth();
      const posun = (new Date(y, m, 1).getDay() + 6) % 7;
      const bunky = Math.ceil((posun + new Date(y, m + 1, 0).getDate()) / 7) * 7;
      let h = `<div class="cal-head">
          <button class="cal-nav" type="button" data-m="-1" aria-label="Predchádzajúci mesiac">&lsaquo;</button>
          <h2 aria-live="polite">${MES[m]} ${y}</h2>
          <button class="cal-nav" type="button" data-m="1" aria-label="Nasledujúci mesiac">&rsaquo;</button>
        </div><div class="cal-grid">${DNI_KR.map(d => `<div class="cal-dow">${d}</div>`).join('')}`;
      for (let k = 0; k < bunky; k++) {
        const d = new Date(y, m, 1 - posun + k);
        const ev = akcie.filter(a => a.start.toDateString() === d.toDateString());
        const cls = ['cal-cell', d.getMonth() !== m && 'other', d.toDateString() === dnes.toDateString() && 'today'].filter(Boolean).join(' ');
        h += `<div class="${cls}"><span class="cal-num">${d.getDate()}</span>${ev
          .map(a => `<button type="button" class="cal-ev t-${esc(a.typ)}${a.minula ? ' past' : ''}" data-akcia="${esc(a.id)}">${esc(a.nazov)}</button>`)
          .join('')}</div>`;
      }
      cal.innerHTML = h + '</div>';

      const tieto = vMesiaci(y, m);
      listTitul.textContent = `Akcie v ${MES_LOK[m]}`;
      const neskor = akcie.some(a => !a.minula && a.start > new Date(y, m + 1, 0, 23, 59));
      list.innerHTML = tieto.length
        ? tieto.map(kartaAkcie).join('')
        : prazdne(`V ${MES_LOK[m]} zatiaľ nič naplánované nemáme.` + (neskor ? ' Pozrite sa na ďalší mesiac.' : ` Novinky dávame aj na <a href="${esc(FB)}" target="_blank" rel="noopener">Facebook</a>.`));
    };

    cal.addEventListener('click', e => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      mes = new Date(mes.getFullYear(), mes.getMonth() + Number(b.dataset.m), 1);
      render();
    });
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-akcia]');
      if (!t || t.closest('.modal')) return;
      const a = akcie.find(x => x.id === t.dataset.akcia);
      if (!a) return;
      e.preventDefault();
      otvorAkciu(a);
    });
    document.addEventListener('sf:zmena', render);
    render();

    const otvorZHashu = () => {
      let hash = decodeURIComponent(location.hash.slice(1));
      darcekZHashu = /-darcek$/.test(hash);
      if (darcekZHashu) hash = hash.replace(/-darcek$/, '');
      const a = hash && akcie.find(x => x.id === hash);
      if (!a) { darcekZHashu = false; return; }
      mes = new Date(a.start.getFullYear(), a.start.getMonth(), 1);
      render();
      otvorAkciu(a);
      darcekZHashu = false;
    };
    window.addEventListener('hashchange', otvorZHashu);
    otvorZHashu();
  }

  async function initNovinky() {
    const grid = $('#novinky-grid');
    const filter = $('#novinky-filter');
    let vsetky;
    try {
      vsetky = await nacitajNovinky();
    } catch (err) {
      console.error(err);
      grid.innerHTML = chybaHtml('Novinky sa nepodarilo načítať.');
      return;
    }
    const render = typ => {
      const z = vsetky.filter(n => typ === 'vsetko' || (typ === 'video' ? n.video : !n.video));
      grid.innerHTML = z.length ? z.map(kartaNovinky).join('') : prazdne('V tejto kategórii zatiaľ nič nie je.');
    };
    if (filter) {
      filter.addEventListener('click', e => {
        const b = e.target.closest('button[data-f]');
        if (!b) return;
        $$('button', filter).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        render(b.dataset.f);
      });
    }
    render('vsetko');
  }

  function initGaleria() {
    const polozky = $$('.gal a');
    if (!polozky.length) return;
    let i = 0;
    let m = null;
    const ukaz = () => {
      const a = polozky[i];
      const alt = $('img', a).alt;
      const img = $('.lb img', m);
      img.src = a.getAttribute('href');
      img.alt = alt;
      $('.lb figcaption', m).textContent = `${alt} · ${i + 1} / ${polozky.length}`;
    };
    const krok = d => { i = (i + d + polozky.length) % polozky.length; ukaz(); };
    polozky.forEach((a, k) =>
      a.addEventListener('click', e => {
        e.preventDefault();
        i = k;
        m = otvorModal('<figure class="lb"><img src="" alt=""><figcaption></figcaption></figure><button class="lb-nav lb-prev" type="button" aria-label="Predchádzajúca fotka">&lsaquo;</button><button class="lb-nav lb-next" type="button" aria-label="Ďalšia fotka">&rsaquo;</button>', 'm-lb', 'Galéria');
        $('.lb-prev', m).addEventListener('click', () => krok(-1));
        $('.lb-next', m).addEventListener('click', () => krok(1));
        let x0 = null;
        m.addEventListener('touchstart', ev => { x0 = ev.touches[0].clientX; }, { passive: true });
        m.addEventListener('touchend', ev => {
          if (x0 === null) return;
          const dx = ev.changedTouches[0].clientX - x0;
          if (Math.abs(dx) > 50) krok(dx < 0 ? 1 : -1);
          x0 = null;
        });
        ukaz();
      })
    );
    document.addEventListener('keydown', e => {
      if (!m || !m.isConnected) return;
      if (e.key === 'ArrowRight') krok(1);
      if (e.key === 'ArrowLeft') krok(-1);
    });
  }

  function initHlavicka() {
    const hdr = $('#hdr');
    const burger = $('.burger');
    const zmenaScrollu = () => hdr && hdr.classList.toggle('solid', window.scrollY > 30);
    zmenaScrollu();
    window.addEventListener('scroll', zmenaScrollu, { passive: true });
    const nastav = otvor => {
      document.body.classList.toggle('nav-open', otvor);
      if (burger) burger.setAttribute('aria-expanded', String(otvor));
    };
    if (burger) burger.addEventListener('click', () => nastav(!document.body.classList.contains('nav-open')));
    $$('#nav a').forEach(a => a.addEventListener('click', () => nastav(false)));
  }

  function initReveal() {
    const el = $$('.rv');
    if (!('IntersectionObserver' in window)) { el.forEach(x => x.classList.add('in')); return; }
    const io = new IntersectionObserver(zaznamy => zaznamy.forEach(z => {
      if (z.isIntersecting) { z.target.classList.add('in'); io.unobserve(z.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    el.forEach(x => io.observe(x));
  }

  function initMapa() {
    const btn = $('#mapa-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const w = $('#mapa');
      w.innerHTML = `<iframe src="${esc(w.dataset.src)}" title="Mapa – Spirit Family, Stromová 1, Trenčín" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`;
    });
  }

  /* ---------- Štart ---------- */
  document.addEventListener('keydown', e => { if (e.key === 'Escape') zatvorModal(); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-dopyt]');
    if (!t || t.closest('.modal') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    otvorDopyt(t.dataset.dopyt, t.dataset.styl);
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-sukromna]');
    if (!t || t.closest('.modal') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    otvorSukromnu();
  });
  // návrat zo Stripe cez „Späť“: platbu zrušíme, deň uvoľníme a okno s výberom termínu otvoríme znova
  (async () => {
    const q = new URLSearchParams(location.search);
    if (q.get('platba') !== 'zrusena' || location.hash !== '#sukromne' || DEMO) return;
    const obj = q.get('obj') || '';
    history.replaceState(null, '', location.pathname + location.hash);
    if (/^SF\d{6}-[A-Z0-9]{4}$/.test(obj)) await getJSON(API + '?a=zrusplatbu&obj=' + encodeURIComponent(obj)).catch(err => console.error(err));
    otvorSukromnu('Platbu ste zrušili, nič sme nestrhli. Termín si môžete vybrať znova.');
  })();
  // odkaz akcie.html#vybrat-termin (napr. v e-maile) rovno otvorí kalendár súkromnej degustácie
  if (location.hash === '#vybrat-termin' && $('[data-sukromna]')) {
    const sek = $('#sukromne');
    if (sek) sek.scrollIntoView();
    otvorSukromnu();
  }
  // termíny načítame vopred, aby sa okno otvorilo hneď
  if ($('[data-sukromna]') && !DEMO && !/platba=zrusena/.test(location.search)) {
    setTimeout(() => nacitajSukromnu().catch(() => {}), 1500);
  }
  document.addEventListener('click', e => {
    const v = e.target.closest('[data-video]');
    if (!v || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    otvorVideo(v.dataset.video, v.dataset.title);
  });
  $$('[data-rok]').forEach(x => { x.textContent = new Date().getFullYear(); });

  initHlavicka();
  initReveal();
  initGaleria();
  initMapa();

  // Podstránka jednej akcie (napr. all-you-can-drink.html): živý počet voľných miest
  async function initStrankaAkcie() {
    const id = $('[data-akcia-id]').dataset.akciaId;
    const cislo = $('[data-volne]');
    const text = $('[data-volne-text]');
    try {
      const a = (await nacitajAkcie()).find(x => x.id === id);
      if (!a || !a.kapacita || MAILOM || !cislo) return;
      if (a.minula) { cislo.textContent = 'už'; text.textContent = 'prebehlo'; return; }
      cislo.textContent = a.volne > 0 ? `${a.volne} / ${a.kapacita}` : 'plno';
      text.textContent = a.volne > 0 ? 'voľných miest' : 'miesta sú obsadené';
    } catch (err) {
      console.error(err);
    }
  }

  const stranka = document.body.dataset.page;
  if ($('[data-akcia-id]')) initStrankaAkcie();
  if (stranka === 'index') { initHomeAkcie(); initHomeNovinky(); }
  if (stranka === 'akcie') initAkcie();
  if (stranka === 'novinky') initNovinky();
  if (stranka === 'degustacia-u-vas') initOslava();
  if (stranka === 'platba') initPlatba();
  if (stranka === 'darcek') initDarcek();

  if (DEMO && !MAILOM) {
    const b = document.createElement('div');
    b.className = 'demo-badge';
    b.textContent = 'Ukážkový režim';
    b.title = 'Web ešte nie je napojený na Google tabuľku. Akcie sú z data/akcie.json a rezervácie sa neukladajú.';
    document.body.appendChild(b);
  }
})();
