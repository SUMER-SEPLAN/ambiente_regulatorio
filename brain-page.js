"use strict";

(async () => {
  const count = document.querySelector("#brain-record-count");
  const introCopy = document.querySelector(".brain-workspace-intro__copy");
  const introTitle = introCopy?.querySelector("h1");
  const toggle = document.querySelector(".reference-header__toggle");
  const nav = document.querySelector("#site-navigation");
  const analysisTrigger = document.querySelector("#brain-analysis-trigger");
  const analysisPanel = document.querySelector("#brain-analysis");
  const analysisChart = document.querySelector("#brain-analysis-chart");
  const analysisPopup = document.querySelector("#brain-analysis-popup");
  const analysisClose = document.querySelector("#brain-analysis-close");
  const brainRoot = document.querySelector("#regulatory-brain");

  if (introCopy && introTitle) {
    const syncIntroMeasure = () => introCopy.style.setProperty("--intro-title-width", `${Math.ceil(introTitle.getBoundingClientRect().width)}px`);
    new ResizeObserver(syncIntroMeasure).observe(introTitle);
    document.fonts?.ready.then(syncIntroMeasure);
    syncIntroMeasure();
  }

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }));
  }

  try {
    const laws = await loadLaws("data/normas.csv?v=v004-rename");
    const identities = new Map();
    laws.forEach((law) => {
      const key = `${normalize(law.type)}|${normalize(law.number)}|${law.number === "-" ? normalize(law.name) : ""}`;
      if (!identities.has(key)) identities.set(key, new Set());
      identities.get(key).add(normalize(law.theme));
    });
    const sharedActs = [...identities.values()].filter((themes) => themes.size > 1).length;
    const uniqueLaws = identities.size;
    const consolidationInstruments = new Set(
      laws
        .filter((law) => isSectorInstrument(law))
        .map((law) => `${normalize(law.type)}|${normalize(law.number)}|${law.number === "-" ? normalize(law.name) : ""}`),
    ).size;
    const filters = [
      ["themes", `Acervo por tema · ${laws.length}`],
      ["shared", `Atos compartilhados · ${sharedActs}`],
      ["instruments", `Instrumentos setoriais · ${consolidationInstruments}`],
    ];
    const filterGroup = document.createElement("span");
    filterGroup.className = "brain-collection-filters";
    filterGroup.setAttribute("role", "group");
    filterGroup.setAttribute("aria-label", "Organizar o mapa por tipo de conteúdo");
    filters.forEach(([mode, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.brainCollection = mode;
      button.textContent = label;
      button.setAttribute("aria-pressed", "false");
      filterGroup.append(button);
    });
    count?.replaceChildren(filterGroup);

    const recordsByTheme = new Map();
    laws.forEach((law) => {
      if (!recordsByTheme.has(law.theme)) recordsByTheme.set(law.theme, []);
      recordsByTheme.get(law.theme).push(law);
    });
    const chartRows = [...recordsByTheme.entries()]
      .map(([theme, records]) => [theme, records.length])
      .sort((first, second) => second[1] - first[1] || first[0].localeCompare(second[0], "pt-BR"));
    const maximum = Math.max(...chartRows.map(([, total]) => total), 1);
    let pinnedAnalysisTheme = "";
    let dismissedAnalysisPopup = false;
    let popupTimer = 0;
    const hideAnalysisPopup = (force = false) => {
      window.clearTimeout(popupTimer);
      if (!analysisPopup || (pinnedAnalysisTheme && !force)) return;
      analysisPopup.hidden = true;
      const description = document.querySelector("#brain-analysis-law-tooltip");
      if (description) description.hidden = true;
    };
    const showAnalysisPopup = (theme, anchor, pin = false) => {
      if (!analysisPopup || (!pin && dismissedAnalysisPopup)) return;
      if (pin) dismissedAnalysisPopup = false;
      window.clearTimeout(popupTimer);
      if (pin) pinnedAnalysisTheme = pinnedAnalysisTheme === theme ? "" : theme;
      if (pin && !pinnedAnalysisTheme) {
        hideAnalysisPopup(true);
        return;
      }
      const previousDescription = document.querySelector("#brain-analysis-law-tooltip");
      if (previousDescription) previousDescription.hidden = true;
      const records = recordsByTheme.get(theme) || [];
      const heading = document.createElement("header");
      const title = document.createElement("strong");
      title.textContent = theme;
      const meta = document.createElement("span");
      meta.textContent = `${records.length} ${records.length === 1 ? "registro vinculado" : "registros vinculados"}`;
      heading.append(title, meta);
      const list = document.createElement("div");
      list.className = "brain-analysis-popup__list";
      const identify = law => law.number && law.number !== "-" ? `${law.type} ${law.number}` : law.name;
      const orderedRecords = [...records].sort((a, b) => {
        const first = identify(a), second = identify(b);
        return first.length - second.length || first.localeCompare(second, "pt-BR", {numeric:true});
      });
      orderedRecords.forEach((law) => {
        const link = document.createElement("a");
        link.href = law.url || "#";
        if (law.url) {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        }
        const identification = law.number && law.number !== "-" ? `${law.type} ${law.number}` : law.name;
        link.textContent = identification;
        // Fora do painel transformado: mantém tamanho e coordenadas da tela.
        let description = document.querySelector("#brain-analysis-law-tooltip");
        if (!description) {
          description = document.createElement("span");
          description.id = "brain-analysis-law-tooltip";
          description.className = "brain-analysis-law-tooltip";
          description.hidden = true;
          document.body.append(description);
        }
        const hideDescription = () => { description.hidden = true; };
        const showDescription = (event) => {
          description.textContent = law.name || identification;
          description.hidden = false;
          const bounds = link.getBoundingClientRect();
          const box = description.getBoundingClientRect();
          const x = Number.isFinite(event?.clientX) ? event.clientX : bounds.left;
          const y = Number.isFinite(event?.clientY) ? event.clientY : bounds.bottom;
          description.style.left = `${Math.max(8, Math.min(x + 12, window.innerWidth - box.width - 8))}px`;
          description.style.top = `${y + 18 + box.height <= window.innerHeight - 8 ? y + 18 : Math.max(8, y - box.height - 10)}px`;
        };
        link.addEventListener("pointerenter", showDescription);
        link.addEventListener("pointermove", showDescription);
        link.addEventListener("pointerleave", hideDescription);
        link.addEventListener("click", hideDescription);
        link.addEventListener("focus", showDescription);
        link.addEventListener("blur", hideDescription);
        list.addEventListener("scroll", hideDescription, { passive: true });
        list.append(link);
      });
      const close = document.createElement("button");
      close.type = "button";
      close.className = "brain-analysis-popup__close";
      close.setAttribute("aria-label", "Fechar lista de documentos");
      close.textContent = "×";
      close.addEventListener("click", () => {
        pinnedAnalysisTheme = "";
        dismissedAnalysisPopup = true;
        hideAnalysisPopup(true);
      });
      const scroller = document.createElement("div");
      scroller.className = "brain-analysis-popup__scroller";
      const scrollbar = document.createElement("input");
      scrollbar.type = "range";
      scrollbar.min = "0";
      scrollbar.max = "100";
      scrollbar.value = "0";
      scrollbar.className = "brain-analysis-popup__scrollbar";
      scrollbar.setAttribute("aria-label", "Rolar normas vinculadas");
      scrollbar.addEventListener("input", () => { list.scrollTop = Number(scrollbar.value) / 100 * (list.scrollHeight - list.clientHeight); });
      list.addEventListener("scroll", () => { scrollbar.value = String(100 * list.scrollTop / Math.max(1, list.scrollHeight - list.clientHeight)); });
      scroller.append(list, scrollbar);
      analysisPopup.replaceChildren(close, heading, scroller);
      analysisPopup.hidden = false;
      scrollbar.hidden = list.scrollHeight <= list.clientHeight;
      scroller.classList.toggle("has-scrollbar", !scrollbar.hidden);
      if (anchor && analysisPanel) {
        const panelBounds = analysisPanel.getBoundingClientRect();
        const anchorBounds = anchor.closest(".brain-analysis__column")?.getBoundingClientRect() || anchor.getBoundingClientRect();
        const popupBounds = analysisPopup.getBoundingClientRect();
        let left = anchorBounds.right - panelBounds.left + 10;
        if (left + popupBounds.width > panelBounds.width - 12) left = anchorBounds.left - panelBounds.left - popupBounds.width - 10;
        const top = Math.max(82, Math.min(anchorBounds.top - panelBounds.top + 16, panelBounds.height - popupBounds.height - 12));
        analysisPopup.style.left = `${Math.max(12, left)}px`;
        analysisPopup.style.top = `${top}px`;
      }
    };
    analysisChart?.replaceChildren(...chartRows.map(([theme, total], index) => {
      const column = document.createElement("div");
      column.className = "brain-analysis__column";
      column.style.setProperty("--bar-size", `${(total / maximum) * 100}%`);
      column.style.setProperty("--bar-order", index);
      const value = document.createElement("button");
      value.type = "button";
      value.className = "brain-analysis__value";
      value.textContent = total;
      value.setAttribute("aria-label", `${total} registros em ${theme}. Mostrar registros vinculados.`);
      value.addEventListener("mouseenter", () => showAnalysisPopup(theme, value));
      value.addEventListener("focus", () => showAnalysisPopup(theme, value));
      value.addEventListener("mouseleave", () => {
        if (!pinnedAnalysisTheme) popupTimer = window.setTimeout(() => hideAnalysisPopup(), 140);
      });
      value.addEventListener("blur", () => {
        if (!pinnedAnalysisTheme) popupTimer = window.setTimeout(() => hideAnalysisPopup(), 140);
      });
      value.addEventListener("click", () => showAnalysisPopup(theme, value, true));
      const track = document.createElement("button");
      track.type = "button";
      track.setAttribute("aria-label", `Barra de ${theme}: ${total} registros. Mostrar registros vinculados.`);
      track.addEventListener("click", () => showAnalysisPopup(theme, track, true));
      track.addEventListener("mouseenter", () => showAnalysisPopup(theme, track));
      track.addEventListener("focus", () => showAnalysisPopup(theme, track));
      track.addEventListener("mouseleave", () => { if (!pinnedAnalysisTheme) popupTimer = window.setTimeout(() => hideAnalysisPopup(), 140); });
      track.addEventListener("blur", () => { if (!pinnedAnalysisTheme) popupTimer = window.setTimeout(() => hideAnalysisPopup(), 140); });
      track.className = "brain-analysis__track";
      track.append(document.createElement("i"));
      const label = document.createElement("span");
      label.className = "brain-analysis__label";
      label.textContent = theme;
      column.append(value, track, label);
      return column;
    }));
    analysisChart?.addEventListener("mouseleave", () => { dismissedAnalysisPopup = false; });
    analysisPopup?.addEventListener("mouseenter", () => window.clearTimeout(popupTimer));
    analysisPopup?.addEventListener("mouseleave", () => {
      if (!pinnedAnalysisTheme) hideAnalysisPopup();
    });

    const setAnalysisOpen = (open) => {
      if (!analysisPanel || !brainRoot || !analysisTrigger) return;
      analysisPanel.hidden = !open;
      brainRoot.classList.toggle("is-analysis-open", open);
      analysisTrigger.setAttribute("aria-pressed", String(open));
      if (!open) {
        pinnedAnalysisTheme = "";
        hideAnalysisPopup(true);
      }
      if (open) {
        window.__regulatoryBrain?.setCollectionView("");
        filterGroup.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", "false"));
        document.querySelector("#mapa")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    analysisTrigger?.addEventListener("click", () => setAnalysisOpen(true));
    analysisClose?.addEventListener("click", () => setAnalysisOpen(false));
    document.querySelector("#brain-overview-trigger")?.addEventListener("click", () => {
      setAnalysisOpen(false);
      window.__regulatoryBrain?.resetView();
    });

    window.initRegulatoryBrain({ laws, themes: THEMES });
    document.querySelector("#regulatory-brain")?.addEventListener("braincollectionchange", (event) => {
      const mode = event.detail?.mode || "";
      filterGroup.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", String(item.dataset.brainCollection === mode)));
    });
    filterGroup.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-brain-collection]");
      if (!button || !window.__regulatoryBrain?.setCollectionView(button.dataset.brainCollection)) return;
      setAnalysisOpen(false);
      filterGroup.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      document.querySelector("#mapa")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  } catch (error) {
    if (count) count.textContent = "Não foi possível carregar as conexões do acervo.";
    console.error(error);
  }
})();
