window.TL = (() => {
  const VORM = { T: 'M5 7H35M20 7V35', L: 'M9 5V33H35' };
  const DRAAI = [0, 90, 180, 270];
  const kies = (lijst) => lijst[Math.floor(Math.random() * lijst.length)];

  function letter(soort, kleur, hoek, maat) {
    return `<svg width="${maat}" height="${maat}" viewBox="0 0 40 40"><path d="${VORM[soort]}" transform="rotate(${hoek} 20 20)" fill="none" stroke="${kleur}" stroke-width="6" stroke-linecap="square"/></svg>`;
  }

  function uiterlijk(conditie, doel) {
    if (conditie === 'kleur') return { kleur: doel ? '#e03131' : '#111', hoek: kies(DRAAI) };
    if (conditie === 'stand') return { kleur: '#111', hoek: doel ? 15 : 0 };
    return { kleur: '#111', hoek: kies(DRAAI) };
  }

  function vul(veld, { conditie, aantal, maat, kant }) {
    veld.innerHTML = '';
    const { width: b, height: h } = veld.getBoundingClientRect();
    const rand = maat * 0.8;
    const band = kant ? maat * 0.9 : 0;
    const afstand = maat * 1.4;
    const plekken = [];
    const zoekPlek = (zijde) => {
      for (let poging = 0; poging < 400; poging++) {
        const x = rand + Math.random() * (b - 2 * rand);
        const y = rand + Math.random() * (h - 2 * rand);
        if (band && Math.abs(x - b / 2) < band) continue;
        if (zijde === 'links' && x > b / 2) continue;
        if (zijde === 'rechts' && x < b / 2) continue;
        if (plekken.every((p) => Math.hypot(p.x - x, p.y - y) >= afstand)) return { x, y };
      }
      return null;
    };
    let doel = null;
    for (let i = 0; i < aantal; i++) {
      const isDoel = i === 0;
      const plek = zoekPlek(isDoel ? kant : null);
      if (!plek) continue;
      plekken.push(plek);
      const u = uiterlijk(conditie, isDoel);
      const el = document.createElement('div');
      el.className = isDoel ? 'tl doel' : 'tl';
      el.style.left = `${plek.x}px`;
      el.style.top = `${plek.y}px`;
      el.innerHTML = letter(isDoel ? 'T' : 'L', u.kleur, u.hoek, maat);
      veld.appendChild(el);
      if (isDoel) doel = el;
    }
    return { doel, geplaatst: plekken.length };
  }

  return { vul, letter };
})();
