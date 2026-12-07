(() => {
  const CONDITIES = [
    { id: 'kleur', emoji: '🔴', naam: 'Kleur', uitleg: 'De T is rood. De L-en zijn zwart. Alles staat gedraaid.' },
    { id: 'stand', emoji: '↗️', naam: 'Scheef', uitleg: 'Alles is zwart. De T staat een beetje scheef. De L-en staan rechtop.' },
    { id: 'zoeken', emoji: '🔍', naam: 'Zoeken', uitleg: 'Alles is zwart en alles staat gedraaid.' }
  ];
  const GROEPEN = {
    m: { aantallen: [6, 16], per: 5, maat: 54 },
    b: { aantallen: [8, 24], per: 6, maat: 44 }
  };
  const OEFEN = 2;
  const MAX_TIJD = 10000;
  const MIN_RT = 200;
  const MIN_GOED = 3;

  const demo = new URLSearchParams(location.search).has('demo');
  const $ = (id) => document.getElementById(id);
  const seconden = (ms) => (ms / 1000).toFixed(2).replace('.', ',');
  const staat = { blok: 0, trials: [], index: 0, huidige: null, resultaten: [] };

  function toon(id) {
    document.querySelectorAll('.scherm').forEach((s) => s.classList.toggle('actief', s.id === id));
  }

  function groep() {
    return GROEPEN[document.body.dataset.groep] || GROEPEN.b;
  }

  function schud(lijst) {
    const a = lijst.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function mediaan(lijst) {
    const s = lijst.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function toonUitleg() {
    $('t-voorbeeld').innerHTML = `<div>${TL.letter('T', '#111', 0, 90)}<b>de T</b></div><div>${TL.letter('L', '#111', 0, 90)}<b>een L</b></div>`;
    toon('t-uitleg');
  }

  function begin() {
    staat.blok = 0;
    staat.resultaten = [];
    toonBlok();
  }

  function toonBlok() {
    const c = CONDITIES[staat.blok];
    $('t-blok-titel').textContent = `Ronde ${staat.blok + 1} van ${CONDITIES.length}: ${c.emoji} ${c.naam}`;
    $('t-blok-tekst').textContent = c.uitleg;
    toon('t-blok');
    TL.vul($('t-blok-plaatje'), { conditie: c.id, aantal: 8, maat: 40 });
  }

  function startBlok() {
    const g = groep();
    const c = CONDITIES[staat.blok];
    const per = demo ? MIN_GOED : g.per;
    const kant = (i) => (i % 2 ? 'rechts' : 'links');
    const echte = [];
    g.aantallen.forEach((aantal, n) => {
      for (let i = 0; i < per; i++) echte.push({ conditie: c.id, aantal, kant: kant(i + n), telt: true });
    });
    const oefen = g.aantallen.slice(0, demo ? 1 : OEFEN).map((aantal, i) => ({ conditie: c.id, aantal, kant: kant(i), telt: false }));
    staat.trials = [...oefen, ...schud(echte)];
    staat.index = 0;
    toon('t-taak');
    volgende();
  }

  function volgende() {
    $('t-letters').innerHTML = '';
    staat.huidige = null;
    $('t-voortgang-vulling').style.width = `${((staat.blok + staat.index / staat.trials.length) / CONDITIES.length) * 100}%`;
    if (staat.index >= staat.trials.length) {
      staat.blok++;
      if (staat.blok < CONDITIES.length) toonBlok(); else toonUitslag();
      return;
    }
    $('t-wacht').style.display = 'block';
    setTimeout(toonTrial, 500 + Math.random() * 400);
  }

  function toonTrial() {
    const trial = staat.trials[staat.index];
    TL.vul($('t-letters'), { conditie: trial.conditie, aantal: trial.aantal, maat: groep().maat, kant: trial.kant });
    $('t-wacht').style.display = 'none';
    const timer = setTimeout(() => antwoord(null), MAX_TIJD);
    staat.huidige = { trial, start: performance.now(), timer };
  }

  function antwoord(kant) {
    const h = staat.huidige;
    if (!h) return;
    const rt = performance.now() - h.start;
    if (kant && rt < MIN_RT) return;
    staat.huidige = null;
    clearTimeout(h.timer);
    const goed = kant === h.trial.kant;
    if (h.trial.telt) staat.resultaten.push({ conditie: h.trial.conditie, aantal: h.trial.aantal, goed, rt: Math.round(rt) });
    staat.index++;
    if (goed) {
      volgende();
    } else {
      $('t-veld').classList.add('fout');
      setTimeout(() => { $('t-veld').classList.remove('fout'); volgende(); }, 450);
    }
  }

  function toonUitslag() {
    const g = groep();
    const regels = CONDITIES.map((c) => {
      const alle = staat.resultaten.filter((r) => r.conditie === c.id);
      const tijden = g.aantallen.map((aantal) => {
        const goede = alle.filter((r) => r.aantal === aantal && r.goed).map((r) => r.rt);
        return goede.length >= MIN_GOED ? mediaan(goede) : null;
      });
      return { ...c, tijden, fouten: alle.filter((r) => !r.goed).length };
    });
    const max = Math.max(...regels.flatMap((r) => r.tijden.map((t) => t || 0)), 1);
    $('t-uitslag-regels').innerHTML = regels.map((r) => `
      <div class="regel dubbel">
        <div class="naam"><span class="emoji">${r.emoji}</span>${r.naam}</div>
        <div class="paren">${r.tijden.map((t, i) => `
          <div class="paar ${i ? 'veel' : ''}"><span>${g.aantallen[i]} letters</span><div class="staaf"><div style="width:${t ? (t / max) * 100 : 0}%"></div></div><b>${t ? seconden(t) : '–'}</b></div>`).join('')}
        </div>
        <div class="tijd"><small>${r.fouten} fout</small></div>
      </div>`).join('');
    const extra = regels.filter((r) => r.tijden[0] && r.tijden[1]).map((r) => {
      const verschil = r.tijden[1] - r.tijden[0];
      return `${r.emoji} ${verschil >= 0 ? '+' : '−'}${seconden(Math.abs(verschil))}`;
    });
    $('t-conclusie').textContent = extra.length ? `Zoveel seconden kostten de extra letters jou: ${extra.join('   ')}` : '';
    toon('t-uitslag');
  }

  $('naar-letters').addEventListener('click', toonUitleg);
  $('t-start').addEventListener('click', begin);
  $('t-blok-start').addEventListener('click', startBlok);
  $('t-opnieuw').addEventListener('click', begin);
  $('t-knop-links').addEventListener('pointerdown', (e) => { e.preventDefault(); antwoord('links'); });
  $('t-knop-rechts').addEventListener('pointerdown', (e) => { e.preventDefault(); antwoord('rechts'); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (!staat.huidige) return;
    e.preventDefault();
    if (e.repeat) return;
    antwoord(e.key === 'ArrowLeft' ? 'links' : 'rechts');
  });
})();
