'use strict';
(() => {
  const form = document.querySelector('[data-consumer-norms-search]');
  const body = document.querySelector('#tema-normas-body');
  if (!form || !body) return;
  const query = form.querySelector('input');
  const type = form.querySelector('#consumer-norms-type');
  const competence = form.querySelector('#consumer-norms-competence');
  const year = form.querySelector('#consumer-norms-year');
  const clear = document.querySelector('[data-norms-clear]');
  const results = document.querySelector('[data-norms-results]');
  const empty = document.querySelector('[data-norms-empty]');
  const wrap = document.querySelector('#tema-normas');
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(\d)[.,](?=\d)/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();
  function initialize() {
    const rows = [...body.querySelectorAll('tr')];
    if (!rows.length) return false;
    const entries = rows.map(row => ({row, type: row.cells[0].textContent.trim(), competence: row.cells[4].textContent.trim(), year: (row.cells[1].textContent.match(/\b(?:19|20)\d{2}\b/) || [''])[0], text: normalize(row.textContent)}));
    function populate(select, key, compare) {
      [...new Set(entries.map(entry => entry[key]).filter(Boolean))].sort(compare).forEach(value => {
        const option = document.createElement('option'); option.value = value; option.textContent = value; select.append(option);
      });
    }
    populate(type, 'type', (a,b) => a.localeCompare(b,'pt-BR'));
    populate(competence, 'competence', (a,b) => a.localeCompare(b,'pt-BR'));
    populate(year, 'year', (a,b) => Number(b)-Number(a));
    function apply() {
      const terms = normalize(query.value).split(' ').filter(Boolean);
      let visible = 0;
      entries.forEach(entry => {
        const matches = (!type.value || entry.type === type.value) && (!competence.value || entry.competence === competence.value) && (!year.value || entry.year === year.value) && terms.every(term => entry.text.includes(term));
        entry.row.hidden = !matches;
        if (matches) visible++;
      });
      results.textContent = `${visible} ${visible === 1 ? 'norma encontrada' : 'normas encontradas'} de ${entries.length}`;
      empty.hidden = visible !== 0;
      clear.disabled = !query.value && !type.value && !competence.value && !year.value;
      wrap.scrollTop = 0;
      wrap.dispatchEvent(new Event('scroll'));
    }
    form.addEventListener('submit', event => event.preventDefault());
    query.addEventListener('input', apply); [type, competence, year].forEach(select => select.addEventListener('change', apply));
    clear.addEventListener('click', () => { query.value = ''; type.value = ''; competence.value = ''; year.value = ''; apply(); query.focus(); });
    form.hidden = false; results.parentElement.hidden = false; apply();
    return true;
  }
  if (!initialize()) {
    const observer = new MutationObserver(() => { if (initialize()) observer.disconnect(); });
    observer.observe(body, {childList:true});
  }
})();
