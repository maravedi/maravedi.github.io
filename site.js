// The site reads fine without this file. It adds the light and dark switch, and one surprise.
// It runs in <head>, before anything is drawn, so a remembered choice never flashes.
(() => {
  const root = document.documentElement;
  const base = document.currentScript.src.replace(/[^/]*$/, '');
  const read = (store, key) => { try { return window[store].getItem(key); } catch { return null; } };
  const keep = (store, key, value) => { try { value === null ? window[store].removeItem(key) : window[store].setItem(key, value); } catch { /* works for this page only */ } };
  root.classList.add('js');

  // Light and dark: the device's setting, until the visitor picks.
  const picked = read('localStorage', 'mode');
  if (picked === 'light' || picked === 'dark') root.dataset.mode = picked;
  const swapMode = () => {
    const now = root.dataset.mode || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    root.dataset.mode = now === 'light' ? 'dark' : 'light';
    keep('localStorage', 'mode', root.dataset.mode);
  };

  // The rink. Its files are fetched only when someone finds it, and it lasts for this visit.
  let sheet = null;
  const fetchRink = () => sheet ??= new Promise((ok, no) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = base + 'rink/rink.css';
    link.onload = ok; link.onerror = () => { link.remove(); sheet = null; no(); };
    document.head.append(link);
  });
  const wear = on => { root.classList.toggle('rink', on); root.classList.toggle('field', !on); };
  const drawn = x => x.getClientRects().length > 0;
  const hold = (change, mark) => {                   // keep the reader's place while the page changes shape
    mark ||= [...document.querySelectorAll('h1,h2,h3,main p,main pre,main strong')].find(x => drawn(x) && x.getBoundingClientRect().top >= 0);
    const before = mark?.getBoundingClientRect().top;
    change();
    if (mark && drawn(mark)) scrollBy({ top: mark.getBoundingClientRect().top - before, behavior: 'instant' });
  };
  const say = text => {
    let box = document.getElementById('said');
    if (!box) { box = document.createElement('p'); box.id = 'said'; box.className = 'sr'; box.setAttribute('role', 'status'); document.body.append(box); }
    box.textContent = text;
  };
  const marks = on => {
    document.querySelectorAll('.egg').forEach(x => x.setAttribute('aria-pressed', on));
    document.querySelector('.puck')?.remove();
    if (!on) return;
    const puck = document.createElement('button');
    puck.type = 'button'; puck.className = 'puck'; puck.textContent = 'Leave the rink'; puck.onclick = leave;
    document.body.prepend(puck);
    return puck;
  };
  const enter = word => fetchRink().then(() => {
    keep('sessionStorage', 'rink', '1');
    hold(() => wear(true), word);
    marks(true).classList.add('new');
    say('The page is now an ice rink. Leave the rink to go back.');
  }, () => { /* the files didn't come: stay as we were */ });
  const leave = () => {
    keep('sessionStorage', 'rink', null);
    hold(() => wear(false));
    marks(false);
    say('Back to the usual page.');
    const spots = [...document.querySelectorAll('.egg,.mode')].filter(drawn);
    (spots.find(x => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }) || spots[0])?.focus({ preventScroll: true });
  };

  let ready = () => {};
  const loaded = new Promise(done => { ready = done; });
  if (read('sessionStorage', 'rink')) {
    const show = () => root.classList.remove('wait');
    root.classList.add('wait'); setTimeout(show, 2000);
    fetchRink().then(() => { wear(true); show(); loaded.then(() => marks(true)); }, show);
  }
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.mode').forEach(x => { x.onclick = swapMode; });
    document.querySelectorAll('span[data-egg]').forEach(x => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'egg'; b.textContent = x.textContent; b.setAttribute('aria-pressed', 'false');
      b.onclick = () => root.classList.contains('rink') ? leave() : enter(b);
      x.replaceWith(b);
    });
    ready();
  });
  // A page brought back by the Back button catches up with what changed since.
  addEventListener('pageshow', event => {
    if (!event.persisted) return;
    const mode = read('localStorage', 'mode'); if (mode) root.dataset.mode = mode;
    const on = !!read('sessionStorage', 'rink');
    if (on !== root.classList.contains('rink')) on ? fetchRink().then(() => { wear(true); marks(true); }, () => {}) : (wear(false), marks(false));
  });
})();
