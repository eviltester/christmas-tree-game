import { Game, clamp } from './game.mjs';

const LESSONS = [
  {
    tree: 0, title: 'Fix the lights', help: 'Choose Fix and tap or click the flashing light.', duration: 5,
    setup: game => { game.slots[2].state = 'broken'; },
    timeline: [{ at: 2.3, tool: 'fix', target: 'broken' }],
  },
  {
    tree: 1, title: 'Whack the animals', help: 'Shoo animals away before they reach the tree.', duration: 5,
    timeline: [
      { at: .5, start: game => game.spawnAnimal('squirrel', game.workers[1]) },
      { at: 2.9, tool: 'whack', target: 'animal' },
    ],
  },
  {
    tree: 2, title: 'Save the crew', help: 'Use Save when a worker slips or falls.', duration: 5.2,
    timeline: [
      { at: .6, start: game => game.wobble(game.workers[0]) },
      { at: 2.45, tool: 'save', target: 'worker' },
    ],
  },
  {
    tree: 3, title: 'Help Santa’s sleigh', help: 'Save or Fix for points. A final Fix launches a shower of gifts.', duration: 5, airborne: true,
    timeline: [
      { at: .24, start: game => { game.flybyAt = game.age; } },
      { at: 2.65, tool: 'fix', target: 'sleigh' },
    ],
  },
  {
    tree: 0, title: 'Whack the witch', help: 'Fill the hit dots to break her broom before she drops a bomb.', duration: 6.4, airborne: true,
    timeline: [
      { at: .2, start: game => { game.witchAt = game.age; game.witchDropsBomb = true; } },
      { at: 2.12, tool: 'whack', target: 'witch' },
    ],
  },
  {
    tree: 1, title: 'Stop the goblins', help: 'A missed bomb summons goblins. Whack them before they chop the tree.', duration: 6.25,
    timeline: [
      { at: .15, start: game => { game.spawnDrop('bomb', 239, 61, 3.8); game.drops.at(-1).age = 1.6; } },
      { at: 4.1, tool: 'whack', target: 'goblin' },
    ],
  },
  {
    tree: 2, title: 'Save the holiday pop-ups', help: 'Save peeking elves and chimney Santa for bonus points.', duration: 6.6,
    timeline: [
      { at: .35, start: game => game.spawnPopup('elf', 280) },
      { at: 2, tool: 'save', target: 'elf' },
      { at: 2.8, start: game => game.spawnPopup('santa') },
      { at: 4.85, tool: 'save', target: 'santa' },
    ],
  },
  { tree: 3, title: 'Beat the clock', help: 'Fill the star by getting every light ready.', duration: 5.6, finish: true, timeline: [] },
];
const TOOL_START = { fix: [303, 131], whack: [57, 87], save: [303, 87] };

export class AttractDemo {
  constructor() {
    this.game = new Game(() => .5);
    this.open(0);
  }

  get tool() {
    return this.lesson.timeline.find(cue => cue.tool)?.tool;
  }

  open(index) {
    this.index = index;
    this.lesson = LESSONS[index];
    this.elapsed = 0;
    this.nextCue = 0;
    const { tree, finish, setup } = this.lesson;
    const game = this.game;
    game.prepare(tree);
    game.phase = 'play';
    game.time = 35 - tree * 7;
    game.demoWobble = false;
    game.hazardAt = game.faultAt = game.flybyAt = game.popupAt = game.witchAt = Infinity;
    game.events.length = 0;
    game.workers[0].elapsed = finish ? 1.35 : 2.65;
    game.workers[1].elapsed = 3.3;
    const ready = finish ? game.slots.length : Math.ceil(game.slots.length / 2);
    game.slots.slice(0, ready).forEach(slot => { slot.state = 'ready'; });
    if (finish) game.slots[2].state = 'empty';
    setup?.(game);
  }

  tick(dt) {
    this.elapsed += dt;
    if (this.elapsed >= this.lesson.duration) {
      this.open((this.index + 1) % LESSONS.length);
      return;
    }
    this.game.tick(dt);
    const timeline = this.lesson.timeline;
    while (timeline[this.nextCue]?.at <= this.elapsed) {
      const cue = timeline[this.nextCue++];
      if (cue.start) cue.start(this.game);
      else {
        const hit = this.target(cue.target);
        if (hit) this.game.use(cue.tool, hit.x, hit.y);
      }
    }
  }

  target(kind) {
    return this.game.targets().find(target => target.kind === kind);
  }

  cue(reduced) {
    const next = this.lesson.timeline[this.nextCue];
    const target = next?.target && this.target(next.target);
    if (!target) return null;
    const { tool, at } = next;
    const cue = { lamp: target.kind === 'broken' ? target : null };
    if (this.elapsed < at - .95) return cue;
    const [startX, startY] = TOOL_START[tool];
    const travel = reduced ? 1 : clamp((this.elapsed - at + .95) / .95, 0, 1);
    cue.pointer = {
      tool,
      x: startX + (target.x + 8 - startX) * travel,
      y: startY + (target.y + 8 - startY) * travel,
    };
    return cue;
  }
}
