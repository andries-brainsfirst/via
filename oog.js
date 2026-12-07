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

  const $ = (id) => document.getElementById(id);
  const seconden = (ms) => (ms / 1000).toFixed(1).replace('.', ',');
  const staat = { duel: null, meting: null, gedaan: {}, laatste: null };

  function toon(id) {
    document.querySelectorAll('.scherm').forEach((s) => s.classList.toggle('actief', s.id === id));
  }

  function plaatjeHtml(sleutel, klasse) {
    const p = PLAATJES[sleutel];
    return `<img class="${klasse || ''}" src="${p.bestand}" alt="${p.naam}" data-emoji="${p.emoji}">`;
  }

  function vangOntbrekend(wortel, noodKlasse) {
    wortel.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', () => {
        const span = document.createElement('span');
        span.className = noodKlasse;
        span.textContent = img.dataset.emoji;
        img.replaceWith(span);
      });
    });
  }

  function opKijk(data) {
    if (!data) return;
    staat.laatste = data;
    const m = staat.meting;
    if (!m || !m.actief) return;
    const nu = performance.now();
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
      webgazer.showVideoPreview(true).showPredictionPoints(true);
      startKalibratie();
    } catch (fout) {
      $('status').textContent = `Het lukt niet: ${fout && fout.message ? fout.message : fout}. Staat de camera aan in de browser?`;
      $('camera-aan').disabled = false;
    }
  }

  function startKalibratie() {
    webgazer.clearData();
    webgazer.showVideoPreview(true).showPredictionPoints(true);
    const veld = $('kal-stippen');
    veld.innerHTML = '';
    let klaar = 0;
    STIPPEN.forEach(([x, y]) => {
      const stip = document.createElement('button');
      stip.className = 'kal-stip';
      stip.style.left = `${x}%`;
      stip.style.top = `${y}%`;
      let kliks = 0;
      stip.textContent = KLIKS;
      stip.addEventListener('click', () => {
        if (kliks >= KLIKS) return;
        kliks++;
        stip.textContent = KLIKS - kliks || '✓';
        if (kliks === KLIKS) {
          stip.classList.add('klaar');
          klaar++;
          if (klaar === STIPPEN.length) setTimeout(naarMenu, 400);
        }
      });
      veld.appendChild(stip);
    });
    toon('o-kalibratie');
  }

  function naarMenu() {
    staat.meting = null;
    webgazer.showVideoPreview(false).showPredictionPoints(true);
    document.querySelectorAll('.duel-knop').forEach((k) => k.classList.toggle('gedaan', Boolean(staat.gedaan[k.dataset.i])));
    const rijen = Object.values(staat.gedaan);
    $('overzicht').innerHTML = rijen.length
      ? `<table><tr><th>Duel</th><th>Langst gekeken naar</th><th>Eerst gekeken naar</th></tr>${rijen.map((r) => `<tr><td>${r.duel}</td><td>${r.winnaar}</td><td>${r.eerste}</td></tr>`).join('')}</table>`
      : '';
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
      knop.innerHTML = `<div class="mini">${plaatjeHtml(a)}${plaatjeHtml(b)}</div>${PLAATJES[a].naam} of ${PLAATJES[b].naam}`;
      knop.addEventListener('click', () => startDuel(i));
      lijst.appendChild(knop);
    });
    vangOntbrekend(lijst, 'nood-mini');
  }

  function startVrij() {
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

  function startDuel(i) {
    const paar = DUELS[i].slice();
    if (Math.random() < 0.5) paar.reverse();
    staat.duel = { i, links: paar[0], rechts: paar[1] };
    const links = $('helft-links');
    const rechts = $('helft-rechts');
    links.innerHTML = plaatjeHtml(paar[0]);
    rechts.innerHTML = plaatjeHtml(paar[1]);
    vangOntbrekend($('duel-veld'), 'nood');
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
      $('kruis').style.display = 'none';
      links.style.visibility = 'visible';
      rechts.style.visibility = 'visible';
      const nu = performance.now();
      staat.meting = { actief: true, start: nu, vorige: nu, links: 0, rechts: 0, eerste: null, punten: [] };
      setTimeout(eindeDuel, KIJKTIJD);
    }, KRUISTIJD);
  }

  function eindeDuel() {
    const m = staat.meting;
    if (!m || !m.actief) return;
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
    if (totaal) {
      const winnaar = m.links >= m.rechts ? naamL : naamR;
      const eerste = m.eerste ? (m.eerste === 'links' ? naamL : naamR) : 'onbekend';
      tekst = `Het langst gekeken naar: ${winnaar}. Eerst gekeken naar: ${eerste}.`;
      staat.gedaan[d.i] = { duel: `${PLAATJES[DUELS[d.i][0]].naam} of ${PLAATJES[DUELS[d.i][1]].naam}`, winnaar, eerste };
    }
    $('duel-tekst').textContent = tekst;
    $('duel-uitslag').classList.remove('verborgen');
    webgazer.showPredictionPoints(false);
  }

  bouwMenu();
  $('camera-aan').addEventListener('click', cameraAan);
  $('vrij').addEventListener('click', startVrij);
  $('opnieuw-kal').addEventListener('click', startKalibratie);
  $('volgend-duel').addEventListener('click', () => startDuel((staat.duel.i + 1) % DUELS.length));
  document.querySelectorAll('.terug').forEach((k) => k.addEventListener('click', naarMenu));
})();
