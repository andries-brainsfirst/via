(() => {
  const PLAATJES = {
    steen: { bestand: 'plaatjes/01.jpg', emoji: '🪨', naam: 'steen' },
    puppy: { bestand: 'plaatjes/02.jpg', emoji: '🐶', naam: 'puppy' },
    kom: { bestand: 'plaatjes/03.jpg', emoji: '🥣', naam: 'lege kom' },
    ijsje: { bestand: 'plaatjes/04.jpg', emoji: '🍦', naam: 'ijsje' },
    muur: { bestand: 'plaatjes/05.jpg', emoji: '🧱', naam: 'muur' },
    vuurwerk: { bestand: 'plaatjes/06.jpg', emoji: '🎆', naam: 'vuurwerk' },
    stoel: { bestand: 'plaatjes/07.jpg', emoji: '🪑', naam: 'stoel' },
    robot: { bestand: 'plaatjes/08.jpg', emoji: '🤖', naam: 'robotgezicht' },
    sok: { bestand: 'plaatjes/09.jpg', emoji: '🧦', naam: 'sok' },
    controller: { bestand: 'plaatjes/10.jpg', emoji: '🎮', naam: 'spelcontroller' },
    potlood: { bestand: 'plaatjes/11.jpg', emoji: '✏️', naam: 'potlood' },
    telefoon: { bestand: 'plaatjes/12.jpg', emoji: '📱', naam: 'telefoon' },
    katje: { bestand: 'plaatjes/13.jpg', emoji: '🐱', naam: 'katje' },
    pizza: { bestand: 'plaatjes/14.jpg', emoji: '🍕', naam: 'pizza' },
    telSpel: { bestand: 'plaatjes/t1.jpg', emoji: '📱', naam: 'telefoon met spel' },
    telFilm: { bestand: 'plaatjes/merk/t2.jpg', emoji: '📱', naam: 'telefoon met filmpjes' },
    telChat: { bestand: 'plaatjes/t3.jpg', emoji: '📱', naam: 'telefoon met chat' },
    telApps: { bestand: 'plaatjes/merk/t4.jpg', emoji: '📱', naam: 'telefoon met apps' },
    telUit: { bestand: 'plaatjes/t5.jpg', emoji: '📴', naam: 'telefoon die uit staat' },
    rekenmachine: { bestand: 'plaatjes/t6.jpg', emoji: '🧮', naam: 'rekenmachine' },
    boek: { bestand: 'plaatjes/t7.jpg', emoji: '📘', naam: 'schoolboek' },
    schrift: { bestand: 'plaatjes/t8.jpg', emoji: '📓', naam: 'schrift' },
    roblox: { bestand: 'plaatjes/merk/roblox.jpg', emoji: '🟦', naam: 'Roblox' },
    fortnite: { bestand: 'plaatjes/merk/fortnite.jpg', emoji: '🪂', naam: 'Fortnite' },
    minecraft: { bestand: 'plaatjes/merk/minecraft.jpg', emoji: '🟩', naam: 'Minecraft' },
    youtube: { bestand: 'plaatjes/merk/youtube.jpg', emoji: '▶️', naam: 'YouTube' }
  };
  const DUELS = [
    ['steen', 'puppy'], ['kom', 'ijsje'], ['muur', 'vuurwerk'], ['stoel', 'robot'],
    ['sok', 'controller'], ['potlood', 'telefoon'], ['puppy', 'pizza'], ['katje', 'controller'],
    ['telUit', 'telSpel'], ['boek', 'telFilm'], ['schrift', 'telChat'], ['rekenmachine', 'telApps'],
    ['rekenmachine', 'roblox'], ['boek', 'youtube'], ['schrift', 'minecraft'], ['minecraft', 'fortnite'], ['roblox', 'youtube']
  ];
  const GROEPEN = [['Saai of leuk?', 0], ['Telefoon', 8], ['Games en apps', 12]];
  const KIJKTIJD = 6000;
  const KRUISTIJD = 1200;
  const KLIKS = 5;
  const STIPPEN = [[8, 10], [50, 10], [92, 10], [8, 50], [92, 50], [8, 90], [50, 90], [92, 90], [50, 50]];
  const HOEKEN = [[8, 10], [92, 10], [92, 90], [8, 90]];
  const RAAK_NAGLOED = 500;
  const EIGEN_LIJST = 'plaatjes/eigen/lijst.json';

  const $ = (id) => document.getElementById(id);
  const seconden = (ms) => (ms / 1000).toFixed(1).replace('.', ',');
  const staat = { duel: null, meting: null, gedaan: {}, kal: null, gekalibreerd: false, toernooi: null, gekozen: new Set(), eigenTeller: 0, eigenBekend: new Set() };

  function toon(id) {
    document.querySelectorAll('.scherm').forEach((s) => s.classList.toggle('actief', s.id === id));
  }

  function plaatjeEl(sleutel, noodKlasse) {
    const p = PLAATJES[sleutel];
    const img = document.createElement('img');
    img.alt = p.naam;
    img.addEventListener('error', () => {
      const span = document.createElement('span');
      span.className = noodKlasse;
      span.textContent = p.emoji;
      img.replaceWith(span);
    });
    img.src = p.bestand;
    return img;
  }

  function opKijk(data) {
    if (!data) return;
    const nu = performance.now();
    const k = staat.kal;
    if (k) {
      k.stippen.forEach((s) => {
        if (Math.hypot(data.x - s.x, data.y - s.y) <= k.straal) s.tot = nu + RAAK_NAGLOED;
        s.el.classList.toggle('raak', nu < s.tot);
      });
    }
    const m = staat.meting;
    if (!m || !m.actief) return;
    const dt = Math.min(nu - m.vorige, 200);
    m.vorige = nu;
    const kant = data.x < window.innerWidth / 2 ? 'links' : 'rechts';
    m[kant] += dt;
    if (!m.eerste && nu - m.start > 250 && Math.abs(data.x - window.innerWidth / 2) > window.innerWidth * 0.12) m.eerste = kant;
    m.punten.push([data.x, data.y]);
  }

  async function cameraAan() {
    $('status').textContent = 'Camera starten… dit kan even duren.';
    $('camera-aan').disabled = true;
    try {
      webgazer.params.showVideoPreview = true;
      webgazer.saveDataAcrossSessions(false);
      webgazer.applyKalmanFilter(true);
      webgazer.setRegression('ridge').setGazeListener(opKijk);
      await webgazer.begin();
      webgazer.removeMouseEventListeners();
      naarMenu();
    } catch (fout) {
      $('status').textContent = `Het lukt niet: ${fout && fout.message ? fout.message : fout}. Staat de camera aan in de browser?`;
      $('camera-aan').disabled = false;
    }
  }

  function kalibreer(punten, kliks, tekst, video, na) {
    webgazer.showVideoPreview(video).showPredictionPoints(true);
    $('kal-tekst').textContent = tekst;
    const veld = $('kal-stippen');
    veld.innerHTML = '';
    const kal = { stippen: [], straal: Math.max(90, window.innerWidth * 0.09) };
    let klaar = 0;
    punten.forEach(([x, y]) => {
      const el = document.createElement('button');
      el.className = 'kal-stip';
      el.style.left = `${x}%`;
      el.style.top = `${y}%`;
      el.textContent = kliks > 1 ? kliks : '';
      let n = 0;
      el.addEventListener('click', () => {
        if (n >= kliks) return;
        const vak = el.getBoundingClientRect();
        webgazer.recordScreenPosition(vak.left + vak.width / 2, vak.top + vak.height / 2, 'click');
        n++;
        el.textContent = kliks - n || '✓';
        if (n < kliks) return;
        el.classList.add('klaar');
        klaar++;
        if (klaar === punten.length) {
          setTimeout(() => {
            if (staat.kal !== kal) return;
            staat.kal = null;
            na();
          }, 400);
        }
      });
      veld.appendChild(el);
      kal.stippen.push({ el, x: (x / 100) * window.innerWidth, y: (y / 100) * window.innerHeight, tot: 0 });
    });
    staat.kal = kal;
    toon('o-kalibratie');
  }

  function startKalibratie(na) {
    webgazer.clearData();
    kalibreer(STIPPEN, KLIKS, 'Ga goed zitten en houd je hoofd stil. Kijk naar elke stip en klik er 5 keer op. Wordt de stip groen? Dan volgt de camera je ogen goed. Niet groen? Klik gewoon door.', true, () => {
      staat.gekalibreerd = true;
      na();
    });
  }

  function metKalibratie(soort, na) {
    if (soort === 'vol' || !staat.gekalibreerd) startKalibratie(na);
    else if (soort === 'snel') kalibreer(HOEKEN, 1, 'Even bijstellen: kijk naar elke hoek en klik één keer op de stip. Groen is goed, maar doorklikken mag altijd.', false, na);
    else na();
  }

  function naarMenu() {
    staat.meting = null;
    staat.kal = null;
    staat.toernooi = null;
    webgazer.showVideoPreview(false).showPredictionPoints(true);
    document.querySelectorAll('.duel-knop').forEach((k) => k.classList.toggle('gedaan', Boolean(staat.gedaan[k.dataset.i])));
    const rijen = Object.values(staat.gedaan);
    $('overzicht').innerHTML = rijen.length
      ? `<table><tr><th>Duel</th><th>Langst gekeken naar</th><th>Eerst gekeken naar</th></tr>${rijen.map((r) => `<tr><td>${r.duel}</td><td>${r.winnaar}</td><td>${r.eerste}</td></tr>`).join('')}</table>`
      : '';
    laadEigenLijst();
    toon('o-menu');
  }

  function bouwMenu() {
    const lijst = $('duels');
    DUELS.forEach(([a, b], i) => {
      const groep = GROEPEN.find((g) => g[1] === i);
      if (groep) {
        const kop = document.createElement('h2');
        kop.textContent = groep[0];
        lijst.appendChild(kop);
      }
      const knop = document.createElement('button');
      knop.className = 'duel-knop';
      knop.dataset.i = i;
      const mini = document.createElement('div');
      mini.className = 'mini';
      mini.append(plaatjeEl(a, 'nood-mini'), plaatjeEl(b, 'nood-mini'));
      knop.append(mini, `${PLAATJES[a].naam} of ${PLAATJES[b].naam}`);
      knop.addEventListener('click', () => speel({ soort: 'vast', i }, DUELS[i], 'geen'));
      lijst.appendChild(knop);
    });
    Object.keys(PLAATJES).forEach((sleutel) => voegKandidaatToe(sleutel, false));
  }

  function werkToernooiKnopBij() {
    const n = staat.gekozen.size;
    $('start-toernooi').disabled = n < 2;
    $('start-toernooi').textContent = n < 2 ? 'Kies minstens 2 plaatjes' : `Start toernooi met ${n} plaatjes ➜`;
  }

  function voegKandidaatToe(sleutel, eigen) {
    const tegel = document.createElement('div');
    tegel.className = 'kandidaat';
    tegel.tabIndex = 0;
    tegel.appendChild(plaatjeEl(sleutel, 'nood-mini'));
    if (eigen) {
      const naam = document.createElement('input');
      naam.value = PLAATJES[sleutel].naam;
      naam.setAttribute('aria-label', 'Naam van het plaatje');
      naam.addEventListener('click', (e) => e.stopPropagation());
      naam.addEventListener('input', () => { PLAATJES[sleutel].naam = naam.value.trim() || 'eigen plaatje'; });
      tegel.appendChild(naam);
    } else {
      const naam = document.createElement('span');
      naam.textContent = PLAATJES[sleutel].naam;
      tegel.appendChild(naam);
    }
    const wissel = () => {
      const aan = !staat.gekozen.has(sleutel);
      if (aan) staat.gekozen.add(sleutel); else staat.gekozen.delete(sleutel);
      tegel.classList.toggle('gekozen', aan);
      werkToernooiKnopBij();
    };
    tegel.addEventListener('click', wissel);
    const lijst = $('kandidaten');
    if (eigen) {
      lijst.prepend(tegel);
      wissel();
    } else {
      lijst.appendChild(tegel);
    }
  }

  function voegEigenToe(bron, naam) {
    staat.eigenTeller++;
    const sleutel = `eigen${staat.eigenTeller}`;
    PLAATJES[sleutel] = { bestand: bron, emoji: '🖼️', naam: naam || `eigen plaatje ${staat.eigenTeller}` };
    voegKandidaatToe(sleutel, true);
  }

  function voegBestandenToe(bestanden) {
    let aantal = 0;
    Array.from(bestanden || []).forEach((b) => {
      if (!b.type.startsWith('image/')) return;
      voegEigenToe(URL.createObjectURL(b), b.name && !/^image\.\w+$/.test(b.name) ? b.name.replace(/\.\w+$/, '') : '');
      aantal++;
    });
    return aantal;
  }

  function adresUit(overdracht) {
    const html = overdracht.getData('text/html');
    const gevonden = html && html.match(/<img[^>]+src="([^"]+)"/i);
    const tekst = gevonden ? gevonden[1].replace(/&amp;/g, '&') : (overdracht.getData('text/uri-list') || overdracht.getData('text/plain') || '').trim().split('\n')[0];
    return /^(https?:|data:image\/)/.test(tekst) ? tekst : '';
  }

  function opOverdracht(e, overdracht) {
    if (!$('o-menu').classList.contains('actief') || !overdracht) return;
    if (e.type === 'paste' && e.target instanceof HTMLInputElement) return;
    if (voegBestandenToe(overdracht.files)) {
      e.preventDefault();
      return;
    }
    const adres = adresUit(overdracht);
    if (adres) {
      e.preventDefault();
      voegEigenToe(adres, '');
    }
  }

  async function laadEigenLijst() {
    try {
      const antwoord = await fetch(EIGEN_LIJST, { cache: 'no-store' });
      if (!antwoord.ok) return;
      const lijst = await antwoord.json();
      lijst.forEach((p) => {
        if (!p || !p.bestand || staat.eigenBekend.has(p.bestand)) return;
        staat.eigenBekend.add(p.bestand);
        voegEigenToe(`plaatjes/eigen/${p.bestand}`, p.naam);
      });
    } catch (fout) {
      return;
    }
  }

  function startVrij() {
    metKalibratie('geen', toonVrij);
  }

  function toonVrij() {
    const veld = $('vrij-veld');
    veld.innerHTML = '';
    [['🐶', 15, 20], ['🍕', 50, 15], ['🚀', 85, 22], ['⚽', 20, 75], ['🦄', 55, 55], ['🎮', 82, 78]].forEach(([e, x, y]) => {
      const s = document.createElement('span');
      s.textContent = e;
      s.style.left = `${x}%`;
      s.style.top = `${y}%`;
      veld.appendChild(s);
    });
    webgazer.showPredictionPoints(true);
    toon('o-vrij');
  }

  function speel(bron, paar, kalibratie) {
    const kanten = paar.slice();
    if (Math.random() < 0.5) kanten.reverse();
    staat.duel = { bron, paar, links: kanten[0], rechts: kanten[1] };
    metKalibratie(kalibratie, toonDuel);
  }

  function toonDuel() {
    const d = staat.duel;
    const links = $('helft-links');
    const rechts = $('helft-rechts');
    links.replaceChildren(plaatjeEl(d.links, 'nood'));
    rechts.replaceChildren(plaatjeEl(d.rechts, 'nood'));
    links.style.visibility = 'hidden';
    rechts.style.visibility = 'hidden';
    $('kruis').style.display = 'block';
    $('duel-uitslag').classList.add('verborgen');
    const canvas = $('sporen');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    webgazer.showVideoPreview(false).showPredictionPoints($('stip-tonen').checked);
    toon('o-duel');
    setTimeout(() => {
      if (staat.duel !== d) return;
      $('kruis').style.display = 'none';
      links.style.visibility = 'visible';
      rechts.style.visibility = 'visible';
      const nu = performance.now();
      const meting = { actief: true, start: nu, vorige: nu, links: 0, rechts: 0, eerste: null, punten: [] };
      staat.meting = meting;
      setTimeout(() => eindeDuel(meting), KIJKTIJD);
    }, KRUISTIJD);
  }

  function eindeDuel(m) {
    if (staat.meting !== m || !m.actief) return;
    m.actief = false;
    const d = staat.duel;
    const ctx = $('sporen').getContext('2d');
    ctx.fillStyle = 'rgba(255, 60, 60, 0.35)';
    m.punten.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
    });
    const totaal = m.links + m.rechts;
    const naamL = PLAATJES[d.links].naam;
    const naamR = PLAATJES[d.rechts].naam;
    $('tijd-links').textContent = `${seconden(m.links)} s`;
    $('tijd-rechts').textContent = `${seconden(m.rechts)} s`;
    $('balk-links').style.width = totaal ? `${(m.links / totaal) * 100}%` : '50%';
    $('balk-rechts').style.width = totaal ? `${(m.rechts / totaal) * 100}%` : '50%';
    let tekst = 'Geen ogen gevonden. Stel de camera opnieuw in.';
    let knop = 'Door ➜ (Enter)';
    const t = staat.toernooi;
    if (totaal) {
      const winnaarSleutel = m.links >= m.rechts ? d.links : d.rechts;
      const winnaar = PLAATJES[winnaarSleutel].naam;
      const eerste = m.eerste ? (m.eerste === 'links' ? naamL : naamR) : 'onbekend';
      tekst = `Het langst gekeken naar: ${winnaar}. Eerst gekeken naar: ${eerste}.`;
      if (d.bron.soort === 'vast') {
        staat.gedaan[d.bron.i] = { duel: `${PLAATJES[d.paar[0]].naam} of ${PLAATJES[d.paar[1]].naam}`, winnaar, eerste };
      } else {
        const verliezer = winnaarSleutel === d.links ? d.rechts : d.links;
        t.partijen.push({ winnaar: winnaarSleutel, verliezer, tijdWinnaar: Math.max(m.links, m.rechts), tijdVerliezer: Math.min(m.links, m.rechts) });
        t.kampioen = winnaarSleutel;
        t.volgende++;
        const over = t.rij.length - t.volgende;
        tekst = over ? `${winnaar} wint en blijft staan. Nog ${over} ${over === 1 ? 'uitdager' : 'uitdagers'}.` : `${winnaar} wint de laatste partij!`;
        knop = over ? 'Volgende partij ➜ (Enter)' : 'Naar de winnaar 🏆 (Enter)';
      }
    } else if (d.bron.soort === 'toernooi') {
      knop = 'Partij opnieuw ➜ (Enter)';
    }
    $('duel-tekst').textContent = tekst;
    $('volgend-duel').textContent = knop;
    const laatste = d.bron.soort === 'toernooi' && t.volgende >= t.rij.length;
    document.querySelectorAll('.bijstellen').forEach((k) => k.classList.toggle('verborgen', laatste));
    $('duel-uitslag').classList.remove('verborgen');
    webgazer.showPredictionPoints(false);
  }

  function startToernooi() {
    const rij = Array.from(staat.gekozen);
    for (let i = rij.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rij[i], rij[j]] = [rij[j], rij[i]];
    }
    staat.toernooi = { rij, kampioen: rij[0], volgende: 1, partijen: [] };
    speelPartij('geen');
  }

  function speelPartij(kalibratie) {
    const t = staat.toernooi;
    speel({ soort: 'toernooi' }, [t.kampioen, t.rij[t.volgende]], kalibratie);
  }

  function toonWinnaar() {
    const t = staat.toernooi;
    $('winnaar-plaatje').replaceChildren(plaatjeEl(t.kampioen, 'nood'));
    $('winnaar-naam').textContent = `${PLAATJES[t.kampioen].naam} is het meest onweerstaanbaar!`;
    const lijst = $('winnaar-partijen');
    lijst.replaceChildren();
    t.partijen.forEach((p, i) => {
      const regel = document.createElement('li');
      regel.textContent = `Partij ${i + 1}: ${PLAATJES[p.winnaar].naam} (${seconden(p.tijdWinnaar)} s) wint van ${PLAATJES[p.verliezer].naam} (${seconden(p.tijdVerliezer)} s)`;
      lijst.appendChild(regel);
    });
    webgazer.showPredictionPoints(true);
    toon('o-winnaar');
  }

  function volgende(kalibratie) {
    const d = staat.duel;
    if (d.bron.soort === 'vast') {
      const i = (d.bron.i + 1) % DUELS.length;
      speel({ soort: 'vast', i }, DUELS[i], kalibratie);
      return;
    }
    const t = staat.toernooi;
    if (t.volgende < t.rij.length) speelPartij(kalibratie); else toonWinnaar();
  }

  bouwMenu();
  werkToernooiKnopBij();
  $('camera-aan').addEventListener('click', cameraAan);
  $('vrij').addEventListener('click', startVrij);
  $('opnieuw-kal').addEventListener('click', () => startKalibratie(naarMenu));
  $('volgend-duel').addEventListener('click', () => volgende('geen'));
  $('door-snel').addEventListener('click', () => volgende('snel'));
  $('door-vol').addEventListener('click', () => volgende('vol'));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.repeat) return;
    if (!$('o-duel').classList.contains('actief') || $('duel-uitslag').classList.contains('verborgen')) return;
    e.preventDefault();
    volgende('geen');
  });
  $('start-toernooi').addEventListener('click', startToernooi);
  $('eigen-bestand').addEventListener('change', (e) => {
    voegBestandenToe(e.target.files);
    e.target.value = '';
  });
  document.addEventListener('paste', (e) => opOverdracht(e, e.clipboardData));
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    opOverdracht(e, e.dataTransfer);
  });
  document.querySelectorAll('.terug').forEach((k) => k.addEventListener('click', naarMenu));
})();
