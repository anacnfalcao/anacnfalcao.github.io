const spots = ['computer', 'phone', 'dog', 'books', 'painting', 'window', 'plant', 'mug', 'bug'];
const hero = document.querySelector('.hero');
const room = document.querySelector('.room');
const scrollEl = document.querySelector('[data-room-scroll]');
const header = document.querySelector('.site-header');
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

// Horizontal extent of an object together with its caption, in the scroller's
// own coordinates.
function bounds(key) {
  if (!scrollEl) return null;
  let left = Infinity;
  let right = -Infinity;
  scrollEl.querySelectorAll('[data-spot="' + key + '"], .hint[data-for="' + key + '"]').forEach((el) => {
    const r = el.getBoundingClientRect();
    left = Math.min(left, r.left);
    right = Math.max(right, r.right);
  });
  if (left === Infinity) return null;
  const offset = scrollEl.scrollLeft - scrollEl.getBoundingClientRect().left;
  return { left: left + offset, right: right + offset };
}

function inView(key) {
  if (!canPan()) return true;
  const b = bounds(key);
  if (!b) return false;
  const viewLeft = scrollEl.scrollLeft;
  const viewRight = viewLeft + scrollEl.clientWidth;
  const shown = Math.min(b.right, viewRight) - Math.max(b.left, viewLeft);
  return shown >= (b.right - b.left) * 0.8;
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

// Once the visitor pans the room, drop the swipe hint and, if the captioned
// object has left the screen, move the cycle on without waiting for the next tick.
let settle = null;
if (scrollEl && hero) {
  scrollEl.addEventListener('scroll', () => {
    if (canPan() && Math.abs(scrollEl.scrollLeft - centreLeft()) > 48) hero.classList.add('has-panned');
    if (!timer) return;
    clearTimeout(settle);
    settle = setTimeout(() => {
      const active = room && room.dataset.active;
      if (timer && active && !inView(active)) tick();
    }, 160);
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

window.addEventListener('scroll', updateHeader, { passive: true });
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
const noHover = window.matchMedia && !window.matchMedia('(hover: hover)').matches;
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
