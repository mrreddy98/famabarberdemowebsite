'use strict';

const SHOP = {
  name: 'Fama Barber Shop',
  address: '500 N Bell Ave #109, Denton, TX 76209',
  timeZone: 'America/Chicago',
  opens: 9,
  closes: 20,
};

const $ = (selector) => document.querySelector(selector);
const pad = (number) => String(number).padStart(2, '0');

/* Storage can be blocked, for example in private windows. */
const store = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* The page still works, it just will not remember. */
    }
  },
};

/* Current date and time at the shop, whatever the visitor's time zone. */
function shopNow() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: SHOP.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value])
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

const isSunday = (date) => new Date(`${date}T12:00:00Z`).getUTCDay() === 0;

/* Opening status */
function showOpenStatus() {
  const now = shopNow();
  const hour = Number(now.time.slice(0, 2));
  const open = !isSunday(now.date) && hour >= SHOP.opens && hour < SHOP.closes;
  $('#open-status').textContent = open ? 'Open now until 8 PM' : 'Closed now';
}

/* Mobile menu */
const menuButton = $('#menu-button');
const nav = $('#site-nav');

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
}

menuButton.addEventListener('click', () => {
  setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
});
nav.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    menuButton.focus();
  }
});

/* Style advice */
const ADVICE = {
  round: 'Try a layered undercut. Height on top makes the face look longer.',
  oval: 'Most cuts suit you. A fade is a good place to start.',
  square: 'Go for a textured crop with volume on top.',
  heart: 'Ask for a side-swept fringe with light layering.',
};

$('#face-shapes').addEventListener('change', (event) => {
  $('#style-advice').textContent = ADVICE[event.target.value];
});

/* Booking */
const bookingForm = $('#booking-form');
const field = (name) => bookingForm.elements[name];

for (let hour = SHOP.opens; hour < SHOP.closes; hour += 1) {
  for (const minute of [0, 30]) {
    const label = `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
    field('time').add(new Option(label, `${pad(hour)}:${pad(minute)}`));
  }
}
field('date').min = shopNow().date;

function checkBooking() {
  const digits = field('phone').value.replace(/\D/g, '');
  const now = shopNow();
  const date = field('date').value;

  field('name').setCustomValidity(field('name').value.trim() ? '' : 'Enter your name.');
  field('phone').setCustomValidity(
    digits.length >= 10 && digits.length <= 15 ? '' : 'Enter a phone number with 10 to 15 digits.'
  );

  let dateError = '';
  if (!date) dateError = 'Choose a date.';
  else if (date < now.date) dateError = 'Choose today or a later date.';
  else if (isSunday(date)) dateError = 'The shop is closed on Sundays. Choose another day.';
  field('date').setCustomValidity(dateError);

  const time = field('time').value;
  field('time').setCustomValidity(
    time && date === now.date && time <= now.time ? 'That time has passed. Choose a later one.' : ''
  );
}

/* Calendar file, with an alarm when the visitor asks for a reminder. */
function calendarFile({ service, date, time, reminder }) {
  const compact = (text) => text.replace(/[-:]/g, '');
  const escapeText = (text) => text.replace(/([\\,;])/g, '\\$1');
  const [hour, minute] = time.split(':').map(Number);
  const end = minute === 30 ? `${pad(hour + 1)}:00` : `${pad(hour)}:30`;
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const alarm = reminder
    ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(service)}`, `TRIGGER:-${reminder}`, 'END:VALARM']
    : [];
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Fama Barber Shop//Demo//EN',
    'BEGIN:VTIMEZONE',
    `TZID:${SHOP.timeZone}`,
    'BEGIN:DAYLIGHT',
    'TZOFFSETFROM:-0600',
    'TZOFFSETTO:-0500',
    'DTSTART:20070311T020000',
    'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
    'END:DAYLIGHT',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:-0500',
    'TZOFFSETTO:-0600',
    'DTSTART:20071104T020000',
    'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${stamp}@fama-demo`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${SHOP.timeZone}:${compact(date)}T${compact(time)}00`,
    `DTEND;TZID=${SHOP.timeZone}:${compact(date)}T${compact(end)}00`,
    `SUMMARY:${escapeText(`${service} at ${SHOP.name}`)}`,
    `LOCATION:${escapeText(SHOP.address)}`,
    ...alarm,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

let calendarUrl;

bookingForm.addEventListener('input', checkBooking);
$('#booking-submit').addEventListener('click', checkBooking);
bookingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const booking = Object.fromEntries(new FormData(bookingForm));
  const day = new Date(`${booking.date}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const timeLabel = field('time').selectedOptions[0].text;

  $('#booking-summary').textContent = `${booking.name.trim()}, your demo booking is ${booking.service.toLowerCase()} on ${day} at ${timeLabel}.`;
  if (calendarUrl) URL.revokeObjectURL(calendarUrl);
  calendarUrl = URL.createObjectURL(new Blob([calendarFile(booking)], { type: 'text/calendar' }));
  $('#calendar-link').href = calendarUrl;
  $('#booking-result').hidden = false;
  $('#booking-result').focus();
});

/* Choosing a plan fills in the booking form. */
document.querySelectorAll('[data-plan]').forEach((button) => {
  button.addEventListener('click', () => {
    field('service').value = button.dataset.plan;
    $('#book').scrollIntoView();
    field('name').focus({ preventScroll: true });
  });
});

/* Cart */
const cartDialog = $('#cart');
const money = (cents) => `$${(cents / 100).toFixed(2)}`;
const catalogue = new Map(
  [...document.querySelectorAll('[data-product]')].map((button) => [
    button.dataset.product,
    { name: button.dataset.name, cents: Number(button.dataset.cents) },
  ])
);
let cart = Object.fromEntries(
  Object.entries(store.get('fama-cart', {})).filter(
    ([id, quantity]) => catalogue.has(id) && Number.isInteger(quantity) && quantity > 0
  )
);

function renderCart() {
  const entries = Object.entries(cart);
  $('#cart-count').textContent = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
  $('#cart-empty').hidden = entries.length > 0;
  $('#cart-summary').hidden = entries.length === 0;
  $('#cart-total').textContent = money(
    entries.reduce((sum, [id, quantity]) => sum + catalogue.get(id).cents * quantity, 0)
  );
  $('#cart-items').replaceChildren(
    ...entries.map(([id, quantity]) => {
      const { name, cents } = catalogue.get(id);
      const item = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = name;
      const controls = document.createElement('span');
      controls.className = 'quantity';
      const count = document.createElement('span');
      count.textContent = quantity;
      const step = (change, text, action) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = text;
        button.setAttribute('aria-label', `${action} ${name}`);
        button.addEventListener('click', () => {
          changeCart(id, change);
          const next = $(`#cart-items [aria-label="${action} ${name}"]`) || $('#cart-close');
          next.focus();
        });
        return button;
      };
      controls.append(step(-1, '−', 'Remove one'), count, step(1, '+', 'Add one'));
      const price = document.createElement('span');
      price.className = 'line-price';
      price.textContent = money(cents * quantity);
      item.append(label, controls, price);
      return item;
    })
  );
}

function changeCart(id, change) {
  const quantity = (cart[id] || 0) + change;
  if (quantity > 0) cart[id] = quantity;
  else delete cart[id];
  store.set('fama-cart', cart);
  renderCart();
}

document.querySelectorAll('[data-product]').forEach((button) => {
  let resetTimer;
  button.addEventListener('click', () => {
    changeCart(button.dataset.product, 1);
    $('#cart-status').textContent = `${button.dataset.name} added to cart.`;
    button.textContent = 'Added';
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      button.textContent = 'Add to cart';
    }, 1500);
  });
});
$('#cart-open').addEventListener('click', () => {
  setMenu(false);
  cartDialog.showModal();
});
$('#cart-close').addEventListener('click', () => cartDialog.close());
cartDialog.addEventListener('click', (event) => {
  if (event.target === cartDialog) cartDialog.close();
});

/* Reviews are kept in this browser only. textContent keeps typed HTML as plain text. */
const reviewForm = $('#review-form');
const savedReviews = store.get('fama-reviews', []);
const reviews = Array.isArray(savedReviews) ? savedReviews : [];

function renderReviews() {
  $('#review-empty').hidden = reviews.length > 0;
  $('#review-list').replaceChildren(
    ...reviews.map(({ name, rating, text }) => {
      const item = document.createElement('li');
      const stars = document.createElement('p');
      stars.className = 'stars';
      stars.setAttribute('role', 'img');
      stars.setAttribute('aria-label', `${rating} out of 5 stars`);
      stars.textContent = '★'.repeat(rating) + '☆'.repeat(5 - rating);
      const body = document.createElement('p');
      body.textContent = text;
      const author = document.createElement('p');
      author.className = 'author';
      author.textContent = name;
      item.append(stars, body, author);
      return item;
    })
  );
}

reviewForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(reviewForm);
  const name = data.get('reviewer').trim();
  const text = data.get('review').trim();
  if (!name || !text) {
    $('#review-status').textContent = 'Enter your name and a review.';
    return;
  }
  reviews.unshift({ name, text, rating: Number(data.get('rating')) });
  store.set('fama-reviews', reviews);
  renderReviews();
  reviewForm.reset();
  $('#review-status').textContent = 'Review added.';
});

/* Referral code */
$('#copy-code').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('#referral-code').textContent);
    $('#copy-status').textContent = 'Code copied.';
  } catch {
    $('#copy-status').textContent = 'Copying was blocked. Select the code and copy it yourself.';
  }
});

showOpenStatus();
setInterval(showOpenStatus, 60000);
renderCart();
renderReviews();
$('#year').textContent = shopNow().date.slice(0, 4);
