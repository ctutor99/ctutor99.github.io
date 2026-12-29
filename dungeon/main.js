import { rooms } from './rooms.js';
import { openPanel } from './panel.js?v=4';
import { readDoorway, resizeDoorway } from './doorway.js';

const canvas = document.querySelector('#dungeon');
const display = canvas.getContext('2d');
const sceneCanvas = document.createElement('canvas');
sceneCanvas.width = canvas.width;
sceneCanvas.height = canvas.height;
const ctx = sceneCanvas.getContext('2d');
const roomName = document.querySelector('#room-name');
const interaction = document.querySelector('#interaction');
const touchControls = matchMedia('(pointer: coarse)');
const labPlayer = document.querySelector('#lab-player');

const width = 192;
const height = 144;
const tile = 16;
const wallDepth = 24;
const speed = 80;
const playerSize = 24;
const footOffset = 21;
const footHalfWidth = 6;
const footHalfDepth = 4;
const entryInset = wallDepth + playerSize / 2 + 1;
const openingHalfWidth = 13;
const keys = new Set(['w', 'a', 's', 'd', 'e']);
const visitedKey = 'ctutor.dungeon.visited';
const requiredRooms = ['games', 'experience', 'about'];
const doors = {
  north: { x: width / 2, y: wallDepth, angle: 0, opposite: 'south' },
  south: { x: width / 2, y: height - wallDepth, angle: Math.PI, opposite: 'north' },
  west: { x: wallDepth, y: height / 2, angle: -Math.PI / 2, opposite: 'east' },
  east: { x: width - wallDepth, y: height / 2, angle: Math.PI / 2, opposite: 'west' },
};
const entries = {
  north: { x: width / 2, y: wallDepth + footOffset + 1, facing: 'down' },
  south: { x: width / 2, y: height - entryInset, facing: 'up' },
  west: { x: entryInset, y: height / 2, facing: 'right' },
  east: { x: width - entryInset, y: height / 2, facing: 'left' },
};

const spriteFiles = {
  floor: 'floor.png',
  wall: 'wall-brick.png',
  door: 'doorway.png',
  crt: 'crt-computer.png',
  downIdle: 'player-front-idle.png',
  downStep: 'player-front-walk-2.png',
  upIdle: 'player-back-walk-1.png',
  upStep: 'player-back-walk-2.png',
  // The horizontal exports face the opposite direction from their filenames.
  rightIdle: 'player-left-walk-1.png',
  rightStep: 'player-left-walk-2.png',
  leftIdle: 'player-right-idle.png',
  leftStep: 'player-right-walk.png',
};

const keyboard = new Set();
const touches = new Map();
const visited = restoreVisited();
const spawn = { x: width / 2, y: 101, facing: 'up' };
const player = { ...spawn, moving: false, wallFlip: false };
let current = 'games';
let art;
let scaleX;
let scaleY;
let doorwayArt;
let sideDoor;
let endDoor;

function fitCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const ratio = devicePixelRatio;
  const pixelWidth = Math.round(bounds.right * ratio) - Math.round(bounds.left * ratio);
  const pixelHeight = Math.round(bounds.bottom * ratio) - Math.round(bounds.top * ratio);
  if (!pixelWidth || !pixelHeight) return;

  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  scaleX = pixelWidth / width;
  scaleY = pixelHeight / height;
  const sideDepth = Math.max(1, Math.round(wallDepth * scaleX));
  const endDepth = Math.max(1, Math.round(wallDepth * scaleY));
  if (sideDoor?.width !== sideDepth) sideDoor = resizeDoorway(doorwayArt, sideDepth);
  if (endDepth === sideDepth) endDoor = sideDoor;
  else if (endDoor?.width !== endDepth) endDoor = resizeDoorway(doorwayArt, endDepth);
  display.imageSmoothingEnabled = false;
}

function restoreVisited() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(visitedKey));
    return new Set(Array.isArray(saved) ? saved.filter((name) => requiredRooms.includes(name)) : []);
  } catch {
    return new Set();
  }
}

function bakingUnlocked() {
  return requiredRooms.every((name) => visited.has(name));
}

function destination(direction) {
  const next = rooms[current].doors[direction];
  return next === 'baking' && !bakingUnlocked() ? undefined : next;
}

function enterRoom(name, entry) {
  current = name;
  Object.assign(player, entry, { moving: false, wallFlip: false });
  roomName.textContent = rooms[name].name;
  if (requiredRooms.includes(name)) {
    visited.add(name);
    try {
      sessionStorage.setItem(visitedKey, JSON.stringify([...visited]));
    } catch {
      // Progress still works during this visit when storage is unavailable.
    }
  }
  history.replaceState(history.state, '', '#' + name);
  updatePrompt();
}

function walkableFloor(x, y) {
  if (x < 0 || x >= width || y < 0 || y >= height) {
    return false;
  }
  if (y < wallDepth || y >= height - wallDepth) {
    const direction = y < wallDepth ? 'north' : 'south';
    return Boolean(destination(direction)) && Math.abs(x - doors[direction].x) < openingHalfWidth;
  }
  if (x < wallDepth || x >= width - wallDepth) {
    const direction = x < wallDepth ? 'west' : 'east';
    return Boolean(destination(direction)) && Math.abs(y - doors[direction].y) < openingHalfWidth;
  }
  return true;
}

function fitsFloor(x, y) {
  return [-footHalfWidth, footHalfWidth].every((dx) =>
    [-footHalfDepth, footHalfDepth].every((dy) => walkableFloor(x + dx, y + dy)),
  );
}

function canStandAt(x, y) {
  return fitsFloor(x, y) && !rooms[current].objects.some((prop) =>
    x + footHalfWidth > prop.x && x - footHalfWidth < prop.x + prop.width &&
    y + footHalfDepth > prop.y && y - footHalfDepth < prop.y + prop.height,
  );
}

function checkDoor() {
  const { x, y } = player;
  let direction;
  if (y <= footHalfDepth + 2) direction = 'north';
  else if (y >= height - footHalfDepth - 2) direction = 'south';
  else if (x <= footHalfWidth + 2) direction = 'west';
  else if (x >= width - footHalfWidth - 2) direction = 'east';
  if (direction && destination(direction)) {
    enterRoom(destination(direction), entries[doors[direction].opposite]);
  }
}

function held(key) {
  return keyboard.has(key) || [...touches.values()].some((button) => button.dataset.key === key);
}

function update(delta) {
  const opposingVertical = held('w') && held('s');
  let dx = opposingVertical ? 0 : Number(held('d')) - Number(held('a'));
  let dy = opposingVertical ? -1 : Number(held('s')) - Number(held('w'));

  player.moving = false;
  player.wallFlip = false;
  if (dx !== 0 || dy !== 0) {
    player.facing = dy ? (dy < 0 ? 'up' : 'down') : (dx < 0 ? 'left' : 'right');

    const factor = speed * delta / Math.hypot(dx, dy);
    dx *= factor;
    dy *= factor;

    if (dx !== 0 && canStandAt(player.x + dx, player.y)) {
      player.x += dx;
      player.moving = true;
    }
    if (dy !== 0) {
      if (canStandAt(player.x, player.y + dy)) {
        player.y += dy;
        player.moving = true;
      } else if (opposingVertical && !fitsFloor(player.x, player.y + dy)) {
        player.wallFlip = true;
      }
    }
    checkDoor();
  }
  updatePrompt();
}

function nearestObject() {
  let nearest;
  let bestDistance = 17;
  for (const prop of rooms[current].objects) {
    const dx = Math.max(prop.x - player.x, player.x - prop.x - prop.width, 0);
    const dy = Math.max(prop.y - player.y, player.y - prop.y - prop.height, 0);
    const distance = Math.hypot(dx, dy);
    if (distance < bestDistance) {
      bestDistance = distance;
      nearest = prop;
    }
  }
  return nearest;
}

function updatePrompt() {
  const prop = nearestObject();
  let text = '';
  if (prop) {
    const action = prop.action ?? prop.name;
    text = touchControls.matches ? action : 'E  ' + action;
  }
  else if (current === 'games') {
    text = touchControls.matches ? 'Walk up to a computer and tap Interact.' : 'Walk up to a computer and press E.';
  }
  else if (current === 'hub' && bakingUnlocked()) text = 'The south door is open.';
  if (interaction.textContent !== text) {
    interaction.textContent = text;
  }
  const canInteract = String(Boolean(prop));
  if (interaction.dataset.canInteract !== canInteract) interaction.dataset.canInteract = canInteract;
}

function interact(event) {
  const prop = nearestObject();
  if (prop) {
    openPanel(prop.href, prop.name, event.currentTarget instanceof HTMLElement ? event.currentTarget : canvas);
  }
}

function drawDoor(direction) {
  const { x, y, angle } = doors[direction];
  const sprite = direction === 'west' || direction === 'east' ? sideDoor : endDoor;
  const anchorX = direction === 'east' ? canvas.width - sprite.width : Math.round(x * scaleX);
  const anchorY = direction === 'south' ? canvas.height - sprite.height : Math.round(y * scaleY);
  display.save();
  display.translate(anchorX, anchorY);
  display.rotate(angle);
  display.drawImage(sprite, -Math.floor(sprite.width / 2), -sprite.height);
  display.restore();
}

function drawRoom() {
  ctx.drawImage(art.floor, 0, 0, width, height);
  ctx.fillStyle = art.wallPattern;
  const sideHeight = height - wallDepth * 2;
  ctx.fillRect(0, 0, width, wallDepth);
  ctx.fillRect(0, height - wallDepth, width, wallDepth);
  ctx.fillRect(0, wallDepth, wallDepth, sideHeight);
  ctx.fillRect(width - wallDepth, wallDepth, wallDepth, sideHeight);
}

function drawRoomLabels() {
  if (current === 'hub') {
    drawLabel(rooms.games.name, width / 2, 39);
    drawLabel(rooms.experience.name, 47, height / 2 + 20);
    drawLabel(rooms.about.name, width - 47, height / 2 + 20);
    if (bakingUnlocked()) drawLabel('Baking', width / 2, height - 38);
  } else {
    const direction = Object.keys(rooms[current].doors)[0];
    const { x, y } = doors[direction];
    drawLabel('Hub', direction === 'west' ? 47 : direction === 'east' ? width - 47 : x,
      direction === 'north' ? 39 : direction === 'south' ? height - 38 : y + 20);
  }
}

function drawLabel(text, x, y, size = 8) {
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#242b38';
  ctx.fillText(text, x, y);
}

function drawProp(prop) {
  const { x, y, width: w, height: h, kind, name } = prop;
  if (kind === 'computer') {
    // Center the visible CRT art within its footprint despite the uneven PNG margins.
    ctx.drawImage(art[prop.screen ?? 'crt'], x - 2, y, w, h);
    drawLabel(name, x + w / 2, y - 5, 5.5);
    return;
  }

  // Simple shapes for rooms whose props are still being drawn.
  ctx.fillStyle = '#2c3243';
  ctx.fillRect(x, y, w, h);
  if (kind === 'board') {
    ctx.fillStyle = '#a48b70';
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    ctx.fillStyle = '#e2d4b8';
    ctx.fillRect(x + 8, y + 8, 8, 12);
    ctx.fillRect(x + 21, y + 6, 8, 11);
    ctx.fillRect(x + 32, y + 11, 6, 9);
  } else if (kind === 'photo') {
    ctx.fillStyle = '#cfbea4';
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    ctx.fillStyle = '#65738a';
    ctx.fillRect(x + 11, y + 8, 8, 16);
  } else {
    ctx.fillStyle = '#b9a796';
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    ctx.fillStyle = '#433747';
    ctx.fillRect(x + 7, y + 12, w - 14, h - 17);
    ctx.fillStyle = '#e9c76e';
    ctx.fillRect(x + 8, y + 6, 3, 3);
    ctx.fillRect(x + 14, y + 6, 3, 3);
  }
}

function drawPlayer(time) {
  let sprite = player.facing + (player.moving && Math.floor(time / 132) % 2 ? 'Step' : 'Idle');
  if (player.wallFlip) {
    sprite = Math.floor(time / 75) % 2 ? 'upIdle' : 'downIdle';
  }
  ctx.drawImage(art[sprite], Math.round(player.x) - playerSize / 2, Math.round(player.y) - footOffset,
    playerSize, playerSize);
}

function draw(time) {
  drawRoom();
  display.drawImage(sceneCanvas, 0, 0, canvas.width, canvas.height);
  for (const direction of Object.keys(rooms[current].doors)) {
    if (destination(direction)) drawDoor(direction);
  }

  ctx.clearRect(0, 0, width, height);
  drawRoomLabels();
  const scene = [...rooms[current].objects, player];
  scene.sort((a, b) => (a.y + (a.height ?? 0)) - (b.y + (b.height ?? 0)));
  for (const item of scene) {
    if (item === player) drawPlayer(time);
    else drawProp(item);
  }
  display.drawImage(sceneCanvas, 0, 0, canvas.width, canvas.height);
}

function tintCRT(image, screenColor) {
  const tint = document.createElement('canvas');
  tint.width = image.width;
  tint.height = image.height;
  const color = tint.getContext('2d');
  color.drawImage(image, 0, 0);
  const pixels = color.getImageData(0, 0, tint.width, tint.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const [red, green, blue] = pixels.data.subarray(i, i + 3);
    if (green > red + 8 && green > blue + 4) {
      pixels.data.set(screenColor(green, blue).map(Math.round), i);
    }
  }
  color.putImageData(pixels, 0, 0);
  return tint;
}

async function loadSprites() {
  const sprites = await Promise.all(Object.entries(spriteFiles).map(async ([name, filename]) => {
    const image = new Image();
    image.src = new URL('./art/' + filename, import.meta.url).href;
    await image.decode();
    return [name, image];
  }));
  return Object.fromEntries(sprites);
}

function clearInput() {
  keyboard.clear();
  touches.clear();
  document.querySelectorAll('.is-held').forEach((button) => button.classList.remove('is-held'));
}

function bindLabPlayer() {
  const frameContainer = document.querySelector('#lab-player-frame');
  let launchLink;

  document.querySelector('#panel-content').addEventListener('click', (event) => {
    const link = event.target.closest('a[data-lab-player]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    clearInput();
    launchLink = link;
    labPlayer.showModal();

    const frame = document.createElement('iframe');
    frame.title = 'Playable Lab 13';
    frame.src = link.href;
    frame.allowFullscreen = true;
    frameContainer.replaceChildren(frame);
  });

  labPlayer.addEventListener('close', () => {
    frameContainer.replaceChildren();
    launchLink?.focus();
  });
}

function bindInput() {
  addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (labPlayer.open || !keys.has(key) || event.metaKey || event.ctrlKey || event.altKey ||
        event.target.closest?.('input, textarea, [contenteditable]')) return;
    event.preventDefault();
    if (key === 'e') {
      if (!event.repeat) interact(event);
    } else {
      keyboard.add(key);
    }
  });
  addEventListener('keyup', (event) => keyboard.delete(event.key.toLowerCase()));
  addEventListener('blur', clearInput);

  for (const button of document.querySelectorAll('[data-key]')) {
    button.addEventListener('pointerdown', (event) => {
      button.setPointerCapture(event.pointerId);
      touches.set(event.pointerId, button);
      button.classList.add('is-held');
    });
    const release = (event) => {
      touches.delete(event.pointerId);
      if (![...touches.values()].includes(button)) button.classList.remove('is-held');
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    if (button.dataset.key === 'e') button.addEventListener('click', interact);
  }
}

async function start() {
  try {
    art = await loadSprites();
    doorwayArt = readDoorway(art.door);
    art.blueCRT = tintCRT(art.crt, (green) => [green * 0.5, green * 0.83, green * 1.15]);
    art.amberCRT = tintCRT(art.crt, (green, blue) => [green * 1.18, green * 0.88, blue * 0.45]);
    art.wallPattern = ctx.createPattern(art.wall, 'repeat');
    art.wallPattern.setTransform(new DOMMatrix().scale(tile / art.wall.width, tile / art.wall.height));
  } catch (error) {
    console.error(error);
    interaction.textContent = 'The dungeon couldn’t load. You can still use the portfolio links.';
    return;
  }
  ctx.scale(sceneCanvas.width / width, sceneCanvas.height / height);
  ctx.imageSmoothingEnabled = false;
  fitCanvas();
  new ResizeObserver(fitCanvas).observe(canvas);
  addEventListener('resize', fitCanvas);
  const requestedRoom = location.hash.slice(1);
  const first = Object.hasOwn(rooms, requestedRoom) && (requestedRoom !== 'baking' || bakingUnlocked())
    ? requestedRoom : 'games';
  enterRoom(first, spawn);
  bindInput();
  bindLabPlayer();

  let previous = performance.now();
  function frame(time) {
    const delta = Math.min(0.05, (time - previous) / 1000);
    previous = time;
    if (!labPlayer.open) {
      update(delta);
      draw(time);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

start();
