"use strict";
(() => {
  const section = document.querySelector('.licensing-orbit-section');
  if (!section) return;
  const triggers = [...section.querySelectorAll('[data-license-topic]')];
  const details = [...section.querySelectorAll('[data-license-detail]')];
  const symbols = [...section.querySelectorAll('[data-license-symbol]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pinned = null, timer = 0, closeTimer = 0, active = false, demonstrating = false, current = '0';
  const show = (topic, fixed = false) => {
    current = String(topic);
    triggers.forEach(el => {
      el.classList.toggle('is-active', el.dataset.licenseTopic === current);
      el.setAttribute('aria-pressed', String(fixed && el.dataset.licenseTopic === current));
    });
    details.forEach(el => { el.hidden = el.dataset.licenseDetail !== current; });
    symbols.forEach(el => { el.toggleAttribute('hidden', el.dataset.licenseSymbol !== current); });
    section.classList.toggle('is-pinned', fixed);
    const panel = section.querySelector('.licensing-orbit__panel');
    panel.getAnimations().forEach(animation => animation.cancel());
    if (!reduced.matches) panel.animate([{opacity:.15,transform:'translateY(14px) scale(.975)'},{opacity:1,transform:'none'}], {duration:360,easing:'cubic-bezier(.2,.78,.24,1)'});
  };
  const stop = () => { clearTimeout(timer); demonstrating = false; };
  const reset = () => { pinned = null; show('0'); };
  const demo = () => {
    stop(); if (reduced.matches || pinned !== null) return;
    demonstrating = true; let index = 0;
    const advance = () => { if (!active || pinned !== null) return stop(); show(index); index = (index + 1) % 6; timer = setTimeout(advance,940); };
    advance();
  };
  triggers.forEach(el => {
    el.addEventListener('pointerenter', event => {
      clearTimeout(closeTimer);
      if (event.pointerType !== 'touch' && !demonstrating && pinned === null) show(el.dataset.licenseTopic);
    });
    el.addEventListener('focus', () => { if (!demonstrating && pinned === null) show(el.dataset.licenseTopic); });
    el.addEventListener('click', () => {
      stop(); clearTimeout(closeTimer);
      if (pinned === el.dataset.licenseTopic) return reset();
      pinned = el.dataset.licenseTopic; show(pinned,true);
    });
    if (el.tagName.toLowerCase() === 'g') el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.dispatchEvent(new MouseEvent('click')); }
    });
  });
  section.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  section.addEventListener('pointerleave', () => { if (!demonstrating && pinned === null) closeTimer = setTimeout(reset,170); });
  section.querySelector('.licensing-orbit__panel').addEventListener('click', () => { if (demonstrating) { stop(); pinned = current; show(current,true); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && section.contains(document.activeElement)) { stop(); reset(); } });
  show('0');
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    entries.forEach(entry => { const next = entry.isIntersecting; if (next && !active) { active = true; demo(); } else if (!next) { active = false; stop(); } });
  },{threshold:.35}).observe(section.querySelector('.licensing-orbit__chart'));
})();
