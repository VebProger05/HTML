(() => {
  'use strict';
  const root = document.documentElement;
  const get = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  const remember = (name, value) => {try {localStorage.setItem('polya-' + name, value)} catch {}};
  const theme = get('.theme');
  const syncTheme = () => {
    const night = root.dataset.theme === 'night';
    theme.title = night ? 'Светлая тема' : 'Тёмная тема';
    theme.setAttribute('aria-label', theme.title);
    get('meta[name=theme-color]').content = night ? '#121724' : '#fcfbf7';
  };
  syncTheme();
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'night' ? 'light' : 'night';
    remember('theme', root.dataset.theme);
    syncTheme();
  });
  all('[data-open]').forEach(button => button.addEventListener('click', () => {
    get('dialog[open]')?.close();
    document.getElementById(button.dataset.open).showModal();
  }));
  all('dialog').forEach(box => {
    box.querySelector('[data-close]').addEventListener('click',()=>box.close());
    box.addEventListener('click', event => {if (event.target === box) box.close()});
    box.querySelectorAll('a.item').forEach(a => a.addEventListener('click',()=>box.close()));
  });
  if (!get('.reading')) return;
  const bar = get('.progress');
  const update = () => {
    const end = get('.endmark').getBoundingClientRect().bottom + scrollY;
    const pos = Math.min(1, Math.max(0, scrollY / Math.max(1,end - innerHeight)));
    bar.style.transform = 'scaleX(' + pos + ')';
  };
  addEventListener('scroll', update, {passive:true});
  addEventListener('resize', update);
  addEventListener('load', update);
  document.fonts.ready.then(update);
  const setSize = size => {
    root.dataset.size = size;
    all('[data-size]').forEach(btn => {
      if (btn.tagName !== 'BUTTON') return;
      btn.setAttribute('aria-pressed', btn.dataset.size === size);
      btn.setAttribute('aria-label', {small:'Мелкий', normal:'Средний', large:'Крупный'}[btn.dataset.size] + ' шрифт');
    });
    update();
  };
  let size = 'normal';
  try {size = localStorage.getItem('polya-size')||size} catch {}
  setSize(size);
  all('button[data-size]').forEach(btn => btn.addEventListener('click', () => {
    setSize(btn.dataset.size);
    remember('size', btn.dataset.size);
  }));
  let timeout;
  all('.share').forEach(b=>b.addEventListener('click',async()=>{
    const url = location.href.split('#')[0];
    try {
      await navigator.clipboard.writeText(url);
      const note = get('.notice');
      note.textContent = 'Ссылка скопирована';
      note.classList.add('show');
      clearTimeout(timeout);
      timeout = setTimeout(()=>note.classList.remove('show'),2100);
    } catch { window.prompt('Скопируйте ссылку',url) }
  }));
  const tray = get('#tray');
  if (tray) {
    get('#bakery').hidden = false;
    const sales = [5,6,6,7,8,8,9,9,9,12];
    const count = () => {
      const n = Number(tray.value);
      const sold = sales.reduce((a,b)=>a+Math.min(n,b),0);
      const margin = 210*sold - n*sales.length*70;
      get('#pieces').textContent = n;
      get('#sold').textContent = sold;
      get('#lost').textContent = n*sales.length - sold;
      get('#earned').textContent = String(margin).replace(/(\d)(\d{3})$/,'$1 $2') + ' ₽';
    };
    tray.addEventListener('input', count);
    count();
  }
  if (get('#waves')) {
    get('#waves').hidden = false;
    const draw = f => {
      const delay = 2*Math.PI*f*.0001;
      const path = result => Array.from({length:281},(_,i) => {
        const angle = i*Math.PI/70;
        const height = Math.sin(angle) - (result ? Math.sin(angle-delay) : 0);
        return (i===0 ? 'M' : 'L') + i*2 + ' ' + (93-40*height).toFixed(2);
      }).join('');
      get('.plot .base').setAttribute('d', path(false));
      get('.plot .sum').setAttribute('d', path(true));
      get('#signal').textContent = f===100 ? 'Осталось около 6,3 % исходной амплитуды.' : 'Амплитуда стала вдвое больше исходной.';
      all('[data-f]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.f)===f));
    };
    all('[data-f]').forEach(b => b.addEventListener('click',()=>draw(Number(b.dataset.f))));
    draw(100);
  }
  update();
})();
