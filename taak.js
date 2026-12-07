(() => {
  const AFLEIDERS = {
    dier: { emoji: '🐶', naam: 'Schattig dier' },
    raket: { emoji: '🚀', naam: 'Vliegende raket' },
    melding: { emoji: '💬', naam: 'Berichtje' },
    flits: { emoji: '🌈', naam: 'Flitsende kleuren' },
    regen: { emoji: '🎉', naam: 'Feestregen' },
    eigen: { emoji: '💡', naam: 'Eigen idee' }
  };
  const EIGEN_EMOJI = ['👻', '🦄', '🍕', '⚽', '🦖', '🤖', '🐱', '🍭', '👽', '🐸', '🚓', '💩', '🎮', '🕷️', '🦸', '🌟'];
  const EIGEN_BEWEGING = { pop: 'staat stil', wiebel: 'wiebelt', vlieg: 'vliegt voorbij', knipper: 'knippert' };
  const VULLERS = ['🐚', '🦀', '🐙', '⭐', '🌿', '🐌', '⚓', '🦑'];
  const GROEPEN = {
    m: { kolommen: 4, rijen: 3, vullers: 6, lokvissen: 0, visBreedte: 96, vullerGrootte: 62, perConditie: 12, oefen: 5 },
    b: { kolommen: 6, rijen: 4, vullers: 8, lokvissen: 6, visBreedte: 68, vullerGrootte: 46, perConditie: 16, oefen: 5 }
  };
  const LOKKLEUREN = ['#7048e8', '#2f9e44', '#1971c2'];
  const MAX_TIJD = 8000;
  const MIN_RT = 200;
  const OPSLAG = 'visje-uitslag';

  const params = new URLSearchParams(location.search);
  const demo = params.has('demo');
  const $ = (id) => document.getElementById(id);
  const kies = (lijst) => lijst[Math.floor(Math.random() * lijst.length)];
  const schud = (lijst) => {
    const a = lijst.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const staat = { groep: null, gekozen: [], eigen: { emoji: null, beweging: null }, trials: [], index: 0, oefenen: false, huidige: null, resultaten: [], rondes: [] };

  function toon(id) {
    document.querySelectorAll('.scherm').forEach((s) => s.classList.toggle('actief', s.id === id));
  }

  function visSvg(breedte, kleur) {
    const h = Math.round(breedte * 0.6);
    return `<svg width="${breedte}" height="${h}" viewBox="0 0 100 60"><polygon points="2,8 30,30 2,52" fill="${kleur}"/><ellipse cx="58" cy="30" rx="38" ry="22" fill="${kleur}"/><circle cx="80" cy="23" r="6" fill="#fff"/><circle cx="82" cy="23" r="3" fill="#111"/></svg>`;
  }

  function bouwTegels() {
    const tegels = $('tegels');
    Object.entries(AFLEIDERS).forEach(([id, a]) => {
      const knop = document.createElement('button');
      knop.className = 'tegel';
      knop.dataset.id = id;
      knop.innerHTML = `<span class="emoji">${a.emoji}</span>${a.naam}`;
      knop.addEventListener('click', () => wisselTegel(id));
      tegels.appendChild(knop);
    });
    EIGEN_EMOJI.forEach((e) => {
      const knop = document.createElement('button');
      knop.textContent = e;
      knop.addEventListener('click', () => { staat.eigen.emoji = e; werkTegelsBij(); });
      $('eigen-emoji').appendChild(knop);
    });
    Object.entries(EIGEN_BEWEGING).forEach(([id, naam]) => {
      const knop = document.createElement('button');
      knop.textContent = naam;
      knop.dataset.id = id;
      knop.addEventListener('click', () => { staat.eigen.beweging = id; werkTegelsBij(); });
      $('eigen-beweging').appendChild(knop);
    });
  }

  function wisselTegel(id) {
    const i = staat.gekozen.indexOf(id);
    if (i >= 0) staat.gekozen.splice(i, 1);
    else if (staat.gekozen.length < 3) staat.gekozen.push(id);
    werkTegelsBij();
  }

  function werkTegelsBij() {
    document.querySelectorAll('.tegel').forEach((t) => t.classList.toggle('aan', staat.gekozen.includes(t.dataset.id)));
    const eigenAan = staat.gekozen.includes('eigen');
    $('eigen-paneel').classList.toggle('verborgen', !eigenAan);
    document.querySelectorAll('#eigen-emoji button').forEach((b) => b.classList.toggle('aan', b.textContent === staat.eigen.emoji));
    document.querySelectorAll('#eigen-beweging button').forEach((b) => b.classList.toggle('aan', b.dataset.id === staat.eigen.beweging));
    const eigenKlaar = !eigenAan || (staat.eigen.emoji && staat.eigen.beweging);
    $('naar-uitleg').disabled = staat.gekozen.length === 0 || !eigenKlaar;
  }

  function conditieInfo(id) {
    if (id === 'geen') return { emoji: '🌊', naam: 'Zonder afleider' };
    if (id === 'eigen') return { emoji: staat.eigen.emoji, naam: 'Eigen idee' };
    return AFLEIDERS[id];
  }

  function maakTrials(condities, aantal) {
    const lijst = [];
    condities.forEach((c) => {
      for (let i = 0; i < aantal; i++) lijst.push({ conditie: c, richting: i % 2 === 0 ? 'links' : 'rechts' });
    });
    return schud(lijst);
  }

  function startBlok(oefenen) {
    const g = GROEPEN[staat.groep];
    staat.oefenen = oefenen;
    staat.index = 0;
    if (oefenen) {
      staat.trials = maakTrials(['geen'], demo ? 2 : g.oefen);
    } else {
      staat.resultaten = [];
      staat.trials = maakTrials(['geen', ...staat.gekozen], demo ? 4 : g.perConditie);
    }
    toon('s-taak');
    volgende();
  }

  function leegZee() {
    $('laag-achter').innerHTML = '';
    $('laag-items').innerHTML = '';
    $('laag-voor').innerHTML = '';
  }

  function volgende() {
    leegZee();
    staat.huidige = null;
    $('voortgang-vulling').style.width = `${(staat.index / staat.trials.length) * 100}%`;
    if (staat.index >= staat.trials.length) {
      if (staat.oefenen) toon('s-klaar-oefenen');
      else toonUitslag(berekenUitslag());
      return;
    }
    $('wacht').style.display = 'block';
    setTimeout(toonTrial, 600 + Math.random() * 500);
  }

  function toonTrial() {
    const g = GROEPEN[staat.groep];
    const trial = staat.trials[staat.index];
    const zee = $('zee').getBoundingClientRect();
    const cb = zee.width / g.kolommen;
    const ch = zee.height / g.rijen;
    const cellen = [];
    for (let r = 0; r < g.rijen; r++) {
      for (let k = 0; k < g.kolommen; k++) {
        const gereserveerd = r === 0 && k >= g.kolommen - (g.kolommen > 4 ? 2 : 1);
        if (!gereserveerd) cellen.push({ r, k });
      }
    }
    const volgorde = schud(cellen);
    const plek = (cel) => ({
      x: (cel.k + 0.5 + (Math.random() - 0.5) * 0.3) * cb,
      y: (cel.r + 0.5 + (Math.random() - 0.5) * 0.3) * ch
    });
    const items = $('laag-items');
    const zet = (cel, html, klasse) => {
      const p = plek(cel);
      const el = document.createElement('div');
      el.className = `item ${klasse || ''}`;
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y}px`;
      el.innerHTML = html;
      items.appendChild(el);
    };
    let n = 0;
    zet(volgorde[n++], visSvg(g.visBreedte, '#f76707'), trial.richting === 'links' ? 'links' : '');
    for (let i = 0; i < g.lokvissen; i++) zet(volgorde[n++], visSvg(g.visBreedte, LOKKLEUREN[i % LOKKLEUREN.length]), Math.random() < 0.5 ? 'links' : '');
    for (let i = 0; i < g.vullers; i++) zet(volgorde[n++], `<span style="font-size:${g.vullerGrootte}px">${kies(VULLERS)}</span>`);
    const vrij = volgorde[n];
    toonAfleider(trial.conditie, { x: (vrij.k + 0.5) * cb, y: (vrij.r + 0.5) * ch });
    $('wacht').style.display = 'none';
    const timer = setTimeout(() => antwoord(null), MAX_TIJD);
    staat.huidige = { trial, start: performance.now(), timer };
  }

  function toonAfleider(conditie, vrijePlek) {
    const achter = $('laag-achter');
    const voor = $('laag-voor');
    const opPlek = (emoji, animatie) => {
      const el = document.createElement('div');
      el.className = `afl plek ${animatie}`;
      el.style.left = `${vrijePlek.x}px`;
      el.style.top = `${vrijePlek.y}px`;
      el.textContent = emoji;
      voor.appendChild(el);
    };
    const vliegend = (emoji) => {
      const el = document.createElement('div');
      el.className = 'afl vlieg';
      el.style.top = `${15 + Math.random() * 55}%`;
      el.textContent = emoji;
      achter.appendChild(el);
    };
    if (conditie === 'dier') opPlek('🐶', 'wiebel');
    else if (conditie === 'raket') vliegend('🚀');
    else if (conditie === 'melding') {
      const el = document.createElement('div');
      el.className = 'melding';
      el.innerHTML = '<b>💬 Nieuw bericht!</b>Kijk snel wat er staat…';
      voor.appendChild(el);
    } else if (conditie === 'flits') {
      const el = document.createElement('div');
      el.className = 'flits';
      achter.appendChild(el);
    } else if (conditie === 'regen') {
      for (let i = 0; i < 9; i++) {
        const el = document.createElement('div');
        el.className = 'regen';
        el.style.left = `${4 + i * 11}%`;
        el.style.animationDelay = `${-Math.random() * 1.6}s`;
        el.textContent = kies(['🎉', '🎈', '🎊', '✨']);
        achter.appendChild(el);
      }
    } else if (conditie === 'eigen') {
      if (staat.eigen.beweging === 'vlieg') vliegend(staat.eigen.emoji);
      else opPlek(staat.eigen.emoji, staat.eigen.beweging);
    }
  }

  function antwoord(richting) {
    const h = staat.huidige;
    if (!h) return;
    const rt = performance.now() - h.start;
    if (richting && rt < MIN_RT) return;
    staat.huidige = null;
    clearTimeout(h.timer);
    const goed = richting === h.trial.richting;
    if (!staat.oefenen) staat.resultaten.push({ conditie: h.trial.conditie, goed, rt: richting ? Math.round(rt) : null });
    staat.index++;
    if (goed) {
      volgende();
    } else {
      $('zee').classList.add('fout');
      setTimeout(() => { $('zee').classList.remove('fout'); volgende(); }, 450);
    }
  }

  function mediaan(lijst) {
    const s = lijst.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function berekenUitslag() {
    const regels = ['geen', ...staat.gekozen].map((c) => {
      const alle = staat.resultaten.filter((r) => r.conditie === c);
      const goede = alle.filter((r) => r.goed).map((r) => r.rt);
      const info = conditieInfo(c);
      return { conditie: c, emoji: info.emoji, naam: info.naam, tijd: goede.length >= 3 ? mediaan(goede) : null, fouten: alle.length - goede.length, aantal: alle.length };
    });
    const uitslag = { groep: staat.groep, regels };
    staat.rondes.push(uitslag);
    try { localStorage.setItem(OPSLAG, JSON.stringify(uitslag)); } catch (e) { void e; }
    return uitslag;
  }

  const seconden = (ms) => (ms / 1000).toFixed(2).replace('.', ',');

  function toonUitslag(uitslag) {
    const max = Math.max(...uitslag.regels.map((r) => r.tijd || 0), 1);
    $('uitslag').innerHTML = uitslag.regels.map((r) => `
      <div class="regel ${r.conditie === 'geen' ? 'basis' : ''}">
        <div class="naam"><span class="emoji">${r.emoji}</span>${r.naam}</div>
        <div class="staaf"><div style="width:${r.tijd ? (r.tijd / max) * 100 : 0}%"></div></div>
        <div class="tijd">${r.tijd ? seconden(r.tijd) : '–'}<small>seconden · ${r.fouten} fout</small></div>
      </div>`).join('');
    const basis = uitslag.regels[0];
    const rest = uitslag.regels.slice(1).filter((r) => r.tijd);
    let tekst = '';
    if (basis.tijd && rest.length) {
      const ergste = rest.reduce((a, b) => (b.tijd > a.tijd ? b : a));
      const verschil = ergste.tijd - basis.tijd;
      tekst = verschil > 0
        ? `${ergste.emoji} maakte jou het langzaamst: ${seconden(verschil)} seconde erbij.`
        : 'Jij liet je niet afleiden! 💪';
    }
    $('conclusie').textContent = tekst;
    const nr = staat.rondes.indexOf(uitslag);
    $('uitslag-titel').textContent = nr >= 0 ? `Jouw uitslag: ronde ${nr + 1}` : 'Jouw uitslag';
    const eerder = nr > 0 ? staat.rondes[nr - 1] : null;
    $('eerder').textContent = eerder
      ? `Ronde ${nr}: ${eerder.regels.map((r) => `${r.emoji} ${r.tijd ? seconden(r.tijd) : '–'}`).join('   ')}`
      : '';
    toon('s-uitslag');
  }

  function kiesGroep(g) {
    staat.groep = g;
    document.body.dataset.groep = g;
    $('uitleg-vis').innerHTML = `
      <div class="kant"><div class="item links" style="position:static;transform:none">${visSvg(120, '#f76707')}</div><kbd>←</kbd></div>
      <div class="kant"><div class="item" style="position:static;transform:none">${visSvg(120, '#f76707')}</div><kbd>→</kbd></div>`;
  }

  bouwTegels();

  document.querySelectorAll('.keuze[data-groep]').forEach((k) => k.addEventListener('click', () => { kiesGroep(k.dataset.groep); toon('s-menu'); }));
  $('naar-visje').addEventListener('click', () => toon('s-afleiders'));
  document.querySelectorAll('.naar-menu').forEach((k) => k.addEventListener('click', () => toon(staat.groep ? 's-menu' : 's-groep')));
  $('naar-uitleg').addEventListener('click', () => (staat.rondes.length ? startBlok(false) : toon('s-uitleg')));
  $('naar-oefenen').addEventListener('click', () => startBlok(true));
  $('naar-taak').addEventListener('click', () => startBlok(false));
  $('opnieuw').addEventListener('click', () => toon(staat.groep ? 's-afleiders' : 's-groep'));
  $('knop-links').addEventListener('pointerdown', (e) => { e.preventDefault(); antwoord('links'); });
  $('knop-rechts').addEventListener('pointerdown', (e) => { e.preventDefault(); antwoord('rechts'); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (!staat.huidige) return;
    e.preventDefault();
    if (e.repeat) return;
    antwoord(e.key === 'ArrowLeft' ? 'links' : 'rechts');
  });

  try {
    const vorige = JSON.parse(localStorage.getItem(OPSLAG));
    if (vorige && vorige.regels) {
      $('vorige').classList.remove('verborgen');
      $('vorige').addEventListener('click', () => toonUitslag(vorige));
    }
  } catch (e) { void e; }

  const g = params.get('g');
  if (g === 'm' || g === 'b') {
    kiesGroep(g);
    const a = (params.get('a') || '').split(',').filter((id) => AFLEIDERS[id] && id !== 'eigen').slice(0, 3);
    if (a.length) {
      staat.gekozen = a;
      werkTegelsBij();
      toon('s-uitleg');
    } else {
      toon('s-menu');
    }
  }
})();
