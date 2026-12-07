(() => {
  const $ = (id) => document.getElementById(id);
  const kies = (lijst) => lijst[Math.floor(Math.random() * lijst.length)];
  const seconden = (ms) => (ms / 1000).toFixed(1).replace('.', ',');
  const dias = Array.from(document.querySelectorAll('.dia'));
  let huidig = 0;

  function ga(naar) {
    huidig = Math.max(0, Math.min(dias.length - 1, naar));
    dias.forEach((d, i) => d.classList.toggle('actief', i === huidig));
    document.querySelectorAll('#bolletjes button').forEach((b, i) => b.classList.toggle('aan', i === huidig));
    $('vorige').disabled = huidig === 0;
    $('volgende').disabled = huidig === dias.length - 1;
    dias[huidig].scrollTop = 0;
    history.replaceState(null, '', `#${huidig + 1}`);
    if (dias[huidig].contains($('pop-veld'))) nieuwPop();
  }

  dias.forEach((d, i) => {
    const b = document.createElement('button');
    b.textContent = d.dataset.titel;
    b.addEventListener('click', () => ga(i));
    $('bolletjes').appendChild(b);
  });
  $('vorige').addEventListener('click', () => ga(huidig - 1));
  $('volgende').addEventListener('click', () => ga(huidig + 1));
  document.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') ga(huidig + 1);
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') ga(huidig - 1);
  });

  const FLITS = ['🐶', '🍕', '🚀', '⚽'];
  const flits = { doel: null, goed: 0, totaal: 0 };
  FLITS.forEach((e) => {
    const b = document.createElement('button');
    b.className = 'keuze-emoji';
    b.textContent = e;
    b.addEventListener('click', () => {
      flits.totaal++;
      if (e === flits.doel) flits.goed++;
      $('flits-tekst').textContent = `${e === flits.doel ? 'Goed gezien!' : `Het was ${flits.doel}.`} Jij had er ${flits.goed} van de ${flits.totaal} goed.`;
      $('flits-keuzes').classList.add('verborgen');
      $('flits-knop').classList.remove('verborgen');
    });
    $('flits-keuzes').appendChild(b);
  });
  $('flits-knop').addEventListener('click', () => {
    const plaatje = $('flits-plaatje');
    flits.doel = kies(FLITS);
    $('flits-knop').classList.add('verborgen');
    $('flits-tekst').textContent = 'Kijk naar het kruisje…';
    setTimeout(() => {
      plaatje.textContent = flits.doel;
      plaatje.style.left = Math.random() < 0.5 ? '12%' : '88%';
      plaatje.style.visibility = 'visible';
      setTimeout(() => {
        plaatje.style.visibility = 'hidden';
        $('flits-tekst').textContent = 'Welk plaatje was het?';
        $('flits-keuzes').classList.remove('verborgen');
      }, 150);
    }, 900 + Math.random() * 900);
  });

  const pop = { soort: 'kleur', aantal: 20, start: 0, tijden: {} };
  const SOORTNAAM = { kleur: '🔴 Kleur', stand: '↗️ Scheef', zoeken: '🔍 Zoeken' };
  function nieuwPop() {
    TL.vul($('pop-veld'), { conditie: pop.soort, aantal: pop.aantal, maat: 34 });
    pop.start = performance.now();
  }
  document.querySelectorAll('.kies').forEach((k) => {
    k.addEventListener('click', () => {
      const groep = k.classList.contains('soort') ? 'soort' : 'aantal';
      document.querySelectorAll(`.kies.${groep}`).forEach((x) => x.classList.toggle('aan', x === k));
      pop[groep] = groep === 'soort' ? k.dataset.soort : Number(k.dataset.aantal);
      nieuwPop();
    });
  });
  $('pop-veld').addEventListener('click', (e) => {
    if (!e.target.closest('.doel')) return;
    const tijd = performance.now() - pop.start;
    pop.tijden[`${SOORTNAAM[pop.soort]} met ${pop.aantal}`] = tijd;
    $('pop-tekst').textContent = Object.entries(pop.tijden).map(([naam, t]) => `${naam}: ${seconden(t)} s`).join('  ·  ');
    nieuwPop();
  });

  const LAMP_DUUR = 20000;
  const ALARM_DUUR = 1500;
  const ALARMEN = 3;
  const lamp = { x: 0, y: 0, alarm: false, bezig: false, start: 0, vorige: 0, opBoek: 0, wekkers: [] };
  function zetLamp(x, y) {
    lamp.x = x;
    lamp.y = y;
    $('lamp-donker').style.setProperty('--x', `${x}px`);
    $('lamp-donker').style.setProperty('--y', `${y}px`);
  }
  function midden(el) {
    const veld = $('lamp-veld').getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - veld.left, y: r.top + r.height / 2 - veld.top };
  }
  $('lamp-veld').addEventListener('pointermove', (e) => {
    if (lamp.alarm) return;
    const r = $('lamp-veld').getBoundingClientRect();
    zetLamp(e.clientX - r.left, e.clientY - r.top);
  });
  function alarm() {
    if (!lamp.bezig) return;
    const lokker = kies(Array.from(document.querySelectorAll('#lamp-veld .lokker')));
    const plek = midden(lokker);
    lamp.alarm = true;
    lokker.classList.add('tril');
    $('lamp-veld').classList.add('alarm');
    zetLamp(plek.x, plek.y);
    $('lamp-tekst').textContent = `🔔 Alarm! De lamp springt naar ${lokker.textContent}. De alarmbel wint even van de baas.`;
    setTimeout(() => {
      lamp.alarm = false;
      lokker.classList.remove('tril');
      $('lamp-veld').classList.remove('alarm');
      if (lamp.bezig) $('lamp-tekst').textContent = 'Nu is de baas weer aan de beurt: breng de lamp terug naar het boek!';
    }, ALARM_DUUR);
  }
  function lampTik() {
    if (!lamp.bezig) return;
    const nu = performance.now();
    const boek = midden($('lamp-boek'));
    if (Math.hypot(lamp.x - boek.x, lamp.y - boek.y) < 70) lamp.opBoek += nu - lamp.vorige;
    lamp.vorige = nu;
    const over = Math.max(0, LAMP_DUUR - (nu - lamp.start));
    $('lamp-teller').textContent = `nog ${Math.ceil(over / 1000)} s`;
    if (over > 0) {
      setTimeout(lampTik, 100);
      return;
    }
    lamp.bezig = false;
    lamp.wekkers.forEach(clearTimeout);
    $('lamp-teller').textContent = '';
    $('lamp-start').disabled = false;
    $('lamp-start').textContent = 'Nog een keer ➜';
    $('lamp-tekst').textContent = `Je lamp scheen ${seconden(lamp.opBoek)} van de ${LAMP_DUUR / 1000} seconden op het boek. De alarmbel ging ${ALARMEN} keer af. Waar bleef de rest van de tijd?`;
  }
  $('lamp-start').addEventListener('click', () => {
    const boek = midden($('lamp-boek'));
    zetLamp(boek.x, boek.y);
    Object.assign(lamp, { bezig: true, alarm: false, start: performance.now(), vorige: performance.now(), opBoek: 0 });
    const deel = (LAMP_DUUR - 4000) / ALARMEN;
    lamp.wekkers = Array.from({ length: ALARMEN }, (_, i) => setTimeout(alarm, 2000 + i * deel + Math.random() * (deel - ALARM_DUUR - 500)));
    $('lamp-start').disabled = true;
    $('lamp-tekst').textContent = 'Houd de lamp op het boek…';
    lampTik();
  });

  const STAPPEN = [
    ['❓', 'Vraag', 'Wat wil je weten? Vandaag: wat leidt het meest af als je een visje zoekt?'],
    ['🔮', 'Voorspelling', 'Wat denk je dat er gebeurt, en waarom? Schrijf het op voordat je begint. Anders weet je straks niet meer wat je dacht.'],
    ['🧪', 'Proef', 'Iedereen doet precies dezelfde taak: soms met afleider en soms zonder. Alleen de afleider verandert. Zo weet je zeker dat een verschil door de afleider komt.'],
    ['📊', 'Uitslag', 'Meten is weten. De computer meet hoe snel je was. Iedereen zet een stip op het grote vel. Waar liggen de meeste stippen hoger?'],
    ['💡', 'Conclusie', 'Klopte de voorspelling? Een voorspelling die niet uitkomt is geen fout: je hebt iets ontdekt. En er komt bijna altijd een nieuwe vraag uit.']
  ];
  STAPPEN.forEach(([emoji, naam, tekst], i) => {
    const b = document.createElement('button');
    b.className = 'stap';
    b.innerHTML = `<span>${emoji}</span>${i + 1}. ${naam}`;
    b.addEventListener('click', () => {
      document.querySelectorAll('.stap').forEach((s) => s.classList.toggle('aan', s === b));
      $('stap-tekst').textContent = tekst;
    });
    $('stappen').appendChild(b);
  });
  $('stappen').firstChild.click();

  const KAARTEN = [
    ['🍽️', 'Een ober in een druk restaurant', 'handig', 'Handig: een goede ober merkt meteen op dat iemand aan een andere tafel wenkt.'],
    ['🥅', 'Een keeper tijdens de wedstrijd', 'handig', 'Handig: de keeper moet elke beweging aan de rand van het veld opmerken.'],
    ['🌿', 'Een mens lang geleden, die geritsel in de struiken hoort', 'handig', 'Handig: wie het geritsel opmerkte, kon op tijd wegrennen. Daarom hebben wij die alarmbel nog steeds.'],
    ['✈️', 'Een luchtverkeersleider die vliegtuigen laat landen', 'lastig', 'Lastig: zij moet haar aandacht heel lang bij de vliegtuigen houden. Daarom is het in een verkeerstoren rustig.'],
    ['➗', 'Jij, bij een moeilijke som', 'lastig', 'Lastig: na elke afleiding moet de baas de lamp terugbrengen. Dat kost tijd en je maakt meer fouten.'],
    ['🚲', 'Jij, op de fiets in het verkeer', 'allebei', 'Allebei: een toeter moet je opmerken, dat is handig. Een berichtje op je telefoon leidt je af van de weg, dat is gevaarlijk.']
  ];
  KAARTEN.forEach(([emoji, wie, soort, uitleg]) => {
    const kaart = document.createElement('div');
    kaart.className = 'wissel';
    kaart.innerHTML = `<div class="kop"><span>${emoji}</span>${wie}</div><div class="rij"><button class="kies">Handig</button><button class="kies">Lastig</button></div>`;
    kaart.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      kaart.classList.add(soort === 'allebei' ? 'handig' : soort);
      const p = document.createElement('p');
      p.textContent = uitleg;
      kaart.querySelector('.rij').replaceWith(p);
    }));
    $('kaarten').appendChild(kaart);
  });

  const uitAdres = () => ga((parseInt(location.hash.slice(1), 10) || 1) - 1);
  window.addEventListener('hashchange', uitAdres);
  uitAdres();
})();
