import { Game, WIDTH, HEIGHT, STAGES, MAX_CHOPS, DIFFICULTIES, canUseTool } from './game.mjs';
import { Scene, drawProgressMap, paintIcon, toolCursor } from './art.mjs';
import { AttractDemo } from './attract.mjs';

const MUTE_KEY = 'christmas-tree-arcade-muted';
const DIFFICULTY_KEY = 'christmas-tree-light-up-difficulty';
const TOOL_PLACEMENT_KEY = 'christmas-tree-light-up-tool-placement';
const ATTRACT_IDLE_SECONDS = 30;
const byId = (id) => document.getElementById(id);

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* The current run remains playable. */ }
}

const SOUNDS = {
  raising: [165, 220], start: [329, 440, 659], select: [392], placed: [523],
  danger: [490, 294], fault: [222, 155], miss: [260, 195, 130], bump: [190, 140],
  whack: [176, 260], save: [392, 523, 659], fix: [330, 440, 660], gift: [523, 784, 1047],
  surprise: [660, 880, 660], timeout: [329, 261, 196, 130], 'bonus-start': [523, 659, 784],
  witch: [370, 311, 370, 466], bomb: [293, 220], burst: [148, 84], fireworks: [440, 659, 880, 1175],
  'witch-escape': [165, 87, 392, 293], 'santa-boost': [247, 349, 523, 784, 1047],
  raid: [294, 220, 196, 220], chop: [163, 117], felled: [294, 196, 147, 98],
  'ladder-warning': [278, 362], 'repair-start': [340], 'fix-step': [440, 560],
  clear: [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659],
  'bonus-clear': [523, 659, 784, 1047],
  victory: [523, 659, 784, 1047, 0, 784, 880, 1047, 0, 1047, 1175, 1319],
};
const ANIMAL_SOUNDS = { squirrel: [310, 260], cat: [205, 294], bird: [757, 609], dog: [155, 173] };

class Chiptune {
  constructor() {
    this.muted = read(MUTE_KEY) === 'true';
  }

  unlock() {
    if (this.muted) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!this.context && Context) {
        this.context = new Context();
        this.master = this.context.createGain();
        this.master.gain.value = .42;
        this.master.connect(this.context.destination);
      }
      this.context?.resume().catch(() => {});
    } catch { /* Audio is optional on browsers without Web Audio. */ }
  }

  switchMute() {
    this.muted = !this.muted;
    write(MUTE_KEY, String(this.muted));
    if (this.master) this.master.gain.value = this.muted ? 0 : .42;
    if (!this.muted) {
      this.unlock();
      this.play('select');
    }
  }

  play(type, animal) {
    const notes = type === 'animal' ? ANIMAL_SOUNDS[animal] : SOUNDS[type];
    if (this.muted || !notes || this.context?.state !== 'running') return;
    const time = this.context.currentTime;
    const step = type === 'clear' || type === 'victory' ? .145 : type === 'timeout' ? .12 : .075;
    for (const [index, note] of notes.entries()) {
      if (note === 0) continue;
      const at = time + step * index;
      const wave = this.context.createOscillator();
      const volume = this.context.createGain();
      wave.type = type === 'placed' || type === 'select' ? 'triangle' : 'square';
      wave.frequency.value = note;
      volume.gain.setValueAtTime(type === 'placed' ? .025 : .065, at);
      volume.gain.exponentialRampToValueAtTime(.001, at + step * .92);
      wave.connect(volume).connect(this.master);
      wave.start(at);
      wave.stop(at + step);
    }
  }
}

const canvas = byId('field');
const scene = new Scene(canvas);
const game = new Game();
const audio = new Chiptune();
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const toolRack = document.querySelector('.tool-rack');
const bottomToolRack = byId('bottom-tools');
const screenTools = [...toolRack.querySelectorAll('[data-tool]')];
const bottomTools = screenTools.map(button => button.cloneNode(true));
bottomToolRack.append(...bottomTools);
const tools = [...screenTools, ...bottomTools];
const cursors = Object.fromEntries(screenTools.map(({ dataset }) => [dataset.tool, toolCursor(dataset.tool)]));
const placementOptions = [...document.querySelectorAll('input[name="tool-placement"]')];
const mapArtwork = byId('progress-map');
const mapPhases = [...document.querySelectorAll('.route-phases span')];
const guide = byId('guide');
const closePortrait = window.matchMedia('(orientation: portrait) and (max-width: 660px)');
const action = byId('action');
const overlay = byId('overlay');
const difficultyPicker = byId('difficulty-picker');
const difficultyButtons = [...difficultyPicker.querySelectorAll('button')];
const progress = byId('ready');
const clock = byId('clock');
const pauseButton = byId('pause');
const muteButton = byId('mute');
const toast = byId('toast');
const scoreFormat = new Intl.NumberFormat('en-GB');
const scoreDeltaFormat = new Intl.NumberFormat('en-GB', { signDisplay: 'exceptZero' });
const passes = ['I', 'II', 'III', 'IV'];
const hints = {
  whack: ['Use Whack on an approaching animal.', '#ff9b85'],
  save: ['Use Save on a worker in danger, a falling bauble or a bonus target.', '#ffdd88'],
  fix: ['Use Fix on a cracked or dark decoration.', '#8fe4bc'],
};
const toolMoves = {
  whack: [
    { transform: 'none' },
    { transform: 'rotate(-28deg)', offset: .34 },
    { transform: 'translateY(3px) rotate(62deg)', offset: .52 },
    { transform: 'rotate(-8deg)', offset: .76 },
    { transform: 'none' },
  ],
  save: [
    { transform: 'none' },
    { transform: 'rotate(-22deg)' },
    { transform: 'rotate(15deg)' },
    { transform: 'rotate(-12deg)' },
    { transform: 'none' },
  ],
  fix: [
    { transform: 'none' },
    { transform: 'rotate(62deg)', offset: .58 },
    { transform: 'rotate(-9deg)', offset: .84 },
    { transform: 'none' },
  ],
};

const preferredDifficulty = read(DIFFICULTY_KEY);
const initialDifficulty = Object.hasOwn(DIFFICULTIES, preferredDifficulty) ? preferredDifficulty : 'normal';
const preferredPlacement = read(TOOL_PLACEMENT_KEY);
let toolPlacement = placementOptions.find(input => input.value === preferredPlacement)?.value ?? 'screen';
let selected = 'whack';
let paused = false;
let bonusEarned = 0;
let treeEarned = 0;
let toastTime = 0;
let keyboardTarget = null;
let lastOverlay = '';
let lastMap = '';
let previousFrame = null;
let menuIdle = 0;
let attract = null;

game.prepare(0, initialDifficulty);

for (const icon of document.querySelectorAll('[data-icon]')) paintIcon(icon, icon.dataset.icon, audio.muted);

function updateMute() {
  const label = audio.muted ? 'Unmute sound' : 'Mute sound';
  muteButton.title = label;
  muteButton.setAttribute('aria-label', label);
  muteButton.setAttribute('aria-pressed', String(audio.muted));
  paintIcon(muteButton.querySelector('canvas'), 'sound', audio.muted);
}

function highlightTool(tool) {
  for (const button of tools) button.setAttribute('aria-pressed', String(button.dataset.tool === tool));
}

function updateToolPlacement() {
  const finished = ['victory', 'timeout', 'felled'].includes(game.phase);
  toolRack.hidden = finished || toolPlacement === 'bottom';
  bottomToolRack.hidden = finished || toolPlacement === 'screen';
  toolRack.inert = bottomToolRack.inert = Boolean(attract);
}

function updateTool(tool) {
  selected = tool;
  keyboardTarget = null;
  canvas.style.cursor = cursors[tool];
  highlightTool(selected);
}

function animateTool(button) {
  if (reduceMotion.matches) return;
  const icon = button.querySelector('canvas');
  const label = button.querySelector('.tool-label');
  for (const animation of button.getAnimations({ subtree: true })) animation.cancel();
  const timing = { duration: 560, easing: 'ease-in-out' };
  icon.animate(toolMoves[button.dataset.tool], timing);
  label.animate([
    { transform: 'none' },
    { transform: 'translateY(-1px) scale(1.09)' },
    { transform: 'none' },
  ], timing);
}

function selectTool(button) {
  audio.unlock();
  updateTool(button.dataset.tool);
  audio.play('select');
  animateTool(button);
}

function showToast(text, duration = 1.18, alarm = false) {
  if (!text) return;
  toast.textContent = text;
  toast.classList.toggle('alarm', alarm);
  toast.hidden = false;
  toastTime = duration;
}

function handleEvents() {
  for (const event of game.events.splice(0)) {
    const sound = event.type === 'bonus-clear' && game.phase === 'victory' ? 'victory' : event.type;
    audio.play(sound, event.kind);
    scene.effect(event);
    if (event.type === 'raid') showToast(event.text, 2.8, true);
    else if (event.text) showToast(event.text, ['surprise', 'danger', 'fault', 'bomb'].includes(event.type) ? 2.1 : 1.18);
    if (event.type === 'raising' || event.type === 'bonus-start') {
      toast.hidden = true;
      toastTime = 0;
    }
    if (event.type === 'start' && game.index === 0 && game.slots[0].state === 'broken') showToast('Fix the broken starter bulb', 2.7);
    if (event.type === 'clear') {
      treeEarned = event.earned;
      toast.hidden = true;
      toastTime = 0;
    }
    if (event.type === 'bonus-clear') {
      bonusEarned = event.earned;
      toast.hidden = true;
      toastTime = 0;
    }
  }
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function updateOverlay() {
  let content;
  const defeated = game.phase === 'timeout' || game.phase === 'felled';
  const final = game.phase === 'victory';
  if (attract) content = [attract.demo.lesson.title, attract.demo.lesson.help, 'Play Game'];
  else if (paused) content = ['Paused', 'Your crew is taking a breather.', 'Continue'];
  else if (game.phase === 'menu') content = ['Choose difficulty', game.profile.hint, 'Play Game'];
  else if (defeated && (game.phase === 'timeout' || game.age >= .86)) {
    const reason = game.phase === 'timeout' ? 'Time ran out.' : 'The goblins chopped down the tree.';
    content = ['Game Over', scoreFormat.format(game.score), 'Play Again', reason];
  }
  else if (game.phase === 'celebration' && game.age >= 2.45) content = ['Tree ready!', `+${scoreFormat.format(treeEarned)} points`, game.bonusNext ? 'Bonus round' : 'Next tree'];
  else if (game.phase === 'bonus-ready') content = ['Present drop', '15 seconds. Save presents and Whack bombs.', 'Start bonus'];
  else if (game.phase === 'bonus-done') content = ['Bonus complete', `${scoreDeltaFormat.format(bonusEarned)} points`, 'Next pass'];
  else if (final) content = ['All Trees Lit', scoreFormat.format(game.score), 'Play Again'];

  const key = content?.join('|') ?? '';
  if (key === lastOverlay) return;
  lastOverlay = key;
  overlay.hidden = !content;
  overlay.classList.toggle('result', final || defeated);
  overlay.classList.toggle('defeat', defeated);
  overlay.classList.toggle('attract', Boolean(attract));
  overlay.classList.toggle('airborne', Boolean(attract?.demo.lesson.airborne));
  updateToolPlacement();
  if (attract) highlightTool(attract.demo.tool);
  byId('play-hint').hidden = final || defeated || Boolean(attract);
  if (final || defeated) {
    toast.hidden = true;
    toastTime = 0;
  }
  difficultyPicker.hidden = game.phase !== 'menu' || Boolean(attract);
  for (const button of difficultyButtons) button.setAttribute('aria-pressed', String(button.dataset.difficulty === game.difficulty));
  if (content) {
    setText(byId('overlay-title'), content[0]);
    setText(byId('overlay-copy'), content[1]);
    const reason = byId('overlay-reason');
    reason.hidden = !content[3];
    if (content[3]) setText(reason, content[3]);
    action.firstChild.textContent = `${content[2]} `;
    if (game.phase !== 'menu' && !document.hidden && !guide.open) action.focus({ preventScroll: true });
  }
}

function updateRoute(displayGame, bonus) {
  const { tier, index, phase } = displayGame;
  const completed = index + Number(bonus || phase === 'celebration' || phase === 'victory');
  const key = `${index}/${completed}`;
  if (lastMap === key) return;
  lastMap = key;
  for (const [pass, label] of mapPhases.entries()) {
    if (pass === tier) label.setAttribute('aria-current', 'step');
    else label.removeAttribute('aria-current');
  }
  setText(byId('route-position'), `Stage ${index + 1} of ${STAGES}, Pass ${passes[tier]}`);
  drawProgressMap(mapArtwork, index, completed);
}

function updateUI() {
  const displayGame = attract?.demo.game ?? game;
  const ready = displayGame.ready;
  const bonus = game.inBonus && game.phase !== 'victory';
  const seconds = Math.ceil(displayGame.time);
  const secondsText = String(seconds % 60).padStart(2, '0');
  const readyText = `${ready} of ${displayGame.slots.length} ready`;
  setText(clock, `${Math.floor(seconds / 60)}:${secondsText}`);
  clock.classList.toggle('urgent', seconds <= 8 && displayGame.playable);
  setText(byId('ready-text'), readyText);
  if (progress.max !== displayGame.slots.length) progress.max = displayGame.slots.length;
  if (progress.value !== ready) progress.value = ready;
  if (progress.getAttribute('aria-valuetext') !== readyText) progress.setAttribute('aria-valuetext', readyText);
  setText(byId('score'), scoreFormat.format(displayGame.totalScore));
  setText(byId('stage-count'), attract ? 'How to play' : bonus ? `Bonus ${game.tier + 1} of 4` : `Stage ${game.index + 1} of ${STAGES}`);
  setText(byId('tree-name'), bonus ? 'Present Drop' : displayGame.tree.name);
  pauseButton.disabled = !game.playable && game.phase !== 'raising';
  pauseButton.title = paused ? 'Resume' : 'Pause';
  pauseButton.setAttribute('aria-label', pauseButton.title);

  updateRoute(displayGame, bonus);

  let hint = bonus ? 'Save presents and Whack bombs for fireworks.' : game.phase === 'raising'
    ? 'The crew is raising the tree.' : game.playable ? hints[selected][0] : 'Choose a tool, then use it on a target.';
  if (game.phase === 'finishing') hint = 'Tree ready!';
  if (game.phase === 'play' && selected === 'fix' && game.repair.steps > 1) {
    hint = game.repair.seconds > 0
      ? 'Tap to start a repair step, then wait for the bar to drain.'
      : 'Tap to fill each repair dot.';
  }
  if (game.playable && game.witch) hint = `Whack the witch · ${game.witch.hits}/${game.flybySteps} hits`;
  if (game.playable && game.flight?.assists < game.flybySteps) hint = `Save or Fix Santa’s sleigh · ${game.flight.assists}/${game.flybySteps}`;
  if (game.phase === 'play' && game.bombInPlay) hint = 'Whack the bomb or Save it for fireworks.';
  if (game.playable && game.raid) hint = `Whack the goblins · ${game.goblinsLeft} left · ${game.chops}/${MAX_CHOPS} chops`;
  setText(byId('hint'), hint);
  byId('hint-light').style.backgroundColor = game.playable && game.raid ? hints.whack[1] : hints[selected][1];
  updateOverlay();
}

function pause(value) {
  if (!game.playable && game.phase !== 'raising') return;
  paused = value;
  keyboardTarget = null;
  previousFrame = null;
  updateUI();
}

function beginTree(index) {
  game.startTree(index);
  updateTool(game.index === 0 && game.slots[0].state === 'broken' ? 'fix' : game.difficulty === 'easy' ? 'save' : 'whack');
}

function showMenu(difficulty) {
  game.prepare(0, difficulty);
  game.score = 0;
  menuIdle = 0;
  write(DIFFICULTY_KEY, difficulty);
  updateTool('whack');
  toast.hidden = true;
  toastTime = 0;
  updateUI();
}

function exitAttract() {
  attract = null;
  menuIdle = 0;
  highlightTool(selected);
  updateUI();
  action.focus({ preventScroll: true });
}

function performAction() {
  if (attract) {
    exitAttract();
    return;
  }
  audio.unlock();
  if (paused) pause(false);
  else if (game.phase === 'menu') beginTree(0);
  else if (game.phase === 'celebration') {
    if (game.bonusNext) game.offerBonus();
    else beginTree(game.index + 1);
  } else if (game.phase === 'bonus-ready') {
    game.startBonus();
    updateTool('save');
  } else if (game.phase === 'bonus-done') beginTree(game.index + 1);
  else if (['victory', 'timeout', 'felled'].includes(game.phase)) {
    showMenu(game.difficulty);
  }
  handleEvents();
  updateUI();
  if (overlay.hidden) canvas.focus({ preventScroll: true });
}

function playfieldLayout() {
  const bounds = canvas.getBoundingClientRect();
  const scale = closePortrait.matches
    ? Math.max(bounds.width / WIDTH, bounds.height / HEIGHT)
    : Math.min(bounds.width / WIDTH, bounds.height / HEIGHT);
  const insetX = (bounds.width - WIDTH * scale) / 2;
  return {
    left: bounds.left + insetX,
    top: bounds.top + (bounds.height - HEIGHT * scale) / 2,
    insetX,
    scale,
  };
}

function layoutTools() {
  const { insetX, scale } = playfieldLayout();
  toolRack.style.setProperty('--scene-inset', `${Math.max(0, insetX)}px`);
  toolRack.style.setProperty('--tool-art', `${Math.max(24, scale * 32)}px`);
}

canvas.addEventListener('pointerdown', (event) => {
  if (!game.playable || paused || event.button !== 0 || !event.isPrimary) return;
  const { left, top, scale } = playfieldLayout();
  const x = (event.clientX - left) / scale;
  const y = (event.clientY - top) / scale;
  if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return;
  event.preventDefault();
  audio.unlock();
  keyboardTarget = null;
  game.use(selected, x, y, (event.pointerType === 'touch' ? 22 : 12) / scale);
  handleEvents();
  updateUI();
});

function keyboardPick(key) {
  const matches = game.targets().filter((target) => canUseTool(target, selected))
    .sort((a, b) => Number(a.kind === 'ladder') - Number(b.kind === 'ladder') || a.x - b.x || a.y - b.y);
  if (!matches.length) return;
  let index = matches.findIndex((target) => target.ref === keyboardTarget);
  if (key === 'Enter' || key === ' ') {
    const target = index >= 0 ? matches[index] : matches.find((item) => item.kind !== 'ladder');
    if (!target) return;
    game.use(selected, target.x, target.y);
    handleEvents();
    updateUI();
  } else {
    const forward = key === 'ArrowRight' || key === 'ArrowDown';
    index = index === -1 ? (forward ? 0 : matches.length - 1) : (index + (forward ? 1 : matches.length - 1)) % matches.length;
    keyboardTarget = matches[index].ref;
    showToast(matches[index].label, .75);
  }
}

document.addEventListener('keydown', (event) => {
  if (guide.open || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (attract) {
    if (event.key === 'Escape') {
      event.preventDefault();
      exitAttract();
    }
    return;
  }
  if (['1', '2', '3'].includes(event.key)) {
    event.preventDefault();
    const index = Number(event.key) - 1;
    selectTool(toolPlacement === 'bottom' ? bottomTools[index] : screenTools[index]);
    if (toolPlacement === 'both') animateTool(bottomTools[index]);
    if (game.playable && !paused) canvas.focus({ preventScroll: true });
  } else if (event.key === 'Escape' && (game.playable || game.phase === 'raising')) {
    event.preventDefault();
    pause(!paused);
    if (!paused) canvas.focus({ preventScroll: true });
  } else if (event.target === canvas && game.playable && !paused && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(event.key)) {
    event.preventDefault();
    audio.unlock();
    keyboardPick(event.key);
  }
});

for (const button of tools) {
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch') animateTool(button);
  });
  button.addEventListener('click', () => {
    selectTool(button);
    updateUI();
  });
}
for (const input of placementOptions) {
  input.checked = input.value === toolPlacement;
  input.addEventListener('change', () => {
    toolPlacement = input.value;
    write(TOOL_PLACEMENT_KEY, toolPlacement);
    updateToolPlacement();
  });
}
action.addEventListener('click', performAction);
for (const button of difficultyButtons) button.addEventListener('click', () => {
  if (game.phase === 'menu' && button.dataset.difficulty !== game.difficulty) showMenu(button.dataset.difficulty);
});
muteButton.addEventListener('click', () => { audio.switchMute(); updateMute(); });
pauseButton.addEventListener('click', () => pause(!paused));
byId('help').addEventListener('click', () => {
  if (game.playable || game.phase === 'raising') pause(true);
  guide.showModal();
});
document.addEventListener('visibilitychange', () => {
  previousFrame = null;
  if (document.hidden) pause(true);
});

function resetMenuIdle() {
  if (game.phase === 'menu' && !attract) menuIdle = 0;
}
for (const event of ['pointerdown', 'pointermove', 'keydown']) document.addEventListener(event, resetMenuIdle, { capture: true });

function frame(now) {
  const elapsed = previousFrame === null || paused || document.hidden ? 0 : (now - previousFrame) / 1000;
  previousFrame = now;
  if (game.phase === 'menu' && !attract && !guide.open) {
    menuIdle += elapsed;
    if (menuIdle >= ATTRACT_IDLE_SECONDS) attract = { demo: new AttractDemo(), scene: new Scene(canvas) };
  }
  let dt = attract && guide.open ? 0 : Math.min(elapsed, .25);
  const drawTime = dt;
  const simulation = attract?.demo ?? game;
  while (dt > 0) {
    const step = Math.min(dt, .04);
    simulation.tick(step);
    dt -= step;
  }
  if (toastTime > 0) {
    toastTime -= drawTime;
    if (toastTime <= 0) toast.hidden = true;
  }
  handleEvents();
  if (attract) {
    const { demo, scene: demoScene } = attract;
    for (const event of demo.game.events.splice(0)) demoScene.effect(event);
    demoScene.draw(demo.game, drawTime, reduceMotion.matches, null, demo.tool, demo.cue(reduceMotion.matches));
  } else {
    const target = keyboardTarget && !paused ? game.targets().find((item) => item.ref === keyboardTarget && canUseTool(item, selected)) : null;
    scene.draw(game, drawTime, reduceMotion.matches, target, selected);
  }
  updateUI();
  requestAnimationFrame(frame);
}

updateMute();
updateTool(selected);
updateUI();
layoutTools();
new ResizeObserver(layoutTools).observe(canvas);
closePortrait.addEventListener('change', layoutTools);
requestAnimationFrame(frame);
