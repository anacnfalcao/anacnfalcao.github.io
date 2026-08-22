const spots = ['computer', 'phone', 'dog', 'books', 'painting', 'window', 'plant', 'mug', 'bug'];
const room = document.querySelector('.room');
const scrollEl = document.querySelector('[data-room-scroll]');
const header = document.querySelector('.site-header');

let timer = null;

function setActive(key) {
  if (!room) return;
  if (key) room.dataset.active = key;
  else delete room.dataset.active;
}

function centre() {
  const apply = () => {
    if (!scrollEl) return;
    const over = scrollEl.scrollWidth - scrollEl.clientWidth;
    if (over > 0) scrollEl.scrollLeft = over / 2;
  };
  requestAnimationFrame(() => {
    apply();
    requestAnimationFrame(apply);
  });
  setTimeout(apply, 260);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(apply);
}

function follow(key) {
  if (window.innerWidth < 760) return;
  if (!scrollEl || scrollEl.scrollWidth <= scrollEl.clientWidth + 4) return;
  const el = scrollEl.querySelector('[data-spot="' + key + '"]');
  if (!el) return;
  const r = el.getBoundingClientRect();
  const w = scrollEl.getBoundingClientRect();
  const delta = (r.left + r.width / 2) - (w.left + w.width / 2);
  scrollEl.scrollTo({ left: Math.max(0, scrollEl.scrollLeft + delta), behavior: 'smooth' });
}

function startCycle() {
  const ms = 3400;
  let i = 0;
  setActive(spots[0]);
  follow(spots[0]);
  timer = setInterval(() => {
    i = (i + 1) % spots.length;
    setActive(spots[i]);
    follow(spots[i]);
  }, ms);
}

function setSpot(key) {
  clearInterval(timer);
  timer = null;
  setActive(key);
  follow(key);
}

document.querySelectorAll('[data-spot]').forEach((el) => {
  const key = el.dataset.spot;
  el.addEventListener('mouseenter', () => setSpot(key));
  el.addEventListener('focus', () => setSpot(key));
  el.addEventListener('click', () => setSpot(key));
  el.addEventListener('mouseleave', () => {
    if (!timer) setActive(null);
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSpot(key);
    }
  });
});

function updateHeader() {
  if (header) header.classList.toggle('is-on', window.scrollY > 76);
}

window.addEventListener('scroll', updateHeader, { passive: true });
window.addEventListener('resize', centre);
updateHeader();
centre();

const noHover = window.matchMedia && !window.matchMedia('(hover: hover)').matches;
if (noHover) startCycle();

function decodeCfEmail(cf) {
  const key = parseInt(cf.slice(0, 2), 16);
  let email = '';
  for (let n = 2; n < cf.length; n += 2) {
    email += String.fromCharCode(parseInt(cf.slice(n, n + 2), 16) ^ key);
  }
  return email;
}

document.querySelectorAll('a[href*="email-protection"]').forEach((link) => {
  const href = link.getAttribute('href') || '';
  const hash = href.split('#')[1];
  if (!hash) return;
  requestAnimationFrame(() => {
    if (!link.getAttribute('href').includes('email-protection')) return;
    link.href = 'mailto:' + decodeCfEmail(hash);
  });
});
