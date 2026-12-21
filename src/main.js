import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { dishes, regions } from './menu.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const section = document.querySelector('.desserts');
const stage = document.querySelector('#table-stage');
const linen = stage.querySelector('.linen');
const plates = document.querySelector('#plates');
const ingredientLayer = document.querySelector('#ingredients');
const regionPicker = document.querySelector('#region');
const dishPicker = document.querySelector('#dish-picker');
const name = document.querySelector('#dish-name');
const description = document.querySelector('#dish-description');
const price = document.querySelector('#dish-price');
const counter = document.querySelector('#count');
const counterFill = document.querySelector('#counter-fill');
const controls = document.querySelector('#wheel-controls');
const explore = document.querySelector('#explore');
const detailPanel = document.querySelector('#detail');
const detailText = document.querySelector('#detail-text');
const detailIngredients = document.querySelector('#detail-ingredients');
const close = document.querySelector('#close-detail');
const staticMenu = document.querySelector('#static-menu');
const staticDishes = document.querySelector('#static-dishes');
const menuSource = document.querySelector('#official-menu');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const smallScreen = matchMedia('(max-width: 760px)');
const euros = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });
const fullTurn = Math.PI * 2;
const state = { turn: 0, detail: 0 };
const scrollPlayhead = { progress: 0 };
const mountedPlates = new Map();

let catalog = [];
let geometry;
let displayedDish;
let exploring = false;
let drag;
let suppressClickUntil = 0;
let turnTween;
let detailTween;
let destination;
let scrollTrigger;
let scrollTween;
let lastProgress = 0;
let refreshing = false;

const dishName = (dish) => dish.title.join(' ');
const plateURL = (dish) => `/assets/desserts/${dish.id}.webp`;
const indexFor = (slot) => ((slot % catalog.length) + catalog.length) % catalog.length;
const angleStep = () => fullTurn / catalog.length;
const activeSlot = () => Math.round(state.turn);
const selectedDish = () => catalog[indexFor(activeSlot())];

function polar(angle, orbit = geometry.radius) {
  return {
    x: geometry.cx + orbit * Math.cos(angle),
    y: geometry.cy + orbit * Math.sin(angle),
  };
}

function measure() {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  if (width === 0 || height === 0) return;

  const mobile = smallScreen.matches;
  const cx = width * (mobile ? 1.23 : 1.02);
  const cy = height * (mobile ? 1.19 : 1.28);
  const x = width * (mobile ? .53 : .65);
  const y = height * (mobile ? .72 : .53);
  const radius = Math.hypot(x - cx, y - cy);
  const plate = mobile ? Math.min(width * .48, height * .295, 248) : Math.min(width * .235, height * .405, 375);

  geometry = { cx, cy, radius, plate, base: Math.atan2(y - cy, x - cx), mobile };
  stage.style.setProperty('--table-x', `${cx}px`);
  stage.style.setProperty('--table-y', `${cy}px`);
  stage.style.setProperty('--table-size', `${2 * (radius + plate * .7)}px`);
  stage.style.setProperty('--plate-size', `${plate}px`);
  render();
}

function mountPlate(slot) {
  const dish = catalog[indexFor(slot)];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'plate';
  button.dataset.slot = slot;
  button.tabIndex = -1;
  button.setAttribute('aria-label', dishName(dish));

  const image = new Image();
  image.src = plateURL(dish);
  image.alt = '';
  image.decoding = 'async';
  image.draggable = false;
  button.append(image);
  plates.append(button);
  mountedPlates.set(slot, button);
  return button;
}

function setPosition(element, point, scale = 1) {
  element.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%) scale(${scale})`;
}

function renderTable(active) {
  const spacing = angleStep();
  const rotation = -state.turn * spacing;
  const focal = geometry.base;
  const detail = state.detail;
  const pivot = polar(focal, geometry.radius * .62);
  const napkin = polar(focal + .53 + rotation, geometry.radius * .63);
  const spoon = polar(focal + .1 + rotation, geometry.radius * .84);

  linen.style.transform = `rotate(${rotation}rad) scale(1.03)`;
  stage.style.setProperty('--napkin-x', `${napkin.x}px`);
  stage.style.setProperty('--napkin-y', `${napkin.y}px`);
  stage.style.setProperty('--spoon-x', `${spoon.x}px`);
  stage.style.setProperty('--spoon-y', `${spoon.y}px`);

  for (const [slot, button] of mountedPlates) {
    if (Math.abs(slot - active) > 2) {
      button.remove();
      mountedPlates.delete(slot);
    }
  }

  for (let slot = active - 2; slot <= active + 2; slot++) {
    const button = mountedPlates.get(slot) ?? mountPlate(slot);
    const distance = Math.abs(slot - state.turn);
    const emphasis = Math.max(0, 1 - distance);
    const current = slot === active;
    const point = polar(focal + slot * spacing + rotation);
    const scale = .67 + emphasis * .33 + (current ? .18 * detail : 0);
    const opacity = (1 - .68 * gsap.utils.clamp(0, 1, (distance - 1) / 1.35)) * (current ? 1 : 1 - detail * .95);

    setPosition(button, point, scale);
    button.style.opacity = opacity;
    button.style.zIndex = current ? 3 : 2;
    button.style.pointerEvents = exploring && !current ? 'none' : '';
    button.style.filter = `brightness(${.86 + emphasis * .14}) drop-shadow(${3 + emphasis * 4}px ${5 + emphasis * 9}px ${4 + emphasis * 9}px rgb(39 22 14 / ${.17 + emphasis * .22}))`;
    button.setAttribute('aria-current', String(current));
    button.setAttribute('aria-hidden', String(exploring && !current));
  }

  const focus = polar(focal + active * spacing + rotation);
  for (const [i, image] of Array.from(ingredientLayer.children).entries()) {
    const factor = geometry.mobile ? .57 : .67;
    const offX = (i % 2 === 0 ? 1 : -1) * geometry.plate * factor;
    const offY = (i % 2 === 0 ? .23 : .38) * geometry.plate;
    setPosition(image, { x: focus.x + offX, y: Math.min(focus.y + offY, pivot.y) }, .75 + .25 * detail);
  }
}

function render() {
  if (!geometry || reducedMotion.matches || !catalog.length) return;

  const active = activeSlot();
  const currentIndex = indexFor(active);
  const current = catalog[currentIndex];
  const from = Math.floor(state.turn);
  const remainder = state.turn - from;
  const first = catalog[indexFor(from)];
  const second = catalog[indexFor(from + 1)];

  section.style.setProperty('--floor', gsap.utils.interpolate(first.tone, second.tone, remainder));
  section.style.setProperty('--linen', gsap.utils.interpolate(first.linen, second.linen, remainder));
  section.style.setProperty('--detail', state.detail);

  if (displayedDish !== current.id) {
    displayedDish = current.id;
    name.textContent = current.title[0];
    if (current.title[1]) {
      const emphasis = document.createElement('em');
      emphasis.textContent = current.title[1];
      name.append(' ', emphasis);
    }
    description.textContent = current.description;
    price.textContent = euros.format(current.price);
    counter.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${catalog.length}`;
    counterFill.style.transform = `scaleX(${(currentIndex + 1) / catalog.length})`;
  }

  renderTable(active);
}

function cancelTurn() {
  turnTween?.kill();
  turnTween = undefined;
  destination = undefined;
}

function turnTo(slot, duration = .65) {
  cancelTurn();
  destination = slot;
  turnTween = gsap.to(state, {
    turn: slot,
    duration,
    ease: 'power3.out',
    onUpdate: render,
    onComplete: () => {
      turnTween = undefined;
      destination = undefined;
    },
  });
}

function step(direction) {
  if (!exploring) turnTo((destination ?? activeSlot()) + direction);
}

function selectDish(index) {
  if (exploring) return;
  const origin = activeSlot();
  let offset = index - indexFor(origin);
  if (offset > catalog.length / 2) offset -= catalog.length;
  if (offset < -catalog.length / 2) offset += catalog.length;
  turnTo(origin + offset, Math.min(.99, .52 + Math.abs(offset) * .065));
}

function updateFromScroll() {
  const progress = scrollPlayhead.progress;
  const delta = progress - lastProgress;
  lastProgress = progress;
  if (exploring || drag?.moving || turnTween || refreshing) return;
  state.turn += delta * (catalog.length - 1);
  render();
}

function setScroll() {
  if (reducedMotion.matches) return;
  scrollPlayhead.progress = 0;
  lastProgress = 0;
  scrollTween = gsap.to(scrollPlayhead, { progress: 1, ease: 'none', paused: true, onUpdate: updateFromScroll });
  scrollTrigger = ScrollTrigger.create({
    animation: scrollTween,
    trigger: section,
    start: 'top top',
    end: () => `+=${(catalog.length - 1) * gsap.utils.clamp(64, 95, section.clientHeight * .115)}`,
    pin: true,
    scrub: .28,
    onUpdate: () => {
      if (!refreshing && !drag?.moving && !exploring && turnTween) cancelTurn();
    },
    onRefreshInit: () => { refreshing = true; },
    onRefresh: () => { refreshing = false; },
  });
}

function showDetail(show, focus = true) {
  if (show === exploring) return;
  exploring = show;
  detailTween?.kill();
  explore.setAttribute('aria-expanded', String(show));

  if (show) {
    const dish = selectedDish();
    turnTo(activeSlot(), .35);
    detailText.textContent = dish.detail ?? 'Desserts are prepared to order. Your server can tell you more about this one.';
    detailIngredients.replaceChildren();
    ingredientLayer.replaceChildren();
    for (const [imageName, label] of dish.ingredients ?? []) {
      const item = document.createElement('li');
      item.textContent = label;
      detailIngredients.append(item);
      const image = new Image();
      image.src = `/assets/ingredients/${imageName}.webp`;
      image.alt = '';
      ingredientLayer.append(image);
    }
    controls.inert = true;
    detailPanel.hidden = false;
    detailPanel.inert = false;
    if (focus) close.focus({ preventScroll: true });
  } else {
    detailPanel.inert = true;
    controls.hidden = false;
    controls.inert = false;
    if (focus) explore.focus({ preventScroll: true });
  }

  detailTween = gsap.to(state, {
    detail: Number(show),
    duration: .46,
    ease: 'power2.inOut',
    onUpdate: render,
    onComplete: () => {
      controls.hidden = exploring;
      detailPanel.hidden = !exploring;
      if (!exploring) ingredientLayer.replaceChildren();
    },
  });
}

function fillStaticMenu() {
  staticDishes.replaceChildren(...catalog.map((dish) => {
    const li = document.createElement('li');
    const image = new Image();
    image.src = plateURL(dish);
    image.alt = '';
    image.loading = 'lazy';
    image.width = 82;
    image.height = 82;
    const copy = document.createElement('div');
    const title = document.createElement('h3');
    const summary = document.createElement('p');
    const cost = document.createElement('strong');
    title.textContent = dishName(dish);
    summary.textContent = dish.description;
    cost.textContent = euros.format(dish.price);
    copy.append(title, summary, cost);
    if (dish.detail) {
      const details = document.createElement('details');
      const disclosure = document.createElement('summary');
      const text = document.createElement('p');
      disclosure.textContent = 'Details';
      text.textContent = dish.detail;
      details.append(disclosure, text);
      copy.append(details);
    }
    li.append(image, copy);
    return li;
  }));
}

function changeRegion() {
  const selected = displayedDish;
  showDetail(false, false);
  cancelTurn();
  catalog = dishes.filter((dish) => !dish.region || dish.region === regionPicker.value);
  menuSource.href = regions[regionPicker.value].source;
  state.turn = Math.max(0, catalog.findIndex((dish) => dish.id === selected));
  displayedDish = undefined;
  dishPicker.replaceChildren(new Option('All desserts', ''), ...catalog.map((dish, index) => new Option(dishName(dish), index)));
  plates.replaceChildren();
  mountedPlates.clear();
  if (reducedMotion.matches) fillStaticMenu();
  else {
    render();
    scrollTrigger?.refresh();
  }
}

function updateMotionPreference() {
  const isStatic = reducedMotion.matches;
  cancelTurn();
  showDetail(false, false);
  scrollTrigger?.kill();
  scrollTween?.kill();
  scrollTrigger = undefined;
  section.classList.toggle('is-static', isStatic);
  section.setAttribute('aria-labelledby', isStatic ? 'static-dessert-heading' : 'dessert-heading');
  staticMenu.hidden = !isStatic;
  if (isStatic) fillStaticMenu();
  else {
    staticDishes.replaceChildren();
    measure();
    setScroll();
  }
}

function pointerAngle(event) {
  const rect = stage.getBoundingClientRect();
  return Math.atan2(event.clientY - rect.top - geometry.cy, event.clientX - rect.left - geometry.cx);
}

stage.addEventListener('pointerdown', (event) => {
  if (!geometry || exploring || event.button !== 0 || !event.isPrimary) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, angle: pointerAngle(event), start: state.turn, moving: false };
});

stage.addEventListener('pointermove', (event) => {
  if (drag?.id !== event.pointerId) return;
  const x = event.clientX - drag.x;
  const y = event.clientY - drag.y;
  if (!drag.moving) {
    if (Math.hypot(x, y) < 7) return;
    if (event.pointerType === 'touch' && Math.abs(y) > Math.abs(x)) {
      drag = undefined;
      return;
    }
    drag.moving = true;
    cancelTurn();
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
  }
  const angle = pointerAngle(event);
  const delta = Math.atan2(Math.sin(angle - drag.angle), Math.cos(angle - drag.angle));
  drag.angle = angle;
  state.turn -= delta / angleStep();
  render();
});

function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const { moving, start } = drag;
  drag = undefined;
  if (!moving) return;
  stage.classList.remove('is-dragging');
  suppressClickUntil = performance.now() + 240;
  const movement = state.turn - start;
  const nearest = activeSlot();
  const shortSwipe = event.type === 'pointerup' && event.pointerType === 'touch' && nearest === Math.round(start) && Math.abs(movement) > .24;
  turnTo(nearest + (shortSwipe ? Math.sign(movement) : 0), .35);
}

stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);
stage.addEventListener('lostpointercapture', (event) => {
  if (event.target === stage) endDrag(event);
});
stage.addEventListener('pointerleave', () => { if (!drag?.moving) drag = undefined; });

plates.addEventListener('click', (event) => {
  const button = event.target.closest('.plate');
  if (!button || (event.detail && performance.now() < suppressClickUntil) || exploring) return;
  const slot = Number(button.dataset.slot);
  if (slot === activeSlot()) showDetail(true);
  else turnTo(slot);
});

section.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || reducedMotion.matches || event.target.closest('select')) return;
  if (event.key === 'Escape' && exploring) {
    event.preventDefault();
    showDetail(false);
  } else if (!exploring && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
    event.preventDefault();
    if (event.key === 'Home' || event.key === 'End') selectDish(event.key === 'Home' ? 0 : catalog.length - 1);
    else step(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

document.querySelector('#previous').addEventListener('click', () => step(-1));
document.querySelector('#next').addEventListener('click', () => step(1));
explore.addEventListener('click', () => showDetail(true));
close.addEventListener('click', () => showDetail(false));
dishPicker.addEventListener('change', () => {
  if (dishPicker.value !== '') selectDish(Number(dishPicker.value));
  dishPicker.value = '';
});
regionPicker.append(...Object.entries(regions).map(([value, region]) => new Option(region.label, value)));
regionPicker.addEventListener('change', changeRegion);
reducedMotion.addEventListener('change', updateMotionPreference);
new ResizeObserver(measure).observe(stage);

changeRegion();
updateMotionPreference();
