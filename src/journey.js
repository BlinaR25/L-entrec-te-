import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const foundingYear = 1962;
const years = new Date().getFullYear() - foundingYear;
document.querySelector('[data-years-in-business]').textContent = years + ' years';

const history = document.querySelector('#history-track');
const scenes = [...history.querySelectorAll('.history-scene')];
const chapters = [...history.querySelectorAll('[data-chapter]')];
const chapterCount = scenes.length - 1;
const film = document.querySelector('#meal-film');
const frames = [...film.querySelectorAll('[data-course-image]')];
const notes = [...film.querySelectorAll('[data-course-copy]')];
const courses = [...film.querySelectorAll('[data-course]')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let activeCourse = 0;
let manualCourse = false;
let courseTransition;
const sauce = document.querySelector('#sauce-motion').getContext('2d');
const fries = document.querySelector('#fries-motion').getContext('2d');
const saucePath = [[.425, .264], [.451, .342], [.468, .446], [.481, .542], [.487, .635]];
let filmInView = false;
let foodFrame = 0;

function pointOnSauce(progress) {
  const segment = Math.max(0, Math.min(3, Math.floor(progress * 4)));
  const fraction = Math.min(1, progress * 4 - segment);
  const [x, y] = saucePath[segment];
  const [nextX, nextY] = saucePath[segment + 1];
  return [(x + (nextX - x) * fraction) * 900, (y + (nextY - y) * fraction) * 600];
}

function drawFood(timestamp) {
  if (!filmInView || reduce.matches || activeCourse === 0) {
    foodFrame = 0;
    return;
  }

  const time = timestamp / 1000;
  if (activeCourse === 1) {
    sauce.clearRect(0, 0, 900, 600);
    sauce.lineCap = 'round';
    for (let strand = 0; strand < 4; strand++) {
      const progress = (time * 1.22 + strand * .24) % 1;
      const [startX, startY] = pointOnSauce(progress);
      const [endX, endY] = pointOnSauce(Math.min(1, progress + .09));
      const light = sauce.createLinearGradient(startX, startY, endX + .01, endY + .01);
      light.addColorStop(0, 'rgba(243, 177, 63, 0)');
      light.addColorStop(.62, 'rgba(251, 206, 109, .54)');
      light.addColorStop(1, 'rgba(255, 213, 105, .1)');
      sauce.beginPath();
      sauce.moveTo(startX + strand * .65, startY);
      sauce.lineTo(endX + strand * .65, endY);
      sauce.lineWidth = 2.1;
      sauce.strokeStyle = light;
      sauce.stroke();
    }
  } else {
    fries.clearRect(0, 0, 900, 600);
    for (let piece = 0; piece < 4; piece++) {
      const progress = (time * .78 + piece * .237) % 1;
      fries.save();
      fries.translate(590 - 27 * progress + piece * 9, 224 + 153 * progress * progress - piece * 2);
      fries.rotate(-.72 - piece * .52 + progress * 2.28);
      fries.globalAlpha = Math.max(0, Math.min(1, progress * 8, (1 - progress) * 9)) * .88;
      const goldenEdge = fries.createLinearGradient(0, -2.5, 0, 3.3);
      goldenEdge.addColorStop(0, '#fff0b6');
      goldenEdge.addColorStop(.38, '#ebae4c');
      goldenEdge.addColorStop(1, '#99531f');
      fries.fillStyle = goldenEdge;
      fries.beginPath();
      fries.roundRect(-14, -2.5, 28 + piece * 3, 5.5, 1.5);
      fries.fill();
      fries.restore();
    }
  }

  foodFrame = requestAnimationFrame(drawFood);
}

function syncFoodMotion() {
  if (foodFrame) cancelAnimationFrame(foodFrame);
  foodFrame = 0;
  sauce.clearRect(0, 0, 900, 600);
  fries.clearRect(0, 0, 900, 600);
  if (filmInView && !reduce.matches && activeCourse > 0) foodFrame = requestAnimationFrame(drawFood);
}

new IntersectionObserver(([entry]) => {
  filmInView = entry.isIntersecting;
  syncFoodMotion();
}, { threshold: .15 }).observe(film.querySelector('.meal-visual'));
reduce.addEventListener('change', syncFoodMotion);

function showCourse(index, animate = !reduce.matches) {
  if (index === activeCourse) return;
  const previous = activeCourse;
  activeCourse = index;
  syncFoodMotion();
  courseTransition?.kill();
  frames.forEach((frame, position) => {
    const active = position === index;
    frame.classList.toggle('is-current', active);
    frame.setAttribute('aria-hidden', String(!active));
    notes[position].classList.toggle('is-current', active);
    notes[position].inert = !active;
    courses[position].setAttribute('aria-pressed', String(active));
  });

  if (!animate) {
    gsap.set([...frames, ...notes], { clearProps: 'opacity,visibility,clipPath,transform,zIndex' });
    return;
  }

  gsap.set(frames, { clearProps: 'opacity,visibility,clipPath,zIndex' });
  gsap.set(notes, { clearProps: 'opacity,visibility,transform' });
  courseTransition = gsap.timeline({
    defaults: { ease: 'power2.out' },
    onComplete: () => {
      gsap.set(frames, { clearProps: 'opacity,visibility,clipPath,zIndex' });
      gsap.set(notes, { clearProps: 'opacity,visibility,transform' });
    },
  });
  const artwork = [frames[index].querySelector('img'), ...frames[index].querySelectorAll('canvas')];
  courseTransition
    .set(frames[previous], { autoAlpha: 1, zIndex: 0 })
    .set(frames[index], { autoAlpha: 1, zIndex: 1 })
    .fromTo(frames[index], { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .58 }, 0)
    .fromTo(artwork, { scale: 1.09, xPercent: 1.5 }, { scale: 1, xPercent: 0, duration: .85, clearProps: 'transform' }, 0)
    .fromTo(notes[index], { opacity: 0, y: 9 }, { opacity: 1, y: 0, duration: .35 }, .12);
}

frames.slice(1).forEach((frame) => frame.setAttribute('aria-hidden', 'true'));
notes.slice(1).forEach((note) => { note.inert = true; });
courses.forEach((button, index) => button.addEventListener('click', () => {
  manualCourse = true;
  showCourse(index);
}));

gsap.matchMedia().add({
  motion: '(prefers-reduced-motion: no-preference)',
  historyRoom: '(min-width: 761px) and (min-height: 550px), (min-height: 675px)',
}, ({ conditions }) => {
  if (!conditions.motion) return;

  gsap.fromTo('.hero-photo', { scale: 1.085 }, { scale: 1.018, duration: 2.2, ease: 'power2.out' });
  gsap.fromTo('.hero-copy', { opacity: .3, y: 22 }, { opacity: 1, y: 0, duration: .95, ease: 'power2.out' });
  gsap.fromTo('.hero-art', { yPercent: 0 }, {
    yPercent: 13,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6 },
  });
  gsap.fromTo('.dining-photo img', { scale: 1.1, yPercent: -4 }, {
    scale: 1.1, yPercent: 4,
    ease: 'none',
    scrollTrigger: { trigger: '.dining', start: 'top bottom', end: 'bottom top', scrub: .55 },
  });
  gsap.fromTo('.dining-inset', { y: 36 }, {
    y: -20,
    ease: 'none',
    scrollTrigger: { trigger: '.dining', start: 'top 76%', end: 'bottom 30%', scrub: .5 },
  });

  ScrollTrigger.create({
    trigger: film,
    start: 'top 75%',
    end: 'bottom 27%',
    onUpdate: ({ progress }) => {
      if (!manualCourse) showCourse(Math.min(frames.length - 1, Math.floor(progress * frames.length)));
    },
    onLeave: () => { manualCourse = false; },
    onLeaveBack: () => { manualCourse = false; },
  });

  if (!conditions.historyRoom) return;
  history.classList.add('is-interactive');
  const playhead = { progress: 0 };
  let activeChapter = -1;
  const photographs = scenes.map((scene) => scene.querySelector('.history-figure img'));
  const titles = scenes.map((scene) => scene.querySelector('.history-year'));

  function renderChapter() {
    const position = playhead.progress * chapterCount;
    const current = Math.round(position);
    history.style.setProperty('--history-progress', playhead.progress);

    for (let index = 0; index < scenes.length; index++) {
      const offset = index - position;
      const opacity = gsap.utils.clamp(0, 1, 1 - Math.abs(offset) * 1.12);
      gsap.set(scenes[index], { autoAlpha: opacity, zIndex: index === current ? 1 : 0 });
      gsap.set(photographs[index], { scale: 1.09, xPercent: offset * 6 });
      gsap.set(titles[index], { yPercent: offset * 29 });
    }

    if (current === activeChapter) return;
    activeChapter = current;
    scenes.forEach((scene, index) => {
      const active = index === current;
      scene.inert = !active;
      if (active) chapters[index].setAttribute('aria-current', 'step');
      else chapters[index].removeAttribute('aria-current');
    });
  }

  const animation = gsap.to(playhead, { progress: 1, ease: 'none', paused: true, onUpdate: renderChapter });
  const scroll = ScrollTrigger.create({ trigger: history, start: 'top top', end: 'bottom bottom', animation, scrub: .32 });
  renderChapter();

  const jumpToChapter = (event) => {
    const button = event.target.closest('[data-chapter]');
    if (!button) return;
    const progress = Number(button.dataset.chapter) / chapterCount;
    window.scrollTo({ top: scroll.start + (scroll.end - scroll.start) * progress, behavior: 'smooth' });
  };
  const steps = history.querySelector('.history-steps');
  steps.addEventListener('click', jumpToChapter);
  requestAnimationFrame(() => ScrollTrigger.refresh());

  return () => {
    steps.removeEventListener('click', jumpToChapter);
    history.classList.remove('is-interactive');
    history.style.removeProperty('--history-progress');
    gsap.set([...scenes, ...photographs, ...titles], { clearProps: 'opacity,visibility,zIndex,transform' });
    scenes.forEach((scene) => { scene.inert = false; });
    requestAnimationFrame(() => ScrollTrigger.refresh());
  };
});

document.fonts.ready.then(() => ScrollTrigger.refresh());
