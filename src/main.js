import * as THREE from "three";
import "./styles.css";

const canvas = document.querySelector("#game-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b12);
scene.fog = new THREE.FogExp2(0x070b12, 0.022);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(0, 17, 26);

const clock = new THREE.Clock();
const keys = new Set();
const projectiles = [];
const effects = [];
const floaters = [];
const tmpVec = new THREE.Vector3();
const tmpVec2 = new THREE.Vector3();

const ARENA_RADIUS = 28;
const state = {
  mode: "AI",
  startedAt: 0,
  gameOver: false,
  winner: "",
  time: 0
};

const SPELLS = [
  {
    id: "stupefy",
    name: "Stupefy",
    key: "1",
    pvpKey: "i",
    cost: 10,
    cooldown: 0.65,
    color: 0xff4d55,
    damage: 16,
    speed: 22,
    radius: 0.48,
    knockback: 4,
    description: "Fast crimson bolt"
  },
  {
    id: "glacius",
    name: "Glacius",
    key: "2",
    pvpKey: "o",
    cost: 18,
    cooldown: 2.6,
    color: 0x63c9ff,
    damage: 10,
    speed: 16,
    radius: 0.62,
    knockback: 2,
    slow: 2.5,
    description: "Slow and chill"
  },
  {
    id: "protego",
    name: "Protego",
    key: "3",
    pvpKey: "p",
    cost: 24,
    cooldown: 5.4,
    color: 0xffdc79,
    duration: 2.15,
    description: "Shield charm"
  },
  {
    id: "apparate",
    name: "Apparate",
    key: "4",
    pvpKey: "l",
    cost: 28,
    cooldown: 6.2,
    color: 0xa988ff,
    range: 8,
    description: "Blink dash"
  }
];

const ui = {
  spellGrid: document.querySelector("#spell-grid"),
  playerHpText: document.querySelector("#player-hp-text"),
  playerHpBar: document.querySelector("#player-hp-bar"),
  playerManaText: document.querySelector("#player-mana-text"),
  playerManaBar: document.querySelector("#player-mana-bar"),
  enemyName: document.querySelector("#enemy-name"),
  enemyHpText: document.querySelector("#enemy-hp-text"),
  enemyHpBar: document.querySelector("#enemy-hp-bar"),
  message: document.querySelector("#message"),
  modeToggle: document.querySelector("#mode-toggle"),
  restart: document.querySelector("#restart")
};

const materials = {
  ground: makeMat(0x29332a, 0.9),
  stone: makeMat(0x5b6070, 0.8),
  darkStone: makeMat(0x303844, 0.85),
  gold: makeMat(0xf0bf5b, 1),
  ember: makeMat(0xff9b42, 1),
  leaf: makeMat(0x234d3a, 0.9),
  trunk: makeMat(0x6a4b32, 0.85),
  white: makeMat(0xf5e7d0, 0.9),
  black: makeMat(0x17151d, 0.9)
};

const arena = createArena();
scene.add(arena);

const player = createFighter({
  name: "You",
  robe: 0x313b88,
  accent: 0xf1c85d,
  position: new THREE.Vector3(-8, 0, 2),
  isPlayer: true
});

const enemy = createFighter({
  name: "AI Rival",
  robe: 0x7d2338,
  accent: 0x66d3c4,
  position: new THREE.Vector3(8, 0, -2),
  isPlayer: false
});

scene.add(player.group, enemy.group);
buildSpellHud();
bindEvents();
showMessage("Defeat the rival wizard", "Use spells, shields, and blink movement to control the arena.", false);
animate();

function makeMat(color, roughness = 0.8, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: options.metalness ?? 0.02,
    flatShading: true,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0
  });
}

function createArena() {
  const group = new THREE.Group();

  const hemi = new THREE.HemisphereLight(0xdde9ff, 0x15201b, 1.45);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0xe8f0ff, 2.2);
  moon.position.set(-15, 28, 12);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -38;
  moon.shadow.camera.right = 38;
  moon.shadow.camera.top = 38;
  moon.shadow.camera.bottom = -38;
  scene.add(moon);

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(ARENA_RADIUS, ARENA_RADIUS, 0.65, 12), materials.ground);
  floor.receiveShadow = true;
  floor.position.y = -0.35;
  group.add(floor);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(ARENA_RADIUS + 0.1, 0.32, 6, 36), materials.darkStone);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  ring.receiveShadow = true;
  group.add(ring);

  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const radius = ARENA_RADIUS + 1.5 + (i % 2) * 0.35;
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.34 + Math.random() * 0.28, 2.2),
      i % 3 === 0 ? materials.stone : materials.darkStone
    );
    block.position.set(Math.cos(angle) * radius, 0.08, Math.sin(angle) * radius);
    block.rotation.y = -angle + Math.PI / 2;
    block.castShadow = true;
    block.receiveShadow = true;
    group.add(block);
  }

  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + i * (Math.PI / 2);
    const tower = createTower();
    tower.position.set(Math.cos(angle) * 33, 0, Math.sin(angle) * 33);
    tower.rotation.y = -angle;
    group.add(tower);
  }

  for (let i = 0; i < 7; i++) {
    const angle = i * 0.92 + 0.3;
    const r = 17 + (i % 3) * 2.2;
    const crystal = createCrystal(i % 2 ? 0x69d7ff : 0xcda4ff);
    crystal.position.set(Math.cos(angle) * r, 1.2, Math.sin(angle) * r);
    group.add(crystal);
    floaters.push({ group: crystal, baseY: crystal.position.y, phase: i * 0.8, spin: 0.45 + i * 0.03 });
  }

  for (let i = 0; i < 9; i++) {
    const angle = i * 0.7 + 0.1;
    const r = 22 + (i % 2) * 5;
    const tree = createLowPolyTree();
    tree.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    tree.scale.setScalar(0.8 + (i % 3) * 0.12);
    group.add(tree);
  }

  for (let i = 0; i < 22; i++) {
    const candle = createCandle();
    const angle = (i / 22) * Math.PI * 2;
    const r = 8 + (i % 5) * 3.4;
    candle.position.set(Math.cos(angle) * r, 4.6 + (i % 4) * 0.45, Math.sin(angle) * r);
    group.add(candle);
    floaters.push({ group: candle, baseY: candle.position.y, phase: i, spin: 0.25 });
  }

  const stars = new THREE.Group();
  for (let i = 0; i < 90; i++) {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.04 + Math.random() * 0.05, 0), materials.gold);
    star.position.set((Math.random() - 0.5) * 95, 18 + Math.random() * 40, (Math.random() - 0.5) * 95);
    stars.add(star);
  }
  group.add(stars);

  return group;
}

function createTower() {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 12, 7), materials.darkStone);
  base.position.y = 5.8;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5.2, 7), makeMat(0x27335a, 0.86));
  roof.position.y = 14.4;
  roof.castShadow = true;
  group.add(roof);

  const windowMat = makeMat(0xffca6d, 0.45, { emissive: 0xff8d30, emissiveIntensity: 1.1 });
  for (let i = 0; i < 3; i++) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.72), windowMat);
    window.position.set(0, 4.2 + i * 2.6, 3.02);
    group.add(window);
  }
  return group;
}

function createCrystal(color) {
  const group = new THREE.Group();
  const mat = makeMat(color, 0.32, { emissive: color, emissiveIntensity: 0.45 });
  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), mat);
  shard.castShadow = true;
  group.add(shard);
  const glow = new THREE.PointLight(color, 1.2, 8);
  glow.position.y = 0.2;
  group.add(glow);
  return group;
}

function createCandle() {
  const group = new THREE.Group();
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.55, 6), materials.white);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.34, 6),
    makeMat(0xffa23d, 0.4, { emissive: 0xff832e, emissiveIntensity: 1.7 })
  );
  flame.position.y = 0.46;
  group.add(wax, flame);
  const glow = new THREE.PointLight(0xffa23d, 0.38, 5);
  glow.position.y = 0.35;
  group.add(glow);
  return group;
}

function createLowPolyTree() {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.8, 5), materials.trunk);
  trunk.position.y = 0.85;
  trunk.castShadow = true;
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 0), materials.leaf);
  crown.position.y = 2.15;
  crown.scale.set(1, 1.25, 1);
  crown.castShadow = true;
  group.add(trunk, crown);
  return group;
}

function createWizard(robeColor, accentColor) {
  const group = new THREE.Group();
  const robeMat = makeMat(robeColor, 0.85);
  const accentMat = makeMat(accentColor, 0.55);
  const skinMat = makeMat(0xc99163, 0.8);
  const darkMat = makeMat(0x161218, 0.8);

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.86, 2.3, 7), robeMat);
  body.position.y = 1.18;
  body.castShadow = true;
  group.add(body);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 0.16), accentMat);
  sash.position.set(0, 1.16, 0.77);
  sash.rotation.z = -0.25;
  group.add(sash);

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), skinMat);
  head.position.y = 2.62;
  head.castShadow = true;
  group.add(head);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.09, 16), darkMat);
  brim.position.y = 3.02;
  brim.castShadow = true;
  group.add(brim);

  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.18, 7), darkMat);
  hat.position.y = 3.58;
  hat.rotation.z = 0.14;
  hat.castShadow = true;
  group.add(hat);

  const leftArm = createArm(robeMat);
  leftArm.position.set(-0.64, 1.68, 0.03);
  leftArm.rotation.z = 0.65;
  group.add(leftArm);

  const rightArm = createArm(robeMat);
  rightArm.position.set(0.64, 1.68, 0.03);
  rightArm.rotation.z = -0.65;
  group.add(rightArm);

  const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 5), makeMat(0x7a5233, 0.7));
  wand.position.set(0.92, 1.6, 0.72);
  wand.rotation.set(Math.PI / 2.7, 0, -0.25);
  wand.castShadow = true;
  group.add(wand);

  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 8),
    makeMat(accentColor, 0.35, { emissive: accentColor, emissiveIntensity: 0.8 })
  );
  tip.position.set(1.05, 1.22, 1.22);
  group.add(tip);

  const cape = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.9, 7, 1, true), makeMat(0x090b12, 0.88));
  cape.position.set(0, 1.05, -0.38);
  cape.rotation.x = -0.18;
  group.add(cape);

  group.userData = { body, wand, tip, leftArm, rightArm, robeMat, accentMat };
  return group;
}

function createArm(material) {
  const group = new THREE.Group();
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 1.04, 6), material);
  sleeve.rotation.x = Math.PI / 2;
  sleeve.position.z = 0.28;
  sleeve.castShadow = true;
  group.add(sleeve);
  return group;
}

function createFighter({ name, robe, accent, position, isPlayer }) {
  const group = createWizard(robe, accent);
  group.position.copy(position);
  return {
    name,
    group,
    isPlayer,
    maxHp: 100,
    hp: 100,
    maxMana: 100,
    mana: 100,
    manaRegen: 16,
    speed: 8.2,
    radius: 1.05,
    cooldowns: Object.fromEntries(SPELLS.map((spell) => [spell.id, 0])),
    shieldUntil: 0,
    slowedUntil: 0,
    disarmedUntil: 0,
    hitFlashUntil: 0,
    aiThink: 0,
    aiStrafe: 1,
    facing: new THREE.Vector3(isPlayer ? 1 : -1, 0, 0),
    velocity: new THREE.Vector3()
  };
}

function buildSpellHud() {
  ui.spellGrid.innerHTML = "";
  for (const spell of SPELLS) {
    const card = document.createElement("article");
    card.className = "spell";
    card.dataset.spell = spell.id;
    card.innerHTML = `
      <span class="key">${spell.key}</span>
      <b>${spell.name}</b>
      <small>${spell.description}</small>
      <span class="cooldown"></span>
    `;
    ui.spellGrid.appendChild(card);
  }
}

function bindEvents() {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      event.preventDefault();
    }
    if (!keys.has(key)) {
      handleCastKey(key);
    }
    keys.add(key);
  });

  window.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  ui.modeToggle.addEventListener("click", () => {
    state.mode = state.mode === "AI" ? "PVP" : "AI";
    ui.modeToggle.textContent = state.mode === "AI" ? "AI Rival" : "Local PvP";
    resetDuel();
  });

  ui.restart.addEventListener("click", resetDuel);
}

function handleCastKey(key) {
  if (state.gameOver) {
    if (key === "enter") resetDuel();
    return;
  }

  const playerSpell = SPELLS.find((spell) => spell.key === key);
  if (playerSpell) {
    castSpell(player, enemy, playerSpell);
    return;
  }

  if (state.mode === "PVP") {
    const enemySpell = SPELLS.find((spell) => spell.pvpKey === key);
    if (enemySpell) castSpell(enemy, player, enemySpell);
  }
}

function resetDuel() {
  state.gameOver = false;
  state.winner = "";
  state.startedAt = state.time;
  projectiles.splice(0).forEach((item) => scene.remove(item.mesh));
  effects.splice(0).forEach((item) => scene.remove(item.mesh));
  resetFighter(player, new THREE.Vector3(-8, 0, 2), new THREE.Vector3(1, 0, 0));
  resetFighter(enemy, new THREE.Vector3(8, 0, -2), new THREE.Vector3(-1, 0, 0));
  enemy.name = state.mode === "AI" ? "AI Rival" : "Player 2";
  showMessage(state.mode === "AI" ? "AI rival engaged" : "Local PvP engaged", "First wizard to empty the other health bar wins.", false);
}

function resetFighter(fighter, position, facing) {
  fighter.hp = fighter.maxHp;
  fighter.mana = fighter.maxMana;
  fighter.shieldUntil = 0;
  fighter.slowedUntil = 0;
  fighter.disarmedUntil = 0;
  fighter.hitFlashUntil = 0;
  fighter.velocity.set(0, 0, 0);
  fighter.facing.copy(facing);
  fighter.group.position.copy(position);
  fighter.group.rotation.y = Math.atan2(facing.x, facing.z);
  for (const spell of SPELLS) fighter.cooldowns[spell.id] = 0;
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.033);
  state.time += delta;

  update(delta);
  renderer.render(scene, camera);
}

function update(delta) {
  updateFighter(player, enemy, delta);
  if (state.mode === "AI") {
    updateAI(enemy, player, delta);
  } else {
    updateFighter(enemy, player, delta, true);
  }

  updateCooldowns(player, delta);
  updateCooldowns(enemy, delta);
  updateProjectiles(delta);
  updateEffects(delta);
  updateFloaters(delta);
  updateWizardAnimation(player, delta);
  updateWizardAnimation(enemy, delta);
  updateCamera(delta);
  updateUI();
}

function updateFighter(fighter, target, delta, usePvpControls = false) {
  if (state.gameOver) return;

  const move = tmpVec.set(0, 0, 0);
  if (usePvpControls) {
    if (keys.has("arrowup")) move.z -= 1;
    if (keys.has("arrowdown")) move.z += 1;
    if (keys.has("arrowleft")) move.x -= 1;
    if (keys.has("arrowright")) move.x += 1;
  } else if (fighter.isPlayer) {
    if (keys.has("w")) move.z -= 1;
    if (keys.has("s")) move.z += 1;
    if (keys.has("a")) move.x -= 1;
    if (keys.has("d")) move.x += 1;
  }

  if (move.lengthSq() > 0) {
    move.normalize();
    const speedMod = fighter.slowedUntil > state.time ? 0.48 : 1;
    fighter.group.position.addScaledVector(move, fighter.speed * speedMod * delta);
  }

  clampToArena(fighter);
  faceTarget(fighter, target, delta);
  fighter.mana = Math.min(fighter.maxMana, fighter.mana + fighter.manaRegen * delta);
}

function updateAI(ai, target, delta) {
  if (state.gameOver) return;

  ai.aiThink -= delta;
  if (ai.aiThink <= 0) {
    ai.aiThink = 0.55 + Math.random() * 0.65;
    ai.aiStrafe = Math.random() > 0.5 ? 1 : -1;
  }

  const toTarget = tmpVec.copy(target.group.position).sub(ai.group.position);
  const distance = toTarget.length();
  const dir = toTarget.normalize();
  const side = tmpVec2.set(-dir.z, 0, dir.x).multiplyScalar(ai.aiStrafe);
  const desired = new THREE.Vector3();

  if (distance > 15) desired.add(dir);
  if (distance < 7) desired.addScaledVector(dir, -1.2);
  desired.addScaledVector(side, 0.82);

  if (desired.lengthSq() > 0) {
    desired.normalize();
    const speedMod = ai.slowedUntil > state.time ? 0.48 : 1;
    ai.group.position.addScaledVector(desired, ai.speed * 0.72 * speedMod * delta);
  }

  clampToArena(ai);
  faceTarget(ai, target, delta);
  ai.mana = Math.min(ai.maxMana, ai.mana + ai.manaRegen * delta);

  if (ai.hp < 35 && ai.cooldowns.protego <= 0 && ai.mana >= 24 && Math.random() < 0.018) {
    castSpell(ai, target, SPELLS[2]);
  } else if (distance < 8 && ai.cooldowns.apparate <= 0 && ai.mana >= 28 && Math.random() < 0.012) {
    castSpell(ai, target, SPELLS[3]);
  } else if (distance < 24 && Math.random() < 0.035) {
    castSpell(ai, target, Math.random() > 0.62 ? SPELLS[1] : SPELLS[0]);
  }
}

function faceTarget(fighter, target, delta) {
  const direction = target.group.position.clone().sub(fighter.group.position);
  direction.y = 0;
  if (direction.lengthSq() < 0.001) return;
  direction.normalize();
  fighter.facing.lerp(direction, 1 - Math.pow(0.001, delta));
  fighter.group.rotation.y = Math.atan2(fighter.facing.x, fighter.facing.z);
}

function clampToArena(fighter) {
  const pos = fighter.group.position;
  pos.y = 0;
  const flat = tmpVec.set(pos.x, 0, pos.z);
  const max = ARENA_RADIUS - fighter.radius;
  if (flat.length() > max) {
    flat.setLength(max);
    pos.x = flat.x;
    pos.z = flat.z;
  }
}

function updateCooldowns(fighter, delta) {
  for (const spell of SPELLS) {
    fighter.cooldowns[spell.id] = Math.max(0, fighter.cooldowns[spell.id] - delta);
  }
}

function castSpell(caster, target, spell) {
  if (state.gameOver) return false;
  if (caster.mana < spell.cost || caster.cooldowns[spell.id] > 0 || caster.disarmedUntil > state.time) {
    pulseWand(caster, 0x777777);
    return false;
  }

  caster.mana -= spell.cost;
  caster.cooldowns[spell.id] = spell.cooldown;

  if (spell.id === "protego") {
    caster.shieldUntil = state.time + spell.duration;
    addShield(caster, spell.color, spell.duration);
    pulseWand(caster, spell.color);
    return true;
  }

  if (spell.id === "apparate") {
    blink(caster, spell);
    return true;
  }

  launchProjectile(caster, target, spell);
  pulseWand(caster, spell.color);
  return true;
}

function launchProjectile(caster, target, spell) {
  const start = caster.group.position.clone().add(new THREE.Vector3(0, 1.45, 0)).addScaledVector(caster.facing, 1.05);
  const direction = target.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(start).normalize();
  const mat = makeMat(spell.color, 0.25, { emissive: spell.color, emissiveIntensity: 1.5 });
  const mesh = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(spell.radius, 1), mat);
  const trail = new THREE.Mesh(
    new THREE.ConeGeometry(spell.radius * 0.55, 1.8, 8),
    makeMat(spell.color, 0.4, { transparent: true, opacity: 0.48, emissive: spell.color, emissiveIntensity: 0.9 })
  );
  trail.rotation.x = Math.PI / 2;
  trail.position.z = -0.8;
  mesh.add(core, trail);
  mesh.position.copy(start);
  mesh.lookAt(start.clone().add(direction));
  scene.add(mesh);

  projectiles.push({
    mesh,
    spell,
    caster,
    target,
    direction,
    life: 2.2
  });
}

function blink(caster, spell) {
  addRing(caster.group.position, spell.color, 0.65);
  const destination = caster.group.position.clone().addScaledVector(caster.facing, spell.range);
  destination.y = 0;
  const max = ARENA_RADIUS - caster.radius;
  if (destination.length() > max) destination.setLength(max);
  caster.group.position.copy(destination);
  addRing(destination, spell.color, 0.8);
  pulseWand(caster, spell.color);
}

function updateProjectiles(delta) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const item = projectiles[i];
    item.life -= delta;
    item.mesh.position.addScaledVector(item.direction, item.spell.speed * delta);
    item.mesh.rotation.z += delta * 9;
    item.mesh.rotation.y += delta * 4;

    const distance = item.mesh.position.distanceTo(item.target.group.position.clone().add(new THREE.Vector3(0, 1.05, 0)));
    const outOfBounds = item.mesh.position.length() > ARENA_RADIUS + 6;

    if (distance < item.target.radius + item.spell.radius || item.life <= 0 || outOfBounds) {
      if (distance < item.target.radius + item.spell.radius) {
        applySpellHit(item);
      } else {
        addBurst(item.mesh.position, item.spell.color, 8);
      }
      scene.remove(item.mesh);
      projectiles.splice(i, 1);
    }
  }
}

function applySpellHit(item) {
  const { spell, target, caster } = item;
  const blocked = target.shieldUntil > state.time;

  if (blocked) {
    addBurst(item.mesh.position, 0xffdc79, 18);
    addRing(target.group.position, 0xffdc79, 0.6);
    return;
  }

  target.hp = Math.max(0, target.hp - spell.damage);
  target.hitFlashUntil = state.time + 0.16;
  addBurst(item.mesh.position, spell.color, 16);

  const push = target.group.position.clone().sub(caster.group.position);
  push.y = 0;
  if (push.lengthSq() > 0) {
    push.normalize();
    target.group.position.addScaledVector(push, spell.knockback || 0);
    clampToArena(target);
  }

  if (spell.slow) target.slowedUntil = state.time + spell.slow;
  if (target.hp <= 0) finishDuel(caster);
}

function finishDuel(winner) {
  state.gameOver = true;
  state.winner = winner.name;
  addRing(winner.group.position, 0xf4c86a, 1.35);
  showMessage(`${winner.name} wins`, "Press Enter or use Restart for another duel.", true);
}

function updateEffects(delta) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const effect = effects[i];
    effect.life -= delta;
    const progress = 1 - effect.life / effect.maxLife;

    if (effect.kind === "spark") {
      effect.velocity.y -= 5.4 * delta;
      effect.mesh.position.addScaledVector(effect.velocity, delta);
      effect.mesh.material.opacity = Math.max(0, 1 - progress);
    } else if (effect.kind === "ring") {
      const scale = effect.baseScale + progress * effect.grow;
      effect.mesh.scale.setScalar(scale);
      effect.mesh.material.opacity = Math.max(0, 0.62 * (1 - progress));
    } else if (effect.kind === "shield") {
      effect.mesh.position.copy(effect.owner.group.position).add(new THREE.Vector3(0, 1.45, 0));
      effect.mesh.rotation.y += delta * 1.3;
      effect.mesh.material.opacity = Math.max(0, 0.26 * (1 - progress));
    }

    if (effect.life <= 0) {
      scene.remove(effect.mesh);
      effects.splice(i, 1);
    }
  }
}

function updateFloaters(delta) {
  for (const item of floaters) {
    item.group.position.y = item.baseY + Math.sin(state.time * 1.2 + item.phase) * 0.22;
    item.group.rotation.y += delta * item.spin;
  }
}

function updateWizardAnimation(fighter, delta) {
  const bob = Math.sin(state.time * 5.5 + (fighter.isPlayer ? 0 : 1.7)) * 0.04;
  fighter.group.userData.body.position.y = 1.18 + bob;
  fighter.group.userData.wand.rotation.z = -0.25 + Math.sin(state.time * 4.3) * 0.05;

  const shielded = fighter.shieldUntil > state.time;
  fighter.group.userData.tip.material.emissiveIntensity = shielded ? 1.6 : 0.8;
  const flash = fighter.hitFlashUntil > state.time;
  fighter.group.userData.body.material.emissive.setHex(flash ? 0xff3333 : 0x000000);
  fighter.group.userData.body.material.emissiveIntensity = flash ? 0.8 : 0;
}

function updateCamera(delta) {
  const midpoint = player.group.position.clone().add(enemy.group.position).multiplyScalar(0.5);
  const separation = player.group.position.distanceTo(enemy.group.position);
  const desired = midpoint.clone().add(new THREE.Vector3(0, 13 + separation * 0.12, 19 + separation * 0.18));
  camera.position.lerp(desired, 1 - Math.pow(0.0001, delta));
  camera.lookAt(midpoint.x, 1.6, midpoint.z);
}

function updateUI() {
  const playerHp = Math.max(0, Math.round(player.hp));
  const enemyHp = Math.max(0, Math.round(enemy.hp));
  const playerMana = Math.max(0, Math.round(player.mana));

  ui.playerHpText.textContent = playerHp;
  ui.playerManaText.textContent = playerMana;
  ui.enemyName.textContent = enemy.name;
  ui.enemyHpText.textContent = enemyHp;

  ui.playerHpBar.style.width = `${(player.hp / player.maxHp) * 100}%`;
  ui.playerManaBar.style.width = `${(player.mana / player.maxMana) * 100}%`;
  ui.enemyHpBar.style.width = `${(enemy.hp / enemy.maxHp) * 100}%`;

  for (const spell of SPELLS) {
    const card = ui.spellGrid.querySelector(`[data-spell="${spell.id}"]`);
    if (!card) continue;
    const cooldown = card.querySelector(".cooldown");
    const ratio = player.cooldowns[spell.id] / spell.cooldown;
    cooldown.style.height = `${Math.min(100, ratio * 100)}%`;
    card.style.opacity = player.mana >= spell.cost && player.cooldowns[spell.id] <= 0 ? "1" : "0.62";
  }
}

function showMessage(title, text, persist) {
  ui.message.querySelector("h2").textContent = title;
  ui.message.querySelector("p").textContent = text;
  ui.message.classList.toggle("show", persist);
  if (!persist) {
    ui.message.style.animation = "none";
    ui.message.offsetHeight;
    ui.message.style.animation = "";
  }
}

function addBurst(position, color, count) {
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(
      new THREE.TetrahedronGeometry(0.08 + Math.random() * 0.08, 0),
      makeMat(color, 0.35, { transparent: true, opacity: 1, emissive: color, emissiveIntensity: 0.9 })
    );
    mesh.position.copy(position);
    scene.add(mesh);
    effects.push({
      kind: "spark",
      mesh,
      velocity: new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 4, (Math.random() - 0.5) * 8),
      life: 0.55 + Math.random() * 0.25,
      maxLife: 0.8
    });
  }
}

function addRing(position, color, grow) {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.04, 6, 30),
    makeMat(color, 0.4, { transparent: true, opacity: 0.62, emissive: color, emissiveIntensity: 0.8 })
  );
  mesh.position.copy(position).add(new THREE.Vector3(0, 0.08, 0));
  mesh.rotation.x = Math.PI / 2;
  scene.add(mesh);
  effects.push({
    kind: "ring",
    mesh,
    life: 0.7,
    maxLife: 0.7,
    baseScale: 0.2,
    grow
  });
}

function addShield(owner, color, duration) {
  const mesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.65, 1),
    makeMat(color, 0.25, { transparent: true, opacity: 0.26, emissive: color, emissiveIntensity: 0.35 })
  );
  mesh.position.copy(owner.group.position).add(new THREE.Vector3(0, 1.45, 0));
  scene.add(mesh);
  effects.push({
    kind: "shield",
    mesh,
    owner,
    life: duration,
    maxLife: duration
  });
}

function pulseWand(fighter, color) {
  addBurst(fighter.group.userData.tip.getWorldPosition(new THREE.Vector3()), color, 5);
}
