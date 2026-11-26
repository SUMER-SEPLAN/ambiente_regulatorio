(() => {
  const grid = document.querySelector('.participacao-instruments .participacao-cards');
  if (!grid) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = [...grid.querySelectorAll('.participacao-card')];
  let index = 0, running = false, generation = 0;
  const animations = new Set();
  const resetCards = [];
  const renderCards = [];
  let presenting = !reduced;
  function cancelAnimations() { animations.forEach(animation => animation.cancel()); animations.clear(); }
  let introEnabled = !reduced;
  function stopIntro() {
    introEnabled = false;
    generation++;
    cancelAnimations();
    cards.forEach(card => card.classList.remove('participacao-card--intro'));
    running = false;
  }
  cards.forEach((card, i) => {
    const title = card.querySelector('h3').textContent;
    const base = card.querySelector('.participacao-card__base');
    const link = card.querySelector('.participacao-button');
    const turn = document.createElement('div'); turn.className = 'participacao-card__turn';
    const front = document.createElement('div'); front.className = 'participacao-card__face participacao-card__front';
    const back = document.createElement('div'); back.className = 'participacao-card__face participacao-card__back';
    [...card.children].filter(el => el !== base && el !== link).forEach(el => front.append(el));
    const backTitle = document.createElement('h3'); backTitle.className = 'participacao-card__type'; backTitle.textContent = title;
    const agency = document.createElement('img'); agency.className = 'participacao-card__agency'; agency.src = '../assets/instituicoes/aneel.png'; agency.alt = 'ANEEL — Agência Nacional de Energia Elétrica'; agency.width = 2560; agency.height = 970;
    back.append(agency, backTitle, base, link);
    const makeToggle = (text) => { const button = document.createElement('button'); button.type = 'button'; button.className = 'participacao-card__flip'; button.setAttribute('aria-label', text); button.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; return button; };
    const open = makeToggle('Ver base normativa e acesso');
    const close = makeToggle('Voltar à apresentação');
    front.append(open); back.append(close); turn.append(front, back); card.append(turn);
    card.classList.add('participacao-card--flip');
    let pinned = false;
    function render() {
      const shown = pinned;
      card.classList.toggle('is-back-visible', shown);
      card.classList.toggle('is-back-pinned', pinned);
      front.inert = presenting || shown; back.inert = presenting || !shown;
      front.setAttribute('aria-hidden', String(shown)); back.setAttribute('aria-hidden', String(!shown));
      open.setAttribute('aria-expanded', String(shown));
    }
    resetCards.push(() => { pinned = false; render(); });
    renderCards.push(render);
    card.addEventListener('click', event => {
      if (presenting) { event.preventDefault(); event.stopImmediatePropagation(); }
    }, true);
    function toggle(event) {
      if (presenting || event.target.closest('a')) return;
      stopIntro();
      pinned = !pinned;
      render();
      if (event.detail === 0) (pinned ? close : open).focus({ preventScroll: true });
    }
    close.addEventListener('click', event => {
      event.stopPropagation(); stopIntro(); pinned = false; render();
      if (event.detail === 0) open.focus({preventScroll:true});
    });
    card.addEventListener('click', toggle);
    card.addEventListener('keydown', event => {
      if (!presenting && event.key === 'Escape') { stopIntro(); pinned = false; render(); open.focus({preventScroll:true}); }
    });
    render();
    if (!reduced) card.classList.add('participacao-card--intro');
  });
  function visible(card) { const r = card.getBoundingClientRect(); return r.top < window.innerHeight * .5 && r.bottom > 0; }
  async function advance() {
    if (!introEnabled || running || index >= cards.length || !visible(cards[index])) return;
    running = true;
    const run = generation;
    while (index < cards.length && visible(cards[index]) && run === generation) {
      const indexForCard = index;
      const turn = cards[index].querySelector('.participacao-card__turn');
      const animation = turn.animate([
        {transform:'rotateY(180deg)',offset:0},
        {transform:'rotateY(180deg)',offset:.18},
        {transform:'rotateY(360deg)',offset:1}
      ], {duration:1200,easing:'ease-in-out'});
      animations.add(animation);
      cards[indexForCard].classList.remove('participacao-card--intro');
      animation.finished.then(() => {
        animations.delete(animation);
        if (run === generation) {
          cards[indexForCard].classList.remove('participacao-card--intro');
          if (index === cards.length && animations.size === 0) {
            presenting = false;
            renderCards.forEach(render => render());
          }
        }
      }, () => animations.delete(animation));
      index++;
      await new Promise(resolve => window.setTimeout(resolve, 600));
      if (run !== generation) return;
    }
    running = false;
  }
  const section = grid.closest('.participacao-instruments');
  let previousSectionTop = section.getBoundingClientRect().top;
  function update() {
    const r = grid.getBoundingClientRect();
    const sectionTop = section.getBoundingClientRect().top;
    const returningToTop = previousSectionTop < 100 && sectionTop >= 100;
    previousSectionTop = sectionTop;
    if (returningToTop || r.bottom <= 0 || r.top >= window.innerHeight) {
      generation++;
      cancelAnimations();
      running = false; index = 0;
      introEnabled = !reduced;
      presenting = !reduced;
      resetCards.forEach(reset => reset());
      cards.forEach(card => card.classList.toggle('participacao-card--intro', !reduced && !card.classList.contains('is-back-visible')));
      if (!returningToTop || r.top >= window.innerHeight || r.bottom <= 0) return;
    }
    advance();
  }
  window.addEventListener('scroll', update, {passive:true});
  window.addEventListener('resize', update);
  update();
})();
