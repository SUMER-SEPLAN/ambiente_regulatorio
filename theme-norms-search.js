'use strict';
(() => {
  const form = document.querySelector('[data-theme-norms-search]');
  const body = document.querySelector('#tema-normas-body');
  if (!form || !body) return;
  const query = form.querySelector('input');
  const type = form.querySelector('#theme-norms-type');
  const competence = form.querySelector('#theme-norms-competence');
  const year = form.querySelector('#theme-norms-year');
  const clear = document.querySelector('[data-norms-clear]');
  const results = document.querySelector('[data-norms-results]');
  const empty = document.querySelector('[data-norms-empty]');
  const wrap = document.querySelector('#tema-normas');
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(\d)[.,](?=\d)/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();
  const controls = [];
function createMultiselect(select, labelId) {
  const choices = [...select.options].slice(1).map((item) => ({ value: item.value, label: item.textContent }));
  const wrap = document.createElement("div");
  wrap.className = "multiselect";

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "multiselect__toggle";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-labelledby", `${labelId} ${labelId}-value`);

  const text = document.createElement("span");
  text.className = "multiselect__text";
  text.id = `${labelId}-value`;
  const caret = document.createElement("span");
  caret.className = "multiselect__caret";
  caret.setAttribute("aria-hidden", "true");
  toggle.append(text, caret);

  const panel = document.createElement("div");
  panel.className = "multiselect__panel";
  panel.hidden = true;

  const allOption = document.createElement("label");
  allOption.className = "multiselect__option multiselect__option--all";
  const allBox = document.createElement("input");
  allBox.type = "checkbox";
  const allCaption = document.createElement("span");
  allCaption.textContent = "Todos";
  allOption.append(allBox, allCaption);
  panel.append(allOption);

  const boxes = choices.map(({ value, label }) => {
    const option = document.createElement("label");
    option.className = "multiselect__option";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = value;
    const caption = document.createElement("span");
    caption.textContent = label;
    option.append(box, caption);
    panel.append(option);
    return box;
  });

  wrap.append(toggle, panel);
  select.replaceWith(wrap);

  const control = {
    onChange: null,
    get: () => boxes.filter((box) => box.checked).map((box) => box.value),
    set(values) {
      const wanted = new Set(values);
      boxes.forEach((box) => { box.checked = wanted.has(box.value); });
      control.refresh();
    },
    clear: () => control.set([]),
    refresh() {
      const chosen = boxes.filter((box) => box.checked);
      allBox.checked = chosen.length === boxes.length && boxes.length > 0;
      allBox.indeterminate = chosen.length > 0 && chosen.length < boxes.length;
      text.textContent = chosen.length === 0 ? "Selecionar"
        : chosen.length === boxes.length ? "Todos"
        : chosen.length === 1 ? chosen[0].nextElementSibling.textContent
        : `${chosen.length} selecionados`;
      wrap.classList.toggle("is-filled", chosen.length > 0);
      toggle.setAttribute("aria-label", `${chosen.length} de ${boxes.length} selecionados`);
    },
    close() {
      if (panel.hidden) return;
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    },
  };

  toggle.addEventListener("click", () => {
    const shouldOpen = panel.hidden;
    controls.forEach(control => control.close());
    if (!shouldOpen) return;
    panel.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
  });

  panel.addEventListener("change", (event) => {
    if (event.target === allBox) {
      boxes.forEach((box) => { box.checked = allBox.checked; });
    }
    control.refresh();
    if (control.onChange) control.onChange();
  });

  wrap.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || panel.hidden) return;
    control.close();
    toggle.focus();
  });

  control.refresh();
  return control;
}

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
    [type, competence, year].forEach(select => {
      const label = select.parentElement;
      const field = document.createElement('div');
      field.className = 'theme-norms-search__field';
      const caption = document.createElement('span');
      caption.id = select.id + '-label';
      caption.textContent = label.firstChild.textContent;
      label.replaceWith(field);
      field.append(caption, select);
      controls.push(createMultiselect(select, caption.id));
    });
    function apply() {
      const terms = normalize(query.value).split(' ').filter(Boolean);
      const [types, competences, years] = controls.map(control => control.get());
      let visible = 0;
      entries.forEach(entry => {
        const matches = (!types.length || types.includes(entry.type)) && (!competences.length || competences.includes(entry.competence)) && (!years.length || years.includes(entry.year)) && terms.every(term => entry.text.includes(term));
        entry.row.hidden = !matches;
        if (matches) visible++;
      });
      results.textContent = `${visible} ${visible === 1 ? 'norma encontrada' : 'normas encontradas'} de ${entries.length}`;
      empty.hidden = visible !== 0;
      clear.disabled = !query.value && controls.every(control => !control.get().length);
      wrap.scrollTop = 0;
      wrap.dispatchEvent(new Event('scroll'));
    }
    form.addEventListener('submit', event => event.preventDefault());
    query.addEventListener('input', apply); controls.forEach(control => { control.onChange = apply; });
    clear.addEventListener('click', () => { query.value = ''; controls.forEach(control => { control.clear(); control.close(); }); apply(); query.focus(); });
    document.addEventListener('click', event => { if (!event.target.closest('.multiselect')) controls.forEach(control => control.close()); });
    form.hidden = false; results.parentElement.hidden = false; apply();
    return true;
  }
  if (!initialize()) {
    const observer = new MutationObserver(() => { if (initialize()) observer.disconnect(); });
    observer.observe(body, {childList:true});
  }
})();
