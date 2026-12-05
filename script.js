const spots = ['computer', 'phone', 'dog', 'books', 'painting', 'window', 'plant', 'mug', 'bug'];
const hero = document.querySelector('.hero');
const room = document.querySelector('.room');
const scrollEl = document.querySelector('[data-room-scroll]');
const header = document.querySelector('.site-header');
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const noHover = window.matchMedia && !window.matchMedia('(hover: hover)').matches;

let timer = null;
let index = -1;
let roomVisible = true;

function setActive(key) {
  if (!room) return;
  if (key) room.dataset.active = key;
  else delete room.dataset.active;
}

// The room keeps a minimum size, so on narrow screens it is wider than the
// viewport and pans sideways inside its scroller.
function canPan() {
  return !!scrollEl && scrollEl.scrollWidth > scrollEl.clientWidth + 4;
}

function centreLeft() {
  return (scrollEl.scrollWidth - scrollEl.clientWidth) / 2;
}

function hasPanned() {
  return !!hero && hero.classList.contains('has-panned');
}

function centre() {
  const apply = () => {
    if (!scrollEl || hasPanned()) return;
    if (canPan()) scrollEl.scrollLeft = centreLeft();
    if (hero) hero.classList.toggle('is-pannable', canPan());
  };
  apply();
  requestAnimationFrame(() => {
    apply();
    requestAnimationFrame(apply);
  });
  setTimeout(apply, 260);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(apply);
}

// The box around an object together with its caption, in viewport coordinates.
// Objects that the current layout leaves out (phones show half the room) have none.
function extent(key) {
  if (!scrollEl) return null;
  const spot = scrollEl.querySelector('[data-spot="' + key + '"]');
  if (!spot || !spot.getClientRects().length) return null;
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  scrollEl.querySelectorAll('[data-spot="' + key + '"], .hint[data-for="' + key + '"]').forEach((el) => {
    const r = el.getBoundingClientRect();
    box.left = Math.min(box.left, r.left);
    box.right = Math.max(box.right, r.right);
    box.top = Math.min(box.top, r.top);
    box.bottom = Math.max(box.bottom, r.bottom);
  });
  return box.left === Infinity ? null : box;
}

// The same box horizontally, in the scroller's own coordinates.
function bounds(key) {
  const box = extent(key);
  if (!box) return null;
  const offset = scrollEl.scrollLeft - scrollEl.getBoundingClientRect().left;
  return { left: box.left + offset, right: box.right + offset };
}

// True when most of an object and its caption is on screen, both across the
// room (it may be panned) and down the page (it may be scrolled).
function inView(key) {
  const box = extent(key);
  if (!box) return false;
  const view = scrollEl.getBoundingClientRect();
  const across = Math.min(box.right, view.right, window.innerWidth) - Math.max(box.left, view.left, 0);
  const down = Math.min(box.bottom, view.bottom, window.innerHeight) - Math.max(box.top, view.top, 0);
  return across >= (box.right - box.left) * 0.8 && down >= (box.bottom - box.top) * 0.8;
}

// Pans just far enough to bring an object and its caption fully on screen.
function reveal(key) {
  if (!canPan()) return;
  const b = bounds(key);
  if (!b) return;
  const pad = 12;
  const width = scrollEl.clientWidth;
  const current = scrollEl.scrollLeft;
  let left = current;
  if (b.right - b.left > width - pad * 2) left = (b.left + b.right - width) / 2;
  else if (b.left < current + pad) left = b.left - pad;
  else if (b.right > current + width - pad) left = b.right - width + pad;
  if (Math.abs(left - current) < 1) return;
  scrollEl.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? 'auto' : 'smooth' });
}

// On touch screens the captions cycle on their own. Only objects that are on
// screen take part, so the room never moves unless the visitor pans it.
function tick() {
  if (!roomVisible) return;
  for (let step = 1; step <= spots.length; step += 1) {
    const next = (index + step + spots.length) % spots.length;
    if (inView(spots[next])) {
      index = next;
      setActive(spots[next]);
      reveal(spots[next]);
      return;
    }
  }
  setActive(null);
}

function startCycle() {
  tick();
  timer = setInterval(tick, 3400);
}

function setSpot(key) {
  clearInterval(timer);
  timer = null;
  setActive(key);
  reveal(key);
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

// When the room is panned or the page is scrolled, keep the caption on an
// object that is still on screen instead of waiting for the next tick. If the
// visitor had tapped an object and it has since left the screen, the cycle
// picks up again.
let settle = null;
function viewChanged() {
  if (!noHover || !room) return;
  clearTimeout(settle);
  settle = setTimeout(() => {
    const active = room.dataset.active;
    if (active && inView(active)) return;
    if (timer) tick();
    else if (active) startCycle();
  }, 160);
}

if (scrollEl && hero) {
  scrollEl.addEventListener('scroll', () => {
    if (canPan() && Math.abs(scrollEl.scrollLeft - centreLeft()) > 48) hero.classList.add('has-panned');
    viewChanged();
  }, { passive: true });
}

// Mobile browsers fire resize when the address bar hides, so only re-centre
// when the width really changes.
let lastWidth = window.innerWidth;
window.addEventListener('resize', () => {
  if (window.innerWidth === lastWidth) return;
  lastWidth = window.innerWidth;
  if (hero) hero.classList.remove('has-panned');
  centre();
});

window.addEventListener('scroll', () => {
  updateHeader();
  viewChanged();
}, { passive: true });
updateHeader();
centre();

// Pause the room's animations and caption cycle while it is scrolled out of view.
if (scrollEl && room && 'IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    roomVisible = entries[0].isIntersecting;
    room.classList.toggle('is-paused', !roomVisible);
  }).observe(scrollEl);
}

// Starts after the room has settled in its centred position.
if (noHover) setTimeout(startCycle, 600);

// The address is stored encoded so it is not sitting in the markup as plain text.
function decodeEmail(encoded) {
  const key = parseInt(encoded.slice(0, 2), 16);
  let email = '';
  for (let n = 2; n < encoded.length; n += 2) {
    email += String.fromCharCode(parseInt(encoded.slice(n, n + 2), 16) ^ key);
  }
  return email;
}

document.querySelectorAll('a[data-email]').forEach((link) => {
  link.href = 'mailto:' + decodeEmail(link.dataset.email);
});
