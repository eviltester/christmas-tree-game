export const WIDTH = 360;
export const HEIGHT = 244;
export const GROUND = 225;
export const BONUS_TIME = 15;
export const STAGES = 16;
export const MAX_CHOPS = 3;
export const LADDER_HEIGHT = 99;
export const SLEIGH_POINTS = 150;
export const SLEIGH_BOOST_SECONDS = 1.04;
const BOOST_PRESENTS = 5;
const BOOST_PRESENT_INTERVAL = .112;
const BONUS_BOMB_RULES = {
  easy: { radius: 0, penalty: 0 }, normal: { radius: 52, penalty: 50 }, hard: { radius: 78, penalty: 100 },
};
const REPAIRS = [
  { steps: 1, seconds: 0 }, { steps: 2, seconds: 0 },
  { steps: 2, seconds: .8 }, { steps: 3, seconds: 1.05 },
];

export const TREES = [
  { name: 'Cabin Fir', count: 8, clock: 65, width: 83, tone: '#297966' },
  { name: 'Snowy Spruce', count: 10, clock: 75, width: 69, tone: '#347e88' },
  { name: 'Village Pine', count: 12, clock: 85, width: 91, tone: '#338768' },
  { name: 'Town Square Fir', count: 14, clock: 95, width: 99, tone: '#367f5d' },
];

export const DIFFICULTIES = {
  easy: { label: 'Easy', hint: 'Fewer lights, gentler hazards and more holiday visitors.', lights: -2, seconds: 18, hazardSpacing: 1.6, animalTime: 1.22, speechChance: 1 },
  normal: { label: 'Normal', hint: 'The original arcade challenge.', lights: 0, seconds: 0, hazardSpacing: 1, animalTime: 1, speechChance: .55 },
  hard: { label: 'Hard', hint: 'More faults, more attacks and longer repairs.', lights: 2, seconds: -10, hazardSpacing: .63, animalTime: .83, speechChance: .12 },
};

const DECORATIONS = [
  [14, 66], [26, 91], [28, 116], [46, 145], [38, 160], [54, 177], [21, 194], [68, 193],
];
const PASS_BULBS = [[-1, 11, 96], [1, 20, 134], [-1, 40, 184]];
const TOOLS = { animal: 'whack', worker: 'save', decoration: 'save', present: 'save', santa: 'save', elf: 'save', broken: 'fix', bomb: 'whack', goblin: 'whack', ladder: 'whack', witch: 'whack', sleigh: 'save' };
const ANIMAL_LABELS = { squirrel: 'Squirrel', cat: 'Climbing cat', bird: 'Swooping bird', dog: 'Chasing dog' };
const DROP_LABELS = { decoration: 'Falling bauble', present: 'Present', bomb: 'Bomb · Whack or Save' };
const ELF_LINES = ['Hello!', 'Hi there!', 'Yoo hoo!', 'Tee hee!', 'Can you see me?', 'Peekaboo!', 'Nice hat!'];
const RESCUE_LINES = ['Thank you!', 'Thanks!', 'Phew!', 'You Saved Me!', 'Saved!', 'Hooray!', 'Merry Christmas!'];
const GOBLIN_ARRIVAL_LINES = ['Attack!', 'Charge!'];
const CYCLE = 6.2;
const SETUP_TIME = 2.05;
const SLEIGH_FLIGHT_TIME = 5.8;
const WITCH_FLIGHT_TIME = 6.3;
const WITCH_DROP_AT = 2.9;
const CHOP_INTERVAL = 1.45;
const CREW_BASE = GROUND - 12;
const FALL_ACCELERATION = 44;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function makeSlot(side, offset, height, row, kind) {
  return {
    side, x: 180 + side * offset, y: height + (side > 0 ? 5 : 0),
    kind, color: (row * 2 + (side > 0 ? 1 : 0)) % 5,
    state: 'empty', repairDone: 0, repairLeft: 0,
  };
}

export function makeSlots(tree, lightOffset = 0, pass = 0) {
  const baseRows = tree.count / 2;
  const scale = tree.width / 67;
  const rows = DECORATIONS.slice(0, baseRows + Math.max(0, lightOffset / 2));
  const slots = [-1, 1].flatMap(side => rows.map(([distance, height], row) => {
    const middle = side < 0 ? row === 2 : row === 3 || row === 6;
    const kind = row < baseRows && row % 3 === 1 ? 'bauble' : 'bulb';
    return makeSlot(side, middle ? 6 : Math.round(distance * scale), height, row, kind);
  }).slice(Math.max(0, -lightOffset / 2)));
  for (const [row, [side, distance, height]] of PASS_BULBS.slice(0, pass).entries()) {
    slots.push(makeSlot(side, Math.round(distance * scale), height, baseRows + row, 'bulb'));
  }
  return slots;
}

export function ladderX(side, height) {
  return 180 + side * (65 - Math.round(height / 5));
}

export function ladderReady(worker) {
  return worker.elapsed >= .75 && worker.away === 0 && !worker.risk;
}

function targetDistance(target, x, y) {
  if (target.kind !== 'ladder') return Math.hypot(target.x - x, target.y - y);
  const base = GROUND - 2;
  const height = clamp(base - y, 0, LADDER_HEIGHT);
  const sideDistance = Math.max(0, Math.abs(ladderX(target.ref.side, height) - x) - 6);
  return Math.hypot(sideDistance, base - height - y);
}

export function workerPosition(worker) {
  const { side, elapsed, away, risk } = worker;
  const ladder = 180 + side * 62;
  if (risk) {
    const fall = Math.max(0, risk.age - risk.wobble);
    return {
      x: risk.x + side * fall * 24 + (fall === 0 ? Math.sin(risk.age * 49) * 3 : 0),
      y: Math.min(CREW_BASE, risk.y + (fall ** 2) * FALL_ACCELERATION),
    };
  }
  if (away > 0) return { x: ladder + side * (24 + away * 8), y: CREW_BASE };
  const walk = clamp(elapsed / 1.05, 0, 1);
  const climb = clamp((elapsed - 1.05) / 1.1, 0, 1);
  const descend = clamp((elapsed - 5.14) / .97, 0, 1);
  const y = CREW_BASE - (climb - descend) * worker.height;
  return { x: ladder + side * ((1 - walk) * 42 - (climb - descend) * 13 + descend * 31), y };
}

export function animalPosition(animal) {
  const t = clamp(animal.age / animal.life, 0, 1);
  return {
    x: animal.fromX + (animal.x - animal.fromX) * t,
    y: animal.fromY + (animal.y - animal.fromY) * t ** (animal.kind === 'cat' ? 2 : 1)
      - (animal.kind === 'bird' ? Math.sin(t * Math.PI) * 26 : Math.abs(Math.sin(t * 20)) * 3),
  };
}

export function dropPosition(drop) {
  const progress = clamp(drop.age / drop.life, 0, 1);
  return {
    x: drop.x + Math.sin(progress * 4) * drop.drift,
    y: drop.y + (GROUND - drop.y) * (progress * .32 + progress ** 2 * .68),
  };
}

export function witchPosition(witch) {
  return { x: WIDTH + 34 - witch.age / WITCH_FLIGHT_TIME * (WIDTH + 68), y: 43 + Math.sin(witch.age * 2.1) * 5 };
}

export function sleighPosition(flight) {
  return { x: -32 + flight.age / SLEIGH_FLIGHT_TIME * (WIDTH + 64), y: 26 + Math.sin(flight.age * 2.2) * 7 };
}

export function sleighBoostPosition(boost, elapsed) {
  const progress = clamp(elapsed / SLEIGH_BOOST_SECONDS, 0, 1);
  return { x: boost.x + 6 + 72 * progress + 106 * progress ** 2, y: boost.y + 4 - 34 * progress - 114 * progress ** 2 };
}

export function goblinPosition(goblin) {
  const t = clamp(goblin.age / goblin.travel, 0, 1);
  return {
    x: 180 + goblin.side * (156 + (19 + goblin.lane * 6 - 156) * t),
    y: GROUND - 12 + goblin.lane * 5 - (t < 1 ? Math.abs(Math.sin(goblin.age * 11)) * 3 : 0),
  };
}

export function canUseTool(target, tool) {
  return target.tool === tool || (target.kind === 'bomb' && tool === 'save') || (target.kind === 'sleigh' && tool === 'fix')
    || (target.kind === 'present' && target.bonus && tool === 'whack');
}

export class Game {
  constructor(random = Math.random) {
    this.random = random;
    this.events = [];
    this.score = 0;
    this.prepare(0);
  }

  prepare(index, difficulty = this.difficulty ?? 'normal') {
    this.index = index;
    this.treeIndex = index % TREES.length;
    this.tier = Math.floor(index / TREES.length);
    this.difficulty = difficulty;
    this.profile = DIFFICULTIES[difficulty];
    const tree = TREES[this.treeIndex];
    this.slots = makeSlots(tree, this.profile.lights, this.tier);
    this.tree = { ...tree, count: this.slots.length };
    const repair = REPAIRS[this.tier];
    this.repair = difficulty === 'easy' ? REPAIRS[0] : difficulty === 'hard'
      ? { steps: repair.steps + 1, seconds: repair.seconds + .55 } : repair;
    this.ladderHitLimit = this.tier < 2 || difficulty === 'easy' ? 2 : 1;
    this.time = this.tree.clock + this.profile.seconds - this.tier * 3;
    this.age = 0;
    this.finishAt = 0;
    this.roundPoints = 0;
    this.workers = [-1, 1].map((side) => ({
      side, elapsed: side < 0 ? 0 : -1.55, away: 0, risk: null, placed: false, height: 68 + this.treeIndex * 6,
      ladderHits: 0, warningUntil: 0, reply: null,
    }));
    this.clearHazards();
    this.gifts = 0;
    this.chops = 0;
    this.felledSide = 1;
    this.hazardAt = (7.6 - this.tier * .56) * this.profile.hazardSpacing;
    this.faultAt = difficulty === 'hard' ? 6.3 : Infinity;
    this.santaVisits = difficulty === 'easy' ? 2 : 1;
    this.popupVisits = difficulty === 'easy' ? 3 : 1;
    this.flybyAt = (difficulty === 'easy' ? 4 : 12) + this.random() * (difficulty === 'easy' ? 1 : 4);
    this.popupAt = (difficulty === 'easy' ? 1.8 : 17) + this.random() * (difficulty === 'easy' ? 1 : 5);
    this.witchAt = Infinity;
    this.witchDropsBomb = false;
    this.witchVisits = difficulty === 'hard' ? 2 : 1;
    if (difficulty === 'hard') {
      this.witchAt = 8.2 + this.random() * 3;
      this.witchDropsBomb = true;
    } else if (index === 0 && difficulty === 'normal') {
      this.witchAt = 9.4;
      this.witchDropsBomb = true;
    } else if (this.random() < (difficulty === 'easy' ? .17 : .48)) {
      this.witchAt = (difficulty === 'easy' ? 17 : 10.5) + this.random() * 8;
      this.witchDropsBomb = this.random() < (difficulty === 'easy' ? .4 : .78);
    }
    this.demoWobble = index === 0 && difficulty === 'normal';
    this.nextDrop = .28;
    this.dropCount = 0;
    this.phase = 'menu';
  }

  get ready() { return this.slots.filter((slot) => slot.state === 'ready').length; }
  get totalScore() { return this.score + this.roundPoints; }
  get bonusNext() { return this.treeIndex === TREES.length - 1; }
  get inBonus() { return ['bonus-ready', 'bonus', 'bonus-done', 'victory'].includes(this.phase); }
  get playable() { return this.phase === 'play' || this.phase === 'bonus'; }
  get bombInPlay() { return this.drops.some((drop) => drop.kind === 'bomb'); }
  get goblinsLeft() { return this.raid ? this.raid.pending + this.raid.goblins.length : 0; }
  get flybySteps() { return this.tier + 1; }

  emit(type, detail = {}) { this.events.push({ type, ...detail }); }

  clearHazards() {
    this.animals = [];
    this.drops = [];
    this.flight = null;
    this.sleighBoost = null;
    this.popup = null;
    this.witch = null;
    this.raid = null;
  }

  startTree(index = this.index) {
    this.prepare(index);
    if (this.difficulty === 'hard' || (this.difficulty === 'normal' && (this.treeIndex === 0 || this.tier >= 2))) this.slots[0].state = 'broken';
    if (this.difficulty === 'hard' && this.tier >= 1) this.slots.find(slot => slot.kind === 'bulb' && slot.side === 1).state = 'broken';
    this.phase = 'raising';
    this.emit('raising');
  }

  offerBonus() {
    this.phase = 'bonus-ready';
    this.time = BONUS_TIME;
    this.age = 0;
    this.clearHazards();
    this.chops = 0;
    for (const slot of this.slots) slot.state = 'ready';
  }

  startBonus() {
    this.offerBonus();
    this.roundPoints = 0;
    this.dropCount = 0;
    this.nextDrop = .28;
    this.phase = 'bonus';
    this.emit('bonus-start');
  }

  tick(dt) {
    if (this.phase === 'raising') {
      this.age += dt;
      if (this.age >= SETUP_TIME) {
        this.phase = 'play';
        this.age = 0;
        this.emit('start');
      }
    } else if (this.phase === 'play') {
      this.tickTree(dt);
    } else if (this.phase === 'bonus') {
      this.tickBonus(dt);
    } else if (this.phase === 'finishing') {
      this.age += dt;
      if (this.age >= this.finishAt) this.completeTree();
    } else if (['celebration', 'felled', 'timeout', 'victory'].includes(this.phase)) {
      this.age += dt;
    }
  }

  tickTree(dt) {
    this.age += dt;
    this.time = Math.max(0, this.time - dt);
    if (this.time === 0) {
      this.timeout();
      return;
    }
    this.advanceRepairs(dt);
    for (const worker of this.workers) this.advanceWorker(worker, dt);
    for (const animal of this.animals) {
      animal.age += dt;
      if (animal.age >= animal.life) this.animalHit(animal);
    }
    this.animals = this.animals.filter((animal) => animal.age < animal.life);
    this.advanceDrops(dt);
    this.advanceRaid(dt);
    if (this.phase !== 'play') return;
    const witchWaiting = this.difficulty === 'hard' && this.age >= this.witchAt && this.time > 12;
    if (!this.raid && !this.bombInPlay && !this.witch?.bombPending) {
      if (!witchWaiting) this.scheduleHazards();
      this.schedulePowerFault();
    }
    this.advanceSurprises(dt);
    this.checkClear();
  }

  advanceWorker(worker, dt) {
    if (worker.risk) {
      worker.risk.age += dt;
      if (worker.risk.age >= worker.risk.life) {
        this.returnWorker(worker, 2.4);
        this.loseTime(3, 'Worker missed');
      }
      return;
    }
    if (worker.away > 0) {
      worker.away = Math.max(0, worker.away - dt);
      return;
    }
    worker.elapsed += dt;
    if (!worker.placed && worker.elapsed >= 4.15) {
      worker.placed = true;
      const slot = this.slots.find((item) => item.state === 'empty' && item.side === worker.side);
      if (slot) {
        slot.state = 'ready';
        this.emit('placed', { x: slot.x, y: slot.y });
      }
    }
    if (worker.elapsed >= CYCLE) {
      worker.elapsed -= CYCLE;
      worker.placed = false;
    }
  }

  returnWorker(worker, seconds) {
    worker.risk = null;
    worker.away = seconds;
    worker.elapsed = 0;
    worker.placed = false;
    worker.ladderHits = 0;
    worker.warningUntil = 0;
    worker.reply = null;
  }

  saveWorker(worker) {
    worker.risk = null;
    worker.away = 0;
    worker.elapsed = 2.24;
    worker.ladderHits = 0;
    worker.warningUntil = 0;
    worker.reply = { line: this.pick(RESCUE_LINES), until: this.age + 2.3 };
  }

  hitLadder(worker) {
    worker.ladderHits++;
    worker.reply = null;
    if (worker.ladderHits < this.ladderHitLimit) {
      worker.warningUntil = this.shouldSpeak() ? this.age + 1.65 : 0;
      this.emit('ladder-warning', { text: 'One more hit will break the ladder' });
      return;
    }
    this.wobble(worker, true);
  }

  wobble(worker, broken = false) {
    if (worker.risk || worker.away > 0) return;
    const position = workerPosition(worker);
    worker.warningUntil = 0;
    worker.reply = null;
    if (position.y > GROUND - 25) {
      this.returnWorker(worker, 1.4);
      this.emit('bump', { text: 'Ladder down', ...position });
      return;
    }
    const wobble = this.difficulty === 'easy' ? 2 : 1.15 - this.tier * .1;
    const fall = Math.sqrt((CREW_BASE - position.y) / FALL_ACCELERATION);
    worker.risk = { ...position, broken, age: 0, wobble, life: wobble + fall + .8 - this.tier * .12, speaks: this.shouldSpeak() };
    this.emit('danger', { text: 'Save the worker!', ...position });
  }

  loseTime(seconds, text) {
    this.time = Math.max(0, this.time - seconds);
    this.emit('miss', { text: `${text} · −${seconds}s` });
  }

  scheduleHazards() {
    if (this.demoWobble && this.age >= 13.1 && !this.animals.length && !this.workers.some((worker) => worker.risk)) {
      const worker = this.workers.find((item) => !item.risk && workerPosition(item).y <= GROUND - 29);
      if (worker) {
        this.wobble(worker);
        this.demoWobble = false;
        this.hazardAt = Math.max(this.hazardAt, this.age + 1.65);
      }
    }
    if (this.age < this.hazardAt) return;
    const baseLimit = this.index === 0 ? 1 : this.tier === 3 ? 3 : 2;
    const limit = this.difficulty === 'easy' ? 1 : this.difficulty === 'hard' ? baseLimit + 1 : baseLimit;
    const risks = this.workers.filter((worker) => worker.risk).length;
    if (risks + this.animals.length + this.drops.filter((item) => item.kind === 'decoration').length >= limit) {
      this.hazardAt = this.age + .48;
      return;
    }
    this.hazardAt = this.age + (9.2 - this.treeIndex * .68 - this.tier * .62 + (this.random() - .5) * 1.36) * this.profile.hazardSpacing;
    const kinds = ['squirrel', 'squirrel', 'wobble'];
    const baubles = this.slots.filter((slot) => slot.kind === 'bauble' && slot.state === 'ready');
    const bulbs = this.slots.filter((slot) => slot.kind === 'bulb' && slot.state === 'ready');
    const healthy = this.slots.filter((slot) => slot.state === 'ready');
    if ((this.treeIndex >= 1 || this.difficulty === 'hard') && baubles.length) kinds.push('cat', 'cat');
    if (this.treeIndex >= 2 && healthy.length) kinds.push('fault', 'bird', 'bird');
    if (this.treeIndex >= 3) kinds.push('dog', 'dog');
    const kind = this.index === 0 && this.difficulty === 'normal' && this.age < 9 ? 'squirrel' : this.pick(kinds);
    const available = this.workers.filter((worker) => !worker.risk && worker.away === 0);
    if (kind === 'wobble') {
      const climbing = available.filter((worker) => workerPosition(worker).y <= GROUND - 25);
      if (climbing.length) this.wobble(this.pick(climbing));
      else if (available.length) this.spawnAnimal('squirrel', this.pick(available));
    } else if (kind === 'fault') {
      this.breakSlot(this.pick(bulbs.length ? bulbs : healthy));
    } else if (kind === 'cat' || kind === 'bird') {
      this.spawnAnimal(kind, this.pick(kind === 'cat' ? baubles : bulbs.length ? bulbs : healthy));
    } else if (available.length) {
      this.spawnAnimal(kind, this.pick(available));
    }
  }

  schedulePowerFault() {
    if (this.age < this.faultAt) return;
    this.faultAt = this.age + 7.9 - this.tier * .55 + this.random() * 2.9;
    const available = this.slots.filter(slot => slot.kind === 'bulb' && slot.state === 'ready');
    if (available.length && this.slots.filter(slot => slot.state === 'broken').length < 3) this.breakSlot(this.pick(available));
  }

  pick(items) { return items[Math.floor(this.random() * items.length)]; }

  shouldSpeak() {
    return this.profile.speechChance === 1 || this.random() < this.profile.speechChance;
  }

  spawnAnimal(kind, target) {
    if (!target) return;
    const side = target.side;
    const groundAnimal = kind === 'squirrel' || kind === 'dog';
    const x = groundAnimal ? 180 + side * (kind === 'dog' ? 77 : 63) : target.x;
    const y = groundAnimal ? GROUND - 8 : target.y;
    this.animals.push({
      kind, side, target, x, y, fromX: side < 0 ? 8 : WIDTH - 8,
      fromY: kind === 'bird' ? 47 : GROUND - 8,
      age: 0, life: ((kind === 'bird' ? 4.1 : kind === 'cat' ? 5.2 : 4.8) - this.tier * .28) * this.profile.animalTime,
      speaks: this.shouldSpeak(),
    });
    this.emit('animal', { kind });
  }

  animalHit({ kind, target }) {
    if (kind === 'squirrel') this.wobble(target);
    else if (kind === 'dog') {
      if (target.risk || target.away > 0) return;
      this.returnWorker(target, 3);
      this.emit('bump', { text: 'Worker taking a detour' });
    } else if (target.state === 'ready') {
      if (kind === 'bird') this.breakSlot(target);
      else {
        target.state = 'falling';
        this.drops.push({ kind: 'decoration', slot: target, x: target.x, y: target.y, age: 0, life: 3.25 - this.tier * .25, drift: target.side * 14 });
        this.emit('danger', { text: 'Catch the bauble!', x: target.x, y: target.y });
      }
    }
  }

  breakSlot(slot) {
    slot.state = 'broken';
    slot.repairDone = 0;
    slot.repairLeft = 0;
    this.emit('fault', { text: 'A light needs fixing', x: slot.x, y: slot.y });
  }

  advanceRepairs(dt) {
    for (const slot of this.slots) {
      if (slot.repairLeft <= 0) continue;
      slot.repairLeft = Math.max(0, slot.repairLeft - dt);
      if (slot.repairLeft === 0) this.finishRepairStep(slot);
    }
  }

  finishRepairStep(slot) {
    slot.repairDone++;
    const { x, y } = slot;
    if (slot.repairDone === this.repair.steps) {
      slot.state = 'ready';
      this.emit('fix', { text: 'Fixed!', x, y });
    } else {
      this.emit('fix-step', { text: `Repair ${slot.repairDone}/${this.repair.steps} · Fix again`, x, y });
    }
  }

  advanceDrops(dt) {
    for (const drop of this.drops) {
      drop.age += dt;
      if (drop.age >= drop.life) {
        if (drop.kind === 'decoration') {
          drop.slot.state = 'empty';
          this.loseTime(2, 'Bauble missed');
        } else if (drop.kind === 'bomb' && this.phase === 'play') {
          this.startRaid(dropPosition(drop));
        }
      }
    }
    this.drops = this.drops.filter((drop) => drop.age < drop.life);
  }

  startRaid({ x, y }) {
    const count = this.difficulty === 'hard' ? Math.min(4, this.tier + 2) : this.difficulty === 'easy' ? Math.min(2, this.tier + 1) : this.tier + 1;
    this.raid = { pending: count, nextArrival: .65, side: x < WIDTH / 2 ? -1 : 1, goblins: [] };
    this.emit('raid', { text: 'Goblin Attack!', x, y });
  }

  advanceRaid(dt) {
    if (!this.raid) return;
    const raid = this.raid;
    raid.nextArrival -= dt;
    if (raid.pending > 0 && raid.nextArrival <= 0) {
      const travel = 5.5 - this.tier * .35;
      raid.goblins.push({
        side: raid.side, age: 0, travel, nextChop: travel + .9,
        lane: Math.floor((this.tier + 1 - raid.pending) / 2),
        speech: { line: this.pick(GOBLIN_ARRIVAL_LINES), until: this.shouldSpeak() ? 2.45 : 0 },
      });
      raid.side *= -1;
      raid.pending--;
      raid.nextArrival = 1.25;
    }
    for (const goblin of raid.goblins) {
      goblin.age += dt;
      if (goblin.age < goblin.nextChop) continue;
      goblin.nextChop += CHOP_INTERVAL;
      const line = goblin.speech.line === 'Chop Chop!' ? 'Choppity Chop!' : 'Chop Chop!';
      goblin.speech = { line, until: this.shouldSpeak() ? goblin.age + 1.2 : 0 };
      this.chops++;
      this.emit('chop', { x: 180 + goblin.side * 10, y: GROUND - 13 });
      if (this.chops >= MAX_CHOPS) {
        this.felledSide = -goblin.side;
        this.phase = 'felled';
        this.age = 0;
        this.roundPoints = 0;
        this.clearHazards();
        this.emit('felled');
        return;
      }
    }
  }

  advanceSurprises(dt) {
    const urgent = this.workers.some((worker) => worker.risk);
    if (this.sleighBoost) this.advanceSleighBoost(dt);
    if (this.flight) {
      this.flight.age += dt;
      const dropFractions = [.29, .62];
      if (this.flight.dropped < 2 && this.flight.age >= SLEIGH_FLIGHT_TIME * dropFractions[this.flight.dropped]) {
        const { x } = sleighPosition(this.flight);
        this.spawnDrop('present', clamp(x, 34, WIDTH - 34), 42, 3.8);
        this.flight.dropped++;
      }
      if (this.flight.age >= SLEIGH_FLIGHT_TIME) this.flight = null;
    }
    if (this.popup) {
      this.popup.age += dt;
      if (this.popup.age >= this.popup.life) this.popup = null;
    }
    if (this.witch) {
      this.witch.age += dt;
      if (this.witch.bombPending && this.witch.age >= WITCH_DROP_AT) {
        const { x, y } = witchPosition(this.witch);
        this.spawnDrop('bomb', x, y + 13, 4.2 - .22 * this.tier);
        this.witch.bombPending = false;
        this.emit('bomb', { text: 'Bomb! Whack or Save' });
      }
      if (this.witch.age >= WITCH_FLIGHT_TIME) this.witch = null;
    }
    if (urgent || this.time < 5 || this.witch || this.flight || this.sleighBoost || this.popup || this.raid || this.bombInPlay) return;
    if (this.age >= this.witchAt && this.time > 12) {
      if (this.witchDropsBomb && (this.animals.length || this.drops.length)) return;
      this.witchVisits--;
      this.witchAt = this.witchVisits > 0 ? this.age + 17 + this.random() * 5 : Infinity;
      this.witch = { age: 0, bombPending: this.witchDropsBomb, hits: 0, speaks: this.shouldSpeak() };
      this.emit('witch');
    } else if (this.age >= this.flybyAt) {
      this.santaVisits--;
      this.flybyAt = this.santaVisits > 0 ? this.age + 7.1 : Infinity;
      this.flight = { age: 0, dropped: 0, assists: 0, speaks: this.shouldSpeak() };
      this.emit('surprise', { text: 'Santa flyby · Save or Fix his sleigh' });
    } else if (this.age >= this.popupAt) {
      this.popupVisits--;
      this.popupAt = this.popupVisits > 0 ? this.age + 4.7 : Infinity;
      const santa = this.random() < (this.difficulty === 'easy' ? .28 : .5);
      this.spawnPopup(santa ? 'santa' : 'elf');
    }
  }

  advanceSleighBoost(dt) {
    const boost = this.sleighBoost;
    boost.age += dt;
    while (boost.sent < BOOST_PRESENTS) {
      const at = .035 + boost.sent * BOOST_PRESENT_INTERVAL;
      if (boost.age < at) break;
      const { y } = sleighBoostPosition(boost, at);
      const x = boost.giftStart + boost.giftStep * boost.sent;
      this.spawnDrop('present', x, clamp(y + 9, 14, 54), 3.9 + boost.sent * .14);
      boost.sent++;
    }
    if (boost.age >= SLEIGH_BOOST_SECONDS) this.sleighBoost = null;
  }

  spawnPopup(kind, elfX) {
    const santa = kind === 'santa';
    this.popup = santa
      ? { kind, x: 48, y: 117, age: 0, life: 4.3, line: 'Ho Ho Ho!' }
      : { kind, x: elfX ?? this.pick([85, 280, 305]), y: 209, age: 0, life: 4.1, line: this.pick(ELF_LINES) };
    this.popup.speaks = this.shouldSpeak();
    this.emit('surprise', { text: santa ? 'Santa needs a hand!' : 'Peekaboo elf!' });
  }

  spawnDrop(kind, x, y, life) {
    this.drops.push({ kind, x, y, age: 0, life, drift: (this.random() - .5) * 22, color: this.pick([0, 1, 2, 3]) });
  }

  tickBonus(dt) {
    this.age += dt;
    this.time = Math.max(0, BONUS_TIME - this.age);
    this.advanceDrops(dt);
    if (this.age >= this.nextDrop && this.time > 1.4) {
      const kind = this.dropCount++ % 3 === 1 ? 'bomb' : 'present';
      this.spawnDrop(kind, this.pick([96, 129, 163, 197, 231, 264]), 14, 3.3 + this.random() * .75);
      this.nextDrop = this.age + .85 + this.random() * .28;
    }
    if (this.time === 0) {
      const earned = this.roundPoints;
      this.score += earned;
      this.roundPoints = 0;
      this.drops = [];
      this.phase = this.index === STAGES - 1 ? 'victory' : 'bonus-done';
      if (this.phase === 'victory') this.age = 0;
      this.emit('bonus-clear', { earned });
    }
  }

  targets() {
    if (!this.playable) return [];
    const targets = [];
    if (this.witch) {
      const { x, y } = witchPosition(this.witch);
      if (x >= 12 && x <= WIDTH - 12) targets.push({ kind: 'witch', ref: this.witch, x, y: y - 3, size: 19, label: `Witch · ${this.witch.hits} of ${this.flybySteps} hits` });
    }
    if (this.flight && this.flight.assists < this.flybySteps) {
      const { x, y } = sleighPosition(this.flight);
      if (x >= 12 && x <= WIDTH - 12) targets.push({ kind: 'sleigh', ref: this.flight, x: x - 6, y: y - 4, size: 19, label: `Santa's sleigh · ${this.flight.assists} of ${this.flybySteps} assists` });
    }
    for (const animal of this.animals) targets.push({ kind: 'animal', ref: animal, ...animalPosition(animal), size: 17, label: ANIMAL_LABELS[animal.kind] });
    if (this.phase === 'play') for (const worker of this.workers) {
      if (worker.risk) targets.push({ kind: 'worker', ref: worker, ...workerPosition(worker), size: 19, label: 'Worker in danger' });
      else if (ladderReady(worker)) targets.push({ kind: 'ladder', ref: worker, x: ladderX(worker.side, 48), y: GROUND - 50, size: 8, label: 'Crew ladder' });
    }
    for (const drop of this.drops) targets.push({ kind: drop.kind, ref: drop, bonus: this.phase === 'bonus', ...dropPosition(drop), size: drop.kind === 'bomb' ? 18 : 14, label: DROP_LABELS[drop.kind] });
    for (const goblin of this.raid?.goblins ?? []) targets.push({ kind: 'goblin', ref: goblin, ...goblinPosition(goblin), size: 17, label: 'Goblin' });
    if (this.popup) targets.push({ ...this.popup, ref: this.popup, size: 16, label: this.popup.kind === 'santa' ? 'Santa in the chimney' : 'Peekaboo elf' });
    for (const slot of this.slots) if (slot.state === 'broken') {
      const label = slot.repairLeft > 0 ? 'Repair in progress' : this.repair.steps === 1
        ? 'Broken decoration' : `Broken decoration · ${slot.repairDone} of ${this.repair.steps} repair steps`;
      targets.push({ kind: 'broken', ref: slot, x: slot.x, y: slot.y, size: 8, label });
    }
    return targets.map((target) => ({ ...target, tool: TOOLS[target.kind] }));
  }

  use(tool, x, y, radius = 0) {
    if (!this.playable) return false;
    const hits = this.targets().map((target) => ({ target, distance: targetDistance(target, x, y) }))
      .filter(({ target, distance }) => distance <= Math.max(radius, target.size))
      .sort((a, b) => Number(a.target.kind === 'ladder') - Number(b.target.kind === 'ladder') || a.distance - b.distance);
    const hit = hits.find(({ target }) => canUseTool(target, tool))?.target;
    if (!hit) {
      const nearby = hits.find(({ target }) => target.kind !== 'ladder')?.target;
      const hint = nearby?.kind === 'bomb' ? 'Whack or Save' : nearby?.kind === 'sleigh' ? 'Save or Fix' : nearby?.tool;
      this.emit('invalid', { x, y, text: hint ? `Try ${hint}` : undefined });
      return false;
    }
    if (hit.kind === 'broken' && hit.ref.repairLeft > 0) {
      this.emit('repair-wait', { text: 'Repair in progress' });
      return false;
    }
    this.resolve(hit, tool);
    if (this.phase === 'play') this.checkClear();
    return true;
  }

  resolve({ kind, ref, x, y }, tool) {
    let detail = { x, y };
    let effect = TOOLS[kind];
    if (kind === 'broken') {
      if (this.repair.seconds > 0) {
        ref.repairLeft = this.repair.seconds;
        this.emit('repair-start', { text: 'Repair started', x, y });
      } else this.finishRepairStep(ref);
      return;
    } else if (kind === 'ladder') {
      this.hitLadder(ref);
      return;
    } else if (kind === 'witch') {
      ref.hits++;
      if (ref.hits < this.flybySteps) detail.text = `Broom hits · ${ref.hits}/${this.flybySteps}`;
      else {
        this.witch = null;
        this.flybyAt = Math.max(this.flybyAt, this.age + 2.3);
        effect = 'witch-escape';
        detail.text = 'Broomstick burst!';
      }
    } else if (kind === 'sleigh') {
      ref.assists++;
      effect = tool;
      if (ref.assists < this.flybySteps) detail.text = `Sleigh help · ${ref.assists}/${this.flybySteps}`;
      else {
        this.roundPoints += SLEIGH_POINTS;
        if (tool === 'fix') {
          this.flight = null;
          const giftStart = clamp(x + 6, 55, WIDTH - 55);
          const giftStep = giftStart > WIDTH - 155 ? -25 : 25;
          this.sleighBoost = { x, y, age: 0, sent: 0, giftStart, giftStep };
          effect = 'santa-boost';
          detail.text = `Rocket boost! · +${SLEIGH_POINTS}`;
        } else {
          effect = 'gift';
          detail.text = `Santa saved! · +${SLEIGH_POINTS}`;
        }
      }
    } else if (kind === 'animal') {
      this.animals = this.animals.filter((animal) => animal !== ref);
      detail = { ...detail, animal: ref.kind, side: ref.side, text: 'Shoo!' };
    } else if (kind === 'goblin') {
      this.raid.goblins = this.raid.goblins.filter((goblin) => goblin !== ref);
      detail.text = 'Goblin chased off!';
      if (!this.goblinsLeft) {
        this.raid = null;
        this.hazardAt = Math.max(this.hazardAt, this.age + 1.3);
        detail.text = 'Raid repelled!';
      }
    } else if (kind === 'worker') {
      this.saveWorker(ref);
      detail.text = 'Worker safe!';
    } else if (kind === 'santa' || kind === 'elf') {
      this.popup = null;
      const points = kind === 'santa' ? 100 : 75;
      this.roundPoints += points;
      if (kind === 'elf') this.gifts++;
      detail.text = `${kind === 'santa' ? 'Santa' : 'Elf'} saved · +${points}`;
      effect = 'gift';
    } else {
      this.drops = this.drops.filter((drop) => drop !== ref);
      if (this.phase === 'bonus') {
        this.resolveBonusDrop(kind, tool, x, y);
        return;
      }
      if (kind === 'decoration') {
        ref.slot.state = 'ready';
        detail.text = 'Bauble saved!';
      } else if (kind === 'bomb') {
        effect = tool === 'save' ? 'fireworks' : 'burst';
        detail.text = tool === 'save' ? 'Fireworks!' : 'Boom!';
      } else {
        this.roundPoints += 100;
        this.gifts++;
        const slot = this.phase === 'play' ? this.slots.find((item) => item.state === 'empty') : null;
        if (slot) {
          slot.state = 'ready';
          this.emit('placed', { x: slot.x, y: slot.y });
        }
        detail.text = slot ? 'Gift · +1 ready · +100' : 'Gift · +100';
        effect = 'gift';
      }
    }
    this.emit(effect, detail);
  }

  resolveBonusDrop(kind, tool, x, y) {
    if (kind === 'bomb' && tool === 'save') {
      const { radius, penalty } = BONUS_BOMB_RULES[this.difficulty];
      const before = this.drops.length;
      if (radius) this.drops = this.drops.filter(drop => {
        if (drop.kind !== 'present') return true;
        const position = dropPosition(drop);
        return Math.hypot(position.x - x, position.y - y) > radius;
      });
      const lost = before - this.drops.length;
      const deduction = Math.min(penalty, this.totalScore);
      this.roundPoints -= deduction;
      const result = ['Boom!'];
      if (lost) result.push(`${lost} ${lost === 1 ? 'present' : 'presents'} lost`);
      if (deduction) result.push(`−${deduction} points`);
      this.emit('burst', { x, y, radius, text: result.join(' · ') });
    } else if (kind === 'present' && tool === 'whack') {
      this.emit('burst', { x, y, text: 'Present popped!' });
    } else {
      const points = kind === 'present' ? 100 : 25;
      this.roundPoints += points;
      this.emit('fireworks', { x, y, text: `Fireworks! · +${points}` });
    }
  }

  timeout() {
    this.time = 0;
    this.phase = 'timeout';
    this.age = 0;
    this.roundPoints = 0;
    this.clearHazards();
    this.emit('timeout');
  }

  checkClear() {
    if (this.time <= 0) {
      this.timeout();
      return;
    }
    if (this.ready !== this.slots.length || this.workers.some((worker) => worker.risk) || this.bombInPlay || this.raid || this.sleighBoost) return;
    this.finishAt = Math.max(...this.workers.map(worker => worker.reply?.until ?? 0));
    if (this.finishAt > this.age) {
      this.clearHazards();
      this.phase = 'finishing';
    } else this.completeTree();
  }

  completeTree() {
    const earned = this.roundPoints + Math.floor(this.time) * 10;
    this.score += earned;
    this.roundPoints = 0;
    this.phase = 'celebration';
    this.age = 0;
    this.clearHazards();
    this.emit('clear', { earned });
  }
}
