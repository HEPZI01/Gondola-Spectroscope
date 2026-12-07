(() => {
  "use strict";

  const WIDTH = 1280;
  const HEIGHT = 720;
  const canvas = document.querySelector("#game");
  const ctx = canvas.getContext("2d", { alpha: false });
  const debugPanel = document.querySelector("#debug-panel");
  const debugToggle = document.querySelector("#debug-toggle");
  const debugActivation = document.querySelector("#debug-activations");
  const debugWind = document.querySelector("#debug-wind");
  const debugBeams = document.querySelector("#debug-beams");
  const debugCursor = document.querySelector("#debug-cursor");
  const toast = document.querySelector("#toast");
  const titleScreen = document.querySelector("#title-screen");
  const startExpedition = document.querySelector("#start-expedition");
  const lockHud = document.querySelector("#spectrometer-hud");
  const windValue = document.querySelector("#wind-value");
  const windNeedle = document.querySelector("#wind-needle");
  const windForecast = document.querySelector("#wind-forecast");
  const audioToggle = document.querySelector("#audio-toggle");
  const draftToggle = document.querySelector("#draft-toggle");
  const architectToggle = document.querySelector("#architect-toggle");
  const architectTool = document.querySelector("#architect-tool");
  const levelSelect = document.querySelector("#level-select");
  const rewindButton = document.querySelector("#rewind-button");
  const rewindSlider = document.querySelector("#rewind-slider");
  const rewindLabel = document.querySelector("#rewind-label");

  const state = {
    activationCount: 0,
    windForce: 0,
    windScale: 1,
    deltaSeconds: 0,
    activeBeams: [],
    cursor: { x: 0, y: 0 },
    cursorOnCanvas: false,
    debug: false,
    dpr: 1,
    displayScale: 1,
    camera: { x: WIDTH / 2, y: HEIGHT / 2, zoom: 1 },
    panPointer: null,
    cableDrag: null,
    gondolaDrag: null,
    emitterDrag: false,
    prismDrag: null,
    mirrorDrag: null,
    filterDrag: null,
    lockDrag: null,
    brakeDrag: null,
    waves: [],
    snow: [],
    ignoreCableClickUntil: 0,
    clock: 0,
    shakeUntil: 0,
    drafting: false,
    architectMode: false,
    architectCableStart: null,
    snapshots: [],
    rewindSteps: 0,
    rewindOrigin: null,
    levelIndex: 0,
    burstParticles: [],
    completed: false,
    audioEnabled: false,
    audioContext: null,
    masterGain: null
  };

  const cable = { id: "C-01", x1: 122, y1: 380, x2: 1158, y2: 310, direction: 1 };
  const towers = [
    { id: "T-01", x: cable.x1, y: cable.y1, height: 245, brake: { tension: 0 } },
    { id: "T-02", x: cable.x2, y: cable.y2, height: 205, brake: { tension: 0 } }
  ];
  const filters = [
    { name: "WHITE", mask: 0b111111, tint: "#ddc891" },
    { name: "RED-PASS", mask: 0b000001, tint: "#e76d62" },
    { name: "CYAN-PASS", mask: 0b011010, tint: "#70c6cb" },
    { name: "SPLITTER", mask: 0b111111, tint: "#b08cdf" }
  ];
  const wheels = towers.map((tower, index) => ({
    id: `SW-${String(index + 1).padStart(2, "0")}`,
    towerId: tower.id,
    cableId: cable.id,
    x: tower.x,
    y: tower.y,
    radius: 15,
    rotation: 0
  }));
  const gondolas = [
    {
      id: "G-01", cableId: cable.id, progress: .48, angle: .11, angularVelocity: 0,
      damping: .986, louverAngle: .18, prismAngle: .18, shutterOpen: true,
      filterIndex: 0, progressVelocity: 0, length: 92, width: 76, height: 58
    },
    {
      id: "G-02", cableId: cable.id, progress: .7, angle: -.08, angularVelocity: 0,
      damping: .986, louverAngle: -.12, prismAngle: -.12, shutterOpen: false,
      filterIndex: 0, progressVelocity: 0, length: 86, width: 70, height: 54
    }
  ];
  const emitter = { x: 42, y: 272, angle: .26, minAngle: -.2, maxAngle: .82 };
  const bands = [
    { name: "R", color: "#ff5b56", wavelength: 650, bit: 1 },
    { name: "O", color: "#ff9b4a", wavelength: 610, bit: 2 },
    { name: "Y", color: "#f7d45c", wavelength: 580, bit: 4 },
    { name: "G", color: "#69d58a", wavelength: 530, bit: 8 },
    { name: "B", color: "#64b9f1", wavelength: 470, bit: 16 },
    { name: "V", color: "#b88cff", wavelength: 410, bit: 32 }
  ];
  const locks = [{
    id: "L-01",
    x: 1100,
    y: 556,
    radius: 25,
    requiredMask: 0b001000,
    tuning: 0,
    charge: 0,
    liveMask: 0
  }];
  const levelConfigs = [
    {
      name: "Lower Terminal",
      windScale: .42,
      emitterAngle: .26,
      gondolaProgress: [.48, .7],
      locks: [{ x: 1100, y: 556, requiredMask: 8 }]
    },
    {
      name: "Switchback Crossing",
      windScale: .55,
      emitterAngle: .33,
      gondolaProgress: [.39, .7],
      locks: [{ x: 1050, y: 540, requiredMask: 8 }]
    },
    {
      name: "Ridgeline Gale",
      windScale: 1.65,
      emitterAngle: .26,
      gondolaProgress: [.48, .7],
      locks: [{ x: 1100, y: 556, requiredMask: 8 }]
    },
    {
      name: "Tri-Prism Relay",
      windScale: .72,
      emitterAngle: .26,
      gondolaProgress: [.48, .7],
      filterIndex: 3,
      locks: [
        { x: 990, y: 456, requiredMask: 1 },
        { x: 1060, y: 580, requiredMask: 32 }
      ],
      mirrors: [{ x: 870, y: 492, angle: -.15, length: 130 }]
    },
    {
      name: "Observatory Summit",
      windScale: .98,
      emitterAngle: .26,
      gondolaProgress: [.48, .7],
      filterIndex: 3,
      locks: [
        { x: 930, y: 456, requiredMask: 1 },
        { x: 1020, y: 512, requiredMask: 8 },
        { x: 1060, y: 585, requiredMask: 32 }
      ],
      mirrors: [
        { x: 850, y: 630, angle: .1, length: 130 },
        { x: 1160, y: 475, angle: -.3, length: 130 }
      ],
      relays: [{ x: 970, y: 506 }, { x: 1120, y: 450 }]
    }
  ];
  const mirrors = [{ id: "M-01", x: 850, y: 474, angle: .18, length: 130 }];
  const relays = [{ id: "R-01", x: 970, y: 506, radius: 16, tripped: false }];
  let hoveredWheel = null;
  let lastFrame = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const cssScale = Math.min(rect.width / WIDTH, rect.height / HEIGHT);
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.displayScale = cssScale || 1;
    canvas.width = Math.round(WIDTH * state.dpr);
    canvas.height = Math.round(HEIGHT * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    draw();
  }

  function captureSnapshot() {
    return JSON.parse(JSON.stringify({
      activationCount: state.activationCount,
      cableDirection: cable.direction,
      gondolas,
      locks,
      mirrors,
      emitterAngle: emitter.angle,
      relays
    }));
  }

  function restoreSnapshot(snapshot) {
    state.activationCount = snapshot.activationCount;
    cable.direction = snapshot.cableDirection;
    snapshot.gondolas.forEach((value, index) => Object.assign(gondolas[index], value));
    snapshot.locks.forEach((value, index) => Object.assign(locks[index], value));
    snapshot.mirrors.forEach((value, index) => Object.assign(mirrors[index], value));
    snapshot.relays.forEach((value, index) => Object.assign(relays[index], value));
    emitter.angle = snapshot.emitterAngle;
    draw();
  }

  function applyRewindSteps(steps) {
    if (!state.rewindOrigin && steps > 0) state.rewindOrigin = captureSnapshot();
    state.rewindSteps = steps;
    if (steps === 0) {
      if (state.rewindOrigin) restoreSnapshot(state.rewindOrigin);
      state.rewindOrigin = null;
    } else {
      restoreSnapshot(state.snapshots[state.snapshots.length - steps]);
    }
    updateRewindHud();
  }

  function updateRewindHud() {
    rewindSlider.max = String(state.snapshots.length);
    rewindSlider.value = String(Math.min(state.rewindSteps, state.snapshots.length));
    rewindButton.disabled = state.snapshots.length === 0 || state.rewindSteps >= state.snapshots.length;
    rewindLabel.textContent = state.snapshots.length
      ? `${state.rewindSteps ? `−${state.rewindSteps} ` : ""}${state.snapshots.length} RECORDED`
      : "NO SNAPSHOTS";
  }

  function drawDraftPreview() {
    if (!state.drafting) return;
    const start = { x: emitter.x + 28, y: emitter.y };
    const ghostPath = traceRay(start, emitter.angle + .045, rayObjects());
    ctx.save();
    ctx.strokeStyle = "rgba(142,226,223,.68)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    for (const segment of ghostPath) {
      ctx.beginPath();
      ctx.moveTo(segment.start.x, segment.start.y);
      ctx.lineTo(segment.hit.x, segment.hit.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const remaining = 3 - state.activationCount % 3;
    ctx.fillStyle = "rgba(11,19,29,.84)";
    ctx.fillRect(472, 92, 345, 30);
    ctx.fillStyle = "#b8e3d9";
    ctx.font = "11px monospace";
    ctx.fillText(`DRAFT · ${remaining} ACTIVATION${remaining === 1 ? "" : "S"} TO REVERSAL · ${cable.id} ⇄`, 484, 111);
    ctx.restore();
  }

  function drawFilterTray() {
    const x = 354;
    const y = 654;
    ctx.save();
    ctx.fillStyle = "rgba(12,20,30,.86)";
    ctx.strokeStyle = "rgba(205,174,113,.65)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - 14, y - 25, 490, 54, 7);
    ctx.fill();
    ctx.stroke();
    ctx.font = "8px monospace";
    ctx.textAlign = "left";
    ctx.fillStyle = "#c8b886";
    ctx.fillText("OPTICAL FILTER CARTRIDGES · DRAG TO PRISM", x, y - 15);
    filters.forEach((filter, index) => {
      const cardX = x + index * 116;
      ctx.fillStyle = gondolas[0].filterIndex === index ? "rgba(204,176,119,.3)" : "rgba(255,255,255,.05)";
      ctx.strokeStyle = filter.tint;
      ctx.beginPath();
      ctx.roundRect(cardX, y - 9, 106, 28, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = filter.tint;
      ctx.font = "9px monospace";
      ctx.fillText(filter.name, cardX + 8, y + 9);
    });
    rewindSlider.addEventListener("input", () => {
      applyRewindSteps(Number(rewindSlider.value));
    });
    rewindButton.addEventListener("click", () => {
      const steps = Math.min(state.snapshots.length, Math.max(1, state.rewindSteps + 1));
      rewindSlider.value = String(steps);
      applyRewindSteps(steps);
    });
    window.addEventListener("keyup", event => {
      if (event.key === "Shift") {
        state.drafting = false;
        draftToggle.setAttribute("aria-pressed", "false");
        draw();
      }
    });
    if (state.filterDrag) {
      ctx.globalAlpha = .78;
      ctx.fillStyle = state.filterDrag.filter.tint;
      ctx.beginPath();
      ctx.arc(state.cursor.x, state.cursor.y, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function prismPosition(gondola) {
    const position = gondolaPosition(gondola);
    return { x: position.x, y: position.y - 20 };
  }

  function cross(ax, ay, bx, by) {
    return ax * by - ay * bx;
  }

  function castRay(origin, angle, maxDistance, objects) {
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    let nearest = null;
    for (const object of objects) {
      let distance = Infinity;
      let normal = null;
      if (object.type === "circle") {
        const ox = object.x - origin.x;
        const oy = object.y - origin.y;
        const projection = ox * direction.x + oy * direction.y;
        const perpendicularSq = ox * ox + oy * oy - projection * projection;
        const radiusSq = object.radius * object.radius;
        if (projection >= 0 && perpendicularSq <= radiusSq) {
          distance = projection - Math.sqrt(radiusSq - perpendicularSq);
          const hitX = origin.x + direction.x * distance;
          const hitY = origin.y + direction.y * distance;
          const length = Math.hypot(hitX - object.x, hitY - object.y) || 1;
          normal = { x: (hitX - object.x) / length, y: (hitY - object.y) / length };
        }
      } else if (object.type === "segment") {
        const sx = object.x2 - object.x1;
        const sy = object.y2 - object.y1;
        const denominator = cross(direction.x, direction.y, sx, sy);
        if (Math.abs(denominator) > 1e-8) {
          const ox = object.x1 - origin.x;
          const oy = object.y1 - origin.y;
          const rayT = cross(ox, oy, sx, sy) / denominator;
          const segmentT = cross(ox, oy, direction.x, direction.y) / denominator;
          if (rayT >= 0 && segmentT >= 0 && segmentT <= 1) {
            distance = rayT;
            const length = Math.hypot(sx, sy) || 1;
            normal = { x: sy / length, y: -sx / length };
            if (normal.x * direction.x + normal.y * direction.y > 0) {
              normal.x *= -1;
              normal.y *= -1;
            }
          }
        }
      } else if (object.type === "obb") {
        const c = Math.cos(object.rotation);
        const s = Math.sin(object.rotation);
        const relativeX = origin.x - object.x;
        const relativeY = origin.y - object.y;
        const localOrigin = { x: relativeX * c + relativeY * s, y: -relativeX * s + relativeY * c };
        const localDirection = { x: direction.x * c + direction.y * s, y: -direction.x * s + direction.y * c };
        let near = -Infinity;
        let far = Infinity;
        let face = null;
        for (const axis of ["x", "y"]) {
          const half = object[axis === "x" ? "width" : "height"] / 2;
          const o = localOrigin[axis];
          const d = localDirection[axis];
          if (Math.abs(d) < 1e-9) {
            if (o < -half || o > half) { near = Infinity; break; }
          } else {
            let a = (-half - o) / d;
            let b = (half - o) / d;
            let side = d > 0 ? -1 : 1;
            if (a > b) { const swap = a; a = b; b = swap; side *= -1; }
            if (a > near) {
              near = a;
              face = axis === "x" ? { x: side, y: 0 } : { x: 0, y: side };
            }
            far = Math.min(far, b);
          }
        }
        if (near >= 0 && near <= far) {
          distance = near;
          normal = { x: face.x * c - face.y * s, y: face.x * s + face.y * c };
        }
      }
      if (distance >= 0 && distance < maxDistance && (!nearest || distance < nearest.distance)) {
        nearest = {
          x: origin.x + direction.x * distance,
          y: origin.y + direction.y * distance,
          distance,
          normal,
          object
        };
      }
    }
    return nearest || {
      x: origin.x + direction.x * maxDistance,
      y: origin.y + direction.y * maxDistance,
      distance: maxDistance,
      normal: null,
      object: null
    };
  }

  function rayObjects() {
    return [
      ...gondolas.map(gondola => {
        const prism = prismPosition(gondola);
        return { type: "circle", id: `prism:${gondola.id}`, x: prism.x, y: prism.y, radius: 15 };
      }),
      ...locks.map(lock => ({ type: "circle", id: lock.id, x: lock.x, y: lock.y, radius: lock.radius })),
      ...relays.map(relay => ({ type: "circle", id: relay.id, x: relay.x, y: relay.y, radius: relay.radius })),
      ...mirrors.map(mirror => {
        const dx = Math.cos(mirror.angle) * mirror.length / 2;
        const dy = Math.sin(mirror.angle) * mirror.length / 2;
        return { type: "segment", id: mirror.id, x1: mirror.x - dx, y1: mirror.y - dy, x2: mirror.x + dx, y2: mirror.y + dy };
      }),
      { type: "obb", id: "cliff", x: 1285, y: 660, width: 240, height: 440, rotation: -.08 }
    ];
  }

  function traceRay(origin, angle, objects, maxBounces = 6) {
    const segments = [];
    let start = origin;
    let direction = angle;
    for (let bounce = 0; bounce <= maxBounces; bounce += 1) {
      const hit = castRay(start, direction, 1800, objects);
      segments.push({ start, hit });
      if (!hit.object || !hit.object.id.startsWith("M-") || bounce === maxBounces || !hit.normal) break;
      const dx = Math.cos(direction);
      const dy = Math.sin(direction);
      const dot = dx * hit.normal.x + dy * hit.normal.y;
      direction = Math.atan2(dy - 2 * dot * hit.normal.y, dx - 2 * dot * hit.normal.x);
      start = { x: hit.x + Math.cos(direction), y: hit.y + Math.sin(direction) };
    }
    return segments;
  }

  function drawMirror(mirror) {
    ctx.save();
    ctx.translate(mirror.x, mirror.y);
    ctx.rotate(mirror.angle);
    ctx.strokeStyle = "#d7d2c4";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-mirror.length / 2, 0);
    ctx.lineTo(mirror.length / 2, 0);
    ctx.stroke();
    ctx.strokeStyle = "#80b9c5";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-mirror.length / 2 + 5, -2);
    ctx.lineTo(mirror.length / 2 - 5, -2);
    ctx.stroke();
    ctx.fillStyle = "#d4b674";
    ctx.beginPath();
    ctx.arc(mirror.length / 2, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRelay(relay) {
    ctx.save();
    ctx.translate(relay.x, relay.y);
    ctx.fillStyle = relay.tripped ? "#9d3e42" : "#59666b";
    ctx.beginPath();
    ctx.arc(0, 0, relay.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = relay.tripped ? "#ff8176" : "#d3b77b";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = relay.tripped ? "#ffb2a7" : "#ead9ae";
    ctx.fillRect(-3, -5, 6, 12);
    ctx.fillStyle = "#e3d6b8";
    ctx.font = "8px monospace";
    ctx.textAlign = "center";
    ctx.fillText(relay.tripped ? "RESET" : relay.id, 0, 30);
    ctx.restore();
  }

  function tripRelayIfNeeded(id) {
    const relay = relays.find(item => item.id === id);
    if (relay && !relay.tripped && state.windForce > .56) {
      relay.tripped = true;
      locks.forEach(lock => { lock.charge = Math.max(0, lock.charge - .3); });
      state.shakeUntil = state.clock + 650;
      showToast("OVERLOAD RELAY TRIPPED · CLICK BREAKER TO RESET");
    }
  }

  function drawBeam(start, hit, color, glowWidth = 12) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.strokeStyle = color;
    ctx.globalAlpha = .18;
    ctx.lineWidth = glowWidth;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(hit.x, hit.y);
    ctx.stroke();
    ctx.globalAlpha = .93;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawLock(lock) {
    ctx.save();
    ctx.translate(lock.x, lock.y);
    ctx.strokeStyle = lock.charge >= 1 ? "#8de1b6" : "#c5a669";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, lock.radius + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lock.charge);
    ctx.stroke();
    ctx.fillStyle = "rgba(17,29,43,.9)";
    ctx.beginPath();
    ctx.arc(0, 0, lock.radius - 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e7d6a8";
    ctx.font = "10px monospace";
    ctx.textAlign = "center";
    ctx.fillText(lock.id, 0, 4);
    ctx.restore();
    const stripX = lock.x - 39;
    const stripY = lock.y + 35;
    for (let i = 0; i < bands.length; i += 1) {
      ctx.fillStyle = bands[i].color;
      ctx.globalAlpha = .8;
      ctx.fillRect(stripX + i * 13, stripY, 12, 8);
      if (lock.requiredMask & bands[i].bit) {
        ctx.fillStyle = "rgba(12,17,26,.95)";
        ctx.fillRect(stripX + i * 13 + 4, stripY, 2, 8);
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#d9d3c4";
    ctx.font = "8px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ABSORPTION LINES", lock.x, stripY + 19);
    if (state.cursorOnCanvas && Math.hypot(state.cursor.x - lock.x, state.cursor.y - lock.y) < 82) {
      ctx.strokeStyle = "rgba(225,198,135,.86)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lock.x, lock.y, 43, -Math.PI * .83, Math.PI * .83);
      ctx.stroke();
      const dialAngle = -Math.PI / 2 + lock.tuning * Math.PI;
      ctx.beginPath();
      ctx.moveTo(lock.x + Math.cos(dialAngle) * 34, lock.y + Math.sin(dialAngle) * 34);
      ctx.lineTo(lock.x + Math.cos(dialAngle) * 52, lock.y + Math.sin(dialAngle) * 52);
      ctx.stroke();
      ctx.fillStyle = "#f3e5c4";
      ctx.font = "9px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`VERNIER ${Math.round(lock.tuning * 100)}`, lock.x, lock.y - 56);
    }
  }

  function triggerCelebration() {
    if (state.completed) return;
    state.completed = true;
    state.shakeUntil = state.clock + 900;
    showToast("ALL ELEMENTAL LOCKS CHARGED · SUMMIT SYNCHRONIZED");
    for (const lock of locks) {
      for (let i = 0; i < 54 && state.burstParticles.length < 180; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 180;
        state.burstParticles.push({
          x: lock.x,
          y: lock.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          age: 0,
          life: .8 + Math.random() * .9,
          color: bands[i % bands.length].color,
          size: 2 + Math.random() * 3
        });
      }
    }
  }

  function updateCelebration(deltaSeconds) {
    const dt = Math.min(deltaSeconds, .04);
    for (let i = state.burstParticles.length - 1; i >= 0; i -= 1) {
      const particle = state.burstParticles[i];
      particle.age += dt;
      if (particle.age >= particle.life) {
        state.burstParticles[i] = state.burstParticles[state.burstParticles.length - 1];
        state.burstParticles.pop();
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 90 * dt;
    }
  }

  function drawCelebration() {
    for (const particle of state.burstParticles) {
      ctx.globalAlpha = 1 - particle.age / particle.life;
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawOptics() {
    locks.forEach(lock => { lock.liveMask = 0; });
    const beamStart = { x: emitter.x + 28, y: emitter.y };
    const activeBeams = [];
    const whitePath = traceRay(beamStart, emitter.angle, rayObjects());
    for (const segment of whitePath) {
      drawBeam(segment.start, segment.hit, "#fff5d8", 17);
      activeBeams.push({ x1: segment.start.x, y1: segment.start.y, x2: segment.hit.x, y2: segment.hit.y, hit: segment.hit.object && segment.hit.object.id });
    }
    const prismHit = whitePath[0].hit;
    if (prismHit.object && prismHit.object.id.startsWith("prism:")) {
      const prismGondola = gondolas.find(gondola => `prism:${gondola.id}` === prismHit.object.id);
      const prism = prismPosition(prismGondola);
      const filter = filters[prismGondola.filterIndex];
      for (let i = 0; i < bands.length; i += 1) {
        const band = bands[i];
        if (!(filter.mask & band.bit)) continue;
        const spread = prismGondola.shutterOpen ? .06 : .012;
        const angle = emitter.angle + prismGondola.prismAngle * .18 + (i - 2.5) * spread;
        const start = { x: prismHit.x + Math.cos(angle) * 5, y: prismHit.y + Math.sin(angle) * 5 };
        const path = traceRay(start, angle, rayObjects().filter(object => object.id !== prismHit.object.id));
        for (const segment of path) {
          drawBeam(segment.start, segment.hit, band.color, 9);
          activeBeams.push({ x1: segment.start.x, y1: segment.start.y, x2: segment.hit.x, y2: segment.hit.y, hit: segment.hit.object && segment.hit.object.id, band: band.name });
          if (segment.hit.object) tripRelayIfNeeded(segment.hit.object.id);
        }
        for (const lock of locks) {
          if (!path.some(segment => segment.hit.object && segment.hit.object.id === lock.id)) continue;
          lock.liveMask |= band.bit;
          if ((lock.requiredMask & band.bit) && Math.abs(lock.tuning) < .24) {
            lock.charge = Math.min(1, lock.charge + .108 * state.deltaSeconds);
          } else {
            lock.charge = Math.max(0, lock.charge - .018 * state.deltaSeconds);
          }
        }
      }
      if (state.cursorOnCanvas && Math.hypot(state.cursor.x - prism.x, state.cursor.y - prism.y) < 70) {
        ctx.fillStyle = "rgba(12,21,32,.88)";
        ctx.fillRect(prism.x + 28, prism.y - 22, 162, 42);
        ctx.font = "11px monospace";
        ctx.fillStyle = "#d6e0df";
        ctx.fillText(`ACTIVE  ${bands.filter(band => filter.mask & band.bit).map(band => band.name).join(" ")}`, prism.x + 36, prism.y - 3);
        ctx.fillStyle = "#d4bc83";
        ctx.fillText(`FILTER  ${filter.name}`, prism.x + 36, prism.y + 13);
      }
    }
    state.activeBeams = activeBeams;
    updateLockHud();
    if (locks.length && locks.every(lock => lock.charge >= 1)) triggerCelebration();
    const marker = prismHit;
    if (marker.normal) {
      ctx.save();
      ctx.translate(marker.x, marker.y);
      ctx.strokeStyle = marker.object.id.startsWith("prism:") ? "#bde8ed" : "#efd18b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.moveTo(-12, 0);
      ctx.lineTo(-5, 0);
      ctx.moveTo(5, 0);
      ctx.lineTo(12, 0);
      ctx.moveTo(0, -12);
      ctx.lineTo(0, -5);
      ctx.moveTo(0, 5);
      ctx.lineTo(0, 12);
      ctx.moveTo(0, 0);
      ctx.lineTo(marker.normal.x * 17, marker.normal.y * 17);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(emitter.x, emitter.y);
    ctx.rotate(emitter.angle);
    ctx.fillStyle = "#b89b63";
    ctx.beginPath();
    ctx.roundRect(-15, -12, 31, 24, 5);
    ctx.fill();
    ctx.fillStyle = "#f3edda";
    ctx.beginPath();
    ctx.arc(16, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(239,206,132,.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(66, 0);
    ctx.stroke();
    ctx.fillStyle = "#f1d38b";
    ctx.beginPath();
    ctx.arc(66, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#eee2c3";
    ctx.font = "10px monospace";
    ctx.fillText("SOLAR EMITTER · DRAG HANDLE TO AIM", 24, 245);
  }

  function polygon(points, fill, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (state.emitterDrag) {
    emitter.angle = Math.max(emitter.minAngle, Math.min(emitter.maxAngle, Math.atan2(point.y - emitter.y, point.x - emitter.x)));
    draw();
  }
  if (state.mirrorDrag) {
    state.mirrorDrag.angle = Math.atan2(point.y - state.mirrorDrag.y, point.x - state.mirrorDrag.x);
  }
  if (state.lockDrag) {
    const lock = state.lockDrag;
    const angle = Math.atan2(point.y - lock.y, point.x - lock.x) + Math.PI / 2;
    lock.tuning = Math.max(-.5, Math.min(.5, angle / Math.PI));
  }
  if (state.brakeDrag) {
    state.brakeDrag.brake.tension = Math.max(0, Math.min(1,
      (point.y - state.brakeDrag.y - 132) / 40));
  }
  if (state.prismDrag) {
    const prism = prismPosition(state.prismDrag.gondola);
    state.prismDrag.gondola.prismAngle = Math.atan2(point.y - prism.y, point.x - prism.x);
  }

  function drawSnow() {
    ctx.save();
    ctx.strokeStyle = "rgba(228,238,240,.55)";
    ctx.lineWidth = 1;
    for (const flake of state.snow) {
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.moveTo(flake.x, flake.y);
      ctx.lineTo(flake.x + state.windForce * 8, flake.y + flake.length);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, -900, 0, 950);
    sky.addColorStop(0, "#111b31");
    sky.addColorStop(.52, "#293e59");
    sky.addColorStop(1, "#718397");
    ctx.fillStyle = sky;
    ctx.fillRect(-2400, -900, 6000, 2000);
    for (let i = 0; i < 145; i += 1) {
      const x = ((i * 197 + 41) % 3100) - 900;
      const y = (i * 83 + 17) % 315;
      const twinkle = .35 + .35 * Math.sin(state.clock * .001 + i * 4);
      ctx.fillStyle = `rgba(241, 238, 224, ${twinkle})`;
      ctx.fillRect(x, y, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
    }

    ctx.fillStyle = "rgba(228, 219, 194, .8)";
    ctx.beginPath();
    ctx.arc(1040, 112, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(246, 225, 175, .13)";
    ctx.beginPath();
    ctx.arc(1040, 112, 57, 0, Math.PI * 2);
    ctx.fill();

    for (let repeat = -2; repeat <= 3; repeat += 1) {
      ctx.save();
      ctx.translate(repeat * 1280, 0);
      polygon([[0,325],[142,166],[223,244],[348,105],[482,272],[612,146],[760,308],[901,143],[1041,269],[1165,123],[1280,260],[1280,520],[0,520]], "#64758b", .58);
      polygon([[48,350],[220,195],[327,286],[477,140],[586,294],[745,169],[884,322],[1050,157],[1190,299],[1280,227],[1280,545],[0,545]], "#485d76", .7);
      polygon([[105,209],[142,166],[181,205],[160,197],[145,204],[129,192]], "#d5d9d4");
      polygon([[308,153],[348,105],[391,158],[370,149],[348,161],[332,148]], "#e1e2db");
      polygon([[576,185],[612,146],[653,190],[635,182],[615,193],[601,181]], "#e0e1dc");
      polygon([[865,181],[901,143],[941,187],[924,179],[905,192],[889,178]], "#e5e3db");
      polygon([[1127,168],[1165,123],[1207,172],[1187,163],[1168,176],[1150,163]], "#e7e5df");
      polygon([[0,442],[160,313],[290,420],[430,295],[585,440],[750,319],[930,432],[1084,299],[1280,422],[1280,720],[0,720]], "#2c4055");
      polygon([[0,530],[168,390],[310,505],[486,362],[644,515],[829,387],[1001,516],[1167,365],[1280,458],[1280,720],[0,720]], "#20344a");
      polygon([[0,617],[180,484],[340,611],[506,465],[670,617],[855,467],[1030,608],[1191,451],[1280,525],[1280,720],[0,720]], "#172a40");
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = .12;
    for (let i = 0; i < 5; i += 1) {
      const x = ((state.clock * (.012 + i * .002) + i * 370) % 3000) - 800;
      const y = 410 + i * 34;
      const mist = ctx.createRadialGradient(x, y, 10, x, y, 230);
      mist.addColorStop(0, "#dce5e8");
      mist.addColorStop(1, "rgba(220,229,232,0)");
      ctx.fillStyle = mist;
      ctx.fillRect(x - 230, y - 70, 460, 140);
    }
    ctx.restore();
  }

  function drawCable() {
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(19, 25, 32, .82)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cable.x1, cable.y1);
    ctx.lineTo(cable.x2, cable.y2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(198, 169, 111, .7)";
    ctx.lineWidth = 1;
    ctx.stroke();
    const length = Math.hypot(cable.x2 - cable.x1, cable.y2 - cable.y1);
    const nx = -(cable.y2 - cable.y1) / length;
    const ny = (cable.x2 - cable.x1) / length;
    state.waves = state.waves.filter(wave => state.clock - wave.start < 2500);
    for (const wave of state.waves) {
      const progress = (state.clock - wave.start) / 2500;
      ctx.strokeStyle = `rgba(242, 206, 126, ${1 - progress})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 80; i += 1) {
        const t = i / 80;
        const envelope = Math.sin(Math.PI * Math.min(1, progress + .04)) * Math.exp(-Math.abs(t - progress) * 13);
        const offset = Math.sin((t - progress) * 38) * wave.amplitude * envelope;
        const x = cable.x1 + (cable.x2 - cable.x1) * t + nx * offset;
        const y = cable.y1 + (cable.y2 - cable.y1) * t + ny * offset;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 13; i += 1) {
      const t = ((state.clock * .00011 * cable.direction + i / 13) % 1 + 1) % 1;
      const x = cable.x1 + (cable.x2 - cable.x1) * t;
      const y = cable.y1 + (cable.y2 - cable.y1) * t;
      ctx.fillStyle = "rgba(234, 214, 166, .75)";
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    for (const tower of towers) drawTower(tower);
    for (const t of [.045, .955]) {
      const x = cable.x1 + (cable.x2 - cable.x1) * t;
      const y = cable.y1 + (cable.y2 - cable.y1) * t;
      ctx.strokeStyle = "#b99b62";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 11);
      ctx.lineTo(x - 4, y - 5);
      ctx.lineTo(x + 1, y - 11);
      ctx.lineTo(x + 6, y - 5);
      ctx.lineTo(x + 11, y - 11);
      ctx.stroke();
      ctx.fillStyle = "#e3d3a9";
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function cableDistance(point) {
    const dx = cable.x2 - cable.x1;
    const dy = cable.y2 - cable.y1;
    const t = Math.max(0, Math.min(1, ((point.x - cable.x1) * dx + (point.y - cable.y1) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(point.x - cable.x1 - dx * t, point.y - cable.y1 - dy * t);
  }

  function activateCable(amplitude) {
    if (state.rewindSteps > 0) {
      state.snapshots.splice(state.snapshots.length - state.rewindSteps);
      state.rewindSteps = 0;
      state.rewindOrigin = null;
    }
    state.snapshots.push(captureSnapshot());
    if (state.snapshots.length > 10) state.snapshots.shift();
    updateRewindHud();
    playTone(104, .16, "triangle", .12);
    state.activationCount += 1;
    state.waves.push({ start: state.clock, amplitude: Math.max(3, Math.min(42, amplitude)), hitGondolas: [] });
    if (state.activationCount % 3 === 0) {
      playTone(76, .42, "sawtooth", .16);
      cable.direction *= -1;
      gondolas.forEach(gondola => {
        gondola.progressVelocity += cable.direction * .24;
        gondola.angularVelocity += cable.direction * .22;
      });
      showToast("MECHANICAL CLANK · CONVEYOR REVERSED");
    } else if (state.activationCount % 3 === 2) {
      showToast(`CABLE PLUCKED · ${state.activationCount} · REVERSAL NEXT`);
    } else {
      showToast(`CABLE PLUCKED · ${state.activationCount}`);
    }
    draw();
  }

  function drawTower(tower) {
    ctx.save();
    ctx.translate(tower.x, tower.y + 10);
    ctx.fillStyle = "rgba(10,18,27,.56)";
    ctx.beginPath();
    ctx.ellipse(0, tower.height, 74, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3b4850";
    ctx.beginPath();
    ctx.moveTo(-26, tower.height);
    ctx.lineTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(28, tower.height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#c5a666";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-21, tower.height * .68);
    ctx.lineTo(22, tower.height * .68);
    ctx.moveTo(-17, tower.height * .36);
    ctx.lineTo(18, tower.height * .36);
    ctx.moveTo(-13, 0);
    ctx.lineTo(24, tower.height);
    ctx.moveTo(13, 0);
    ctx.lineTo(-24, tower.height);
    ctx.stroke();
    ctx.fillStyle = "#a9abb0";
    ctx.font = "10px monospace";
    ctx.textAlign = "center";
    ctx.fillText(tower.id, 0, tower.height + 24);
    ctx.restore();
    const sockX = tower.x - 20;
    const sockY = tower.y - 27;
    const sockAngle = state.windForce * .45 * Math.sin(state.clock * .001 + tower.x);
    ctx.save();
    ctx.translate(sockX, sockY);
    ctx.strokeStyle = "#d5d0c0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(0, 9);
    ctx.stroke();
    ctx.rotate(sockAngle);
    ctx.fillStyle = "#d16d63";
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(21, -6);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const brakeX = tower.x + 37;
    const brakeY = tower.y + 105;
    const brakePull = tower.brake.tension;
    ctx.strokeStyle = "#b9a16d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(brakeX, brakeY);
    ctx.lineTo(brakeX + 16 * brakePull, brakeY + 27 + 23 * brakePull);
    ctx.stroke();
    ctx.fillStyle = brakePull > 0 ? "#f2c56f" : "#c2a66d";
    ctx.beginPath();
    ctx.arc(brakeX + 16 * brakePull, brakeY + 27 + 23 * brakePull, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d4c393";
    ctx.font = "8px monospace";
    ctx.fillText("BRAKE", brakeX - 10, brakeY - 9);

    const wheel = wheels.find(item => item.towerId === tower.id);
    if (!wheel) return;
    wheel.rotation += .012 * cable.direction;
    const highlighted = hoveredWheel === wheel;
    ctx.save();
    ctx.translate(wheel.x, wheel.y);
    ctx.rotate(wheel.rotation);
    ctx.strokeStyle = highlighted ? "#f1d38b" : "#c7a86c";
    ctx.lineWidth = highlighted ? 3 : 2;
    ctx.fillStyle = "#343a3b";
    ctx.beginPath();
    ctx.arc(0, 0, wheel.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let spoke = 0; spoke < 8; spoke += 1) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, wheel.radius - 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#e0c47e";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    const warning = state.activationCount % 3 === 2;
    for (let marker = 0; marker < 3; marker += 1) {
      const angle = -Math.PI / 2 + marker * Math.PI / 3;
      ctx.fillStyle = marker === (state.activationCount + 2) % 3
        ? (warning ? `rgba(255,73,71,${.55 + .4 * Math.sin(state.clock * .012)})` : "#f2d89a")
        : "rgba(224,211,182,.42)";
      ctx.font = "7px monospace";
      ctx.textAlign = "center";
      ctx.fillText(["I", "II", "III"][marker],
        Math.cos(angle) * 25, Math.sin(angle) * 25 + 2);
    }
    ctx.restore();

    if (highlighted) {
      ctx.save();
      ctx.strokeStyle = "#e9c779";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(wheel.x, wheel.y, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#f4e3ba";
      ctx.font = "11px monospace";
      ctx.fillText(`↻ ${cable.direction > 0 ? "EAST" : "WEST"} · ${wheel.cableId}`, wheel.x + 30, wheel.y - 22);
      ctx.restore();
    }
  }

  function draw() {
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.fillStyle = "#111b31";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const camera = state.camera;
    const shake = state.clock < state.shakeUntil ? 4 * Math.sin(state.clock * .08) : 0;
    ctx.setTransform(state.dpr * camera.zoom, 0, 0, state.dpr * camera.zoom,
      state.dpr * (WIDTH / 2 - camera.x * camera.zoom + shake),
      state.dpr * (HEIGHT / 2 - camera.y * camera.zoom + shake * .45));
    drawBackground();
    drawSnow();
    drawCable();
    for (const mirror of mirrors) drawMirror(mirror);
    for (const relay of relays) drawRelay(relay);
    drawOptics();
    for (const lock of locks) drawLock(lock);
    for (const gondola of gondolas) drawGondola(gondola);
    drawFilterTray();
    drawDraftPreview();
    drawCelebration();
    updateInspector();
  }

  function gondolaPosition(gondola) {
    const pivot = {
      x: cable.x1 + (cable.x2 - cable.x1) * gondola.progress,
      y: cable.y1 + (cable.y2 - cable.y1) * gondola.progress
    };
    return {
      pivot,
      x: pivot.x + Math.sin(gondola.angle) * gondola.length,
      y: pivot.y + Math.cos(gondola.angle) * gondola.length
    };
  }

  function drawGondola(gondola) {
    const position = gondolaPosition(gondola);
    ctx.save();
    ctx.strokeStyle = "#b9a16d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(position.pivot.x, position.pivot.y);
    ctx.lineTo(position.x, position.y - 20);
    ctx.stroke();
    ctx.translate(position.x, position.y);
    ctx.rotate(gondola.angle * .38);
    ctx.fillStyle = "rgba(10,18,27,.56)";
    ctx.beginPath();
    ctx.ellipse(0, 29, 49, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b99b62";
    ctx.beginPath();
    ctx.roundRect(-gondola.width / 2, -gondola.height / 2, gondola.width, gondola.height, 10);
    ctx.fill();
    ctx.strokeStyle = "#ead9b5";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#9bb7c5";
    ctx.beginPath();
    ctx.roundRect(-gondola.width / 2 + 7, -gondola.height / 2 + 7, gondola.width - 14, gondola.height - 20, 6);
    ctx.fill();
    ctx.fillStyle = "rgba(25,42,57,.56)";
    ctx.fillRect(-gondola.width / 2 + 6, 1, gondola.width - 12, 4);
    ctx.save();
    ctx.translate(-20, -gondola.height / 2 - 3);
    ctx.rotate(gondola.louverAngle);
    ctx.strokeStyle = "#e4d7b5";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.fillStyle = "#d8bc7c";
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(27, -22);
    ctx.fillStyle = gondola.shutterOpen ? "#daa55a" : "#7f9da4";
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f4ebd2";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, gondola.shutterOpen ? 5 : 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#f3e7c7";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(gondola.id, 0, 31);
    ctx.save();
    ctx.translate(0, -20);
    ctx.rotate(gondola.prismAngle);
    ctx.fillStyle = "rgba(133,222,230,.65)";
    ctx.strokeStyle = "#d4f4ed";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, 9);
    ctx.lineTo(0, -11);
    ctx.lineTo(11, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function updateGondolas(deltaSeconds) {
    const dt = Math.min(deltaSeconds, .04);
    state.deltaSeconds = dt;
    updateCelebration(dt);
    state.windForce = windAt(state.clock);
    while (state.snow.length < 72) {
      state.snow.push({
        x: Math.random() * 2600 - 700,
        y: Math.random() * 1000 - 100,
        length: 5 + Math.random() * 10,
        alpha: .2 + Math.random() * .45
      });
    }
    for (const flake of state.snow) {
      flake.x += (state.windForce * 70 + 12) * dt;
      flake.y += (24 + state.windForce * 17) * dt;
      if (flake.y > 820 || flake.x > 2200) {
        flake.x = -600 - Math.random() * 400;
        flake.y = -60 - Math.random() * 160;
      }
    }
    for (const gondola of gondolas) {
      if (state.gondolaDrag && state.gondolaDrag.gondola === gondola) continue;
      for (const wave of state.waves) {
        const arrival = gondola.progress * 2500;
        const elapsed = state.clock - wave.start;
        if (elapsed >= arrival && elapsed < arrival + 80 && !wave.hitGondolas.includes(gondola.id)) {
          wave.hitGondolas.push(gondola.id);
          gondola.angularVelocity -= wave.amplitude * .009;
          gondola.progressVelocity += cable.direction * wave.amplitude * .001;
        }
      }
      const windTorque = state.windForce * Math.sin(gondola.louverAngle + .25) * 1.8;
      gondola.angularVelocity += (-Math.sin(gondola.angle) * 2.15 + windTorque) * dt;
      gondola.angularVelocity *= Math.pow(gondola.damping, dt * 60);
      gondola.angle += gondola.angularVelocity * dt;
      gondola.progress = Math.max(.06, Math.min(.94, gondola.progress + gondola.progressVelocity * dt));
      gondola.progressVelocity *= Math.pow(.996, dt * 60);
    }
    const cableLength = Math.hypot(cable.x2 - cable.x1, cable.y2 - cable.y1);
    for (let i = 0; i < gondolas.length; i += 1) {
      const first = gondolas[i];
      if (first.progress < .075 || first.progress > .925) {
        first.progress = Math.max(.075, Math.min(.925, first.progress));
        first.progressVelocity *= -.62;
        first.angularVelocity += first.progressVelocity * .18;
      }
      for (let j = i + 1; j < gondolas.length; j += 1) {
        const second = gondolas[j];
        const separation = (second.progress - first.progress) * cableLength;
        const minimum = (first.width + second.width) * .78;
        if (Math.abs(separation) < minimum) {
          const direction = separation >= 0 ? 1 : -1;
          const correction = (minimum - Math.abs(separation)) / cableLength / 2;
          first.progress -= direction * correction;
          second.progress += direction * correction;
          const incoming = second.progressVelocity - first.progressVelocity;
          if (incoming * direction < 0) {
            const impulse = incoming * .82;
            first.progressVelocity += impulse;
            second.progressVelocity -= impulse;
            first.angularVelocity += impulse * direction * .32;
            second.angularVelocity -= impulse * direction * .32;
          }
        }
      }
    }
  }

  function windAt(time) {
    return state.windScale * (
      .26 + .43 * (Math.sin(time * .00029) + 1) / 2
      + .16 * Math.max(0, Math.sin(time * .00009 - 1.2))
    );
  }

  function updateInspector() {
    debugActivation.textContent = String(state.activationCount);
    debugWind.textContent = state.windForce.toFixed(2);
    debugBeams.textContent = String(state.activeBeams.length);
    debugCursor.textContent = state.cursorOnCanvas
      ? `${Math.round(state.cursor.x)}, ${Math.round(state.cursor.y)}`
      : "—, —";
    windValue.textContent = `WIND ${state.windForce.toFixed(2)}`;
    windNeedle.style.transform = `rotate(${(state.windForce - .45) * 125}deg)`;
    if (!windForecast.childElementCount) {
      for (let i = 0; i < 8; i += 1) windForecast.append(document.createElement("i"));
    }
    Array.from(windForecast.children).forEach((bar, index) => {
      const forecast = windAt(state.clock + (index + 1) * 1250);
      bar.style.height = `${Math.round(3 + forecast * 15)}px`;
      bar.classList.toggle("gust", forecast > .58);
    });
  }

  function updateLockHud() {
    for (const lock of locks) {
      const tab = lockHud.querySelector(`[data-lock-id="${lock.id}"]`);
      if (!tab) continue;
      const incoming = bands.filter(band => lock.liveMask & band.bit).map(band => band.name).join(" ") || "—";
      const live = tab.querySelector(".lock-live");
      live.textContent = `IN  ${incoming}`;
      live.classList.toggle("active", lock.liveMask !== 0);
      tab.setAttribute("aria-label", `${lock.id}. Required ${bands.filter(band => lock.requiredMask & band.bit).map(band => band.name).join(", ")}. Incoming ${incoming}.`);
    }
  }

  function addLockHudTab(lock) {
    const tab = document.createElement("button");
    tab.className = "lock-tab";
    tab.type = "button";
    tab.dataset.lockId = lock.id;
    const title = document.createElement("span");
    title.textContent = `${lock.id} · TARGET ${bands.filter(band => lock.requiredMask & band.bit).map(band => band.name).join("")}`;
    const live = document.createElement("span");
    live.className = "lock-live";
    live.textContent = "IN  —";
    tab.append(title, live);
    lockHud.append(tab);
  }
  locks.forEach(addLockHudTab);

  function placeArchitectItem(point) {
    const tool = architectTool.value;
    if (tool === "tower") {
      const tower = { id: `T-${String(towers.length + 1).padStart(2, "0")}`, x: point.x, y: point.y, height: 170, brake: { tension: 0 } };
      towers.push(tower);
      wheels.push({ id: `SW-${String(wheels.length + 1).padStart(2, "0")}`, towerId: tower.id, cableId: cable.id, x: point.x, y: point.y, radius: 15, rotation: 0 });
    } else if (tool === "cable") {
      if (!state.architectCableStart) {
        state.architectCableStart = { x: point.x, y: point.y };
        showToast("CABLE START SET · CLICK AN ENDPOINT");
        return;
      }

      cable.x1 = state.architectCableStart.x;
      cable.y1 = state.architectCableStart.y;
      cable.x2 = point.x;
      cable.y2 = point.y;
      towers[0].x = cable.x1;
      towers[0].y = cable.y1;
      towers[1].x = cable.x2;
      towers[1].y = cable.y2;
      wheels[0].x = cable.x1;
      wheels[0].y = cable.y1;
      wheels[1].x = cable.x2;
      wheels[1].y = cable.y2;
      state.architectCableStart = null;
    } else if (tool === "emitter") {
      emitter.x = point.x;
      emitter.y = point.y;
    } else if (tool === "lock") {
      const lock = { id: `L-${String(locks.length + 1).padStart(2, "0")}`, x: point.x, y: point.y, radius: 25, requiredMask: 8, tuning: 0, charge: 0, liveMask: 0 };
      locks.push(lock);
      addLockHudTab(lock);
    } else if (tool === "mirror") {
      mirrors.push({ id: `M-${String(mirrors.length + 1).padStart(2, "0")}`, x: point.x, y: point.y, angle: 0, length: 130 });
    } else if (tool === "absorption") {
      const lock = locks.find(item => Math.hypot(point.x - item.x, point.y - item.y) < 110);
      if (lock) {
        const masks = [1, 2, 4, 8, 16, 32, 63];
        const index = masks.indexOf(lock.requiredMask);
        lock.requiredMask = masks[(index + 1 + masks.length) % masks.length];
        updateLockHud();
      }
    }
    showToast(`ARCHITECT · ${tool.toUpperCase()} UPDATED`);
    draw();
  }

  function loadLevel(index) {
    const config = levelConfigs[index];
    if (!config) return;
    state.levelIndex = index;
    state.windScale = config.windScale;
    state.activationCount = 0;
    state.waves = [];
    state.snapshots = [];
    state.rewindSteps = 0;
    state.rewindOrigin = null;
    state.completed = false;
    state.burstParticles.length = 0;
    cable.direction = 1;
    emitter.angle = config.emitterAngle;
    locks.splice(0, locks.length, ...config.locks.map((lock, lockIndex) => ({
      id: `L-${String(lockIndex + 1).padStart(2, "0")}`,
      radius: 25,
      tuning: 0,
      charge: 0,
      liveMask: 0,
      ...lock
    })));
    lockHud.replaceChildren();
    locks.forEach(addLockHudTab);
    relays.forEach(relay => { relay.tripped = false; });
    const levelRelays = config.relays || [{ x: 970, y: 506, radius: 16 }];
    relays.splice(0, relays.length, ...levelRelays.map((relay, relayIndex) => ({
      id: `R-${String(relayIndex + 1).padStart(2, "0")}`,
      radius: 16,
      tripped: false,
      ...relay
    })));
    const levelMirrors = config.mirrors || [{ x: 850, y: 474, angle: .18, length: 130 }];
    mirrors.splice(0, mirrors.length, ...levelMirrors.map((mirror, mirrorIndex) => ({
      id: `M-${String(mirrorIndex + 1).padStart(2, "0")}`,
      length: 130,
      ...mirror
    })));
    gondolas.forEach((gondola, gondolaIndex) => {
      gondola.progress = config.gondolaProgress[gondolaIndex] || .7;
      gondola.angle = gondolaIndex ? -.08 : .11;
      gondola.angularVelocity = 0;
      gondola.progressVelocity = 0;
      gondola.louverAngle = 0;
      gondola.prismAngle = 0;
      gondola.shutterOpen = true;
      gondola.filterIndex = config.filterIndex || 0;
    });
    state.camera.x = WIDTH / 2;
    state.camera.y = HEIGHT / 2;
    state.camera.zoom = 1;
    levelSelect.value = String(index);
    updateRewindHud();
    showToast(`LEVEL ${String(index + 1).padStart(2, "0")} · ${config.name.toUpperCase()}`);
    draw();
  }

  function setDebug(enabled) {
    state.debug = enabled;
    debugPanel.hidden = !enabled;
    debugToggle.setAttribute("aria-pressed", String(enabled));
    draw();
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    const screenX = (event.clientX - rect.left) * WIDTH / rect.width;
    const screenY = (event.clientY - rect.top) * HEIGHT / rect.height;
    return {
      x: (screenX - WIDTH / 2) / state.camera.zoom + state.camera.x,
      y: (screenY - HEIGHT / 2) / state.camera.zoom + state.camera.y
    };
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => toast.classList.remove("visible"), 1500);
  }

  function initializeAudio() {
    if (state.audioContext) return true;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      showToast("WEB AUDIO IS NOT AVAILABLE IN THIS BROWSER");
      return false;
    }
    state.audioContext = new AudioContextClass();
    state.masterGain = state.audioContext.createGain();
    state.masterGain.gain.value = .2;
    state.masterGain.connect(state.audioContext.destination);

    const ambient = state.audioContext.createOscillator();
    const ambientGain = state.audioContext.createGain();
    const filter = state.audioContext.createBiquadFilter();
    ambient.type = "sawtooth";
    ambient.frequency.value = 58;
    filter.type = "lowpass";
    filter.frequency.value = 150;
    ambientGain.gain.value = .026;
    ambient.connect(filter);
    filter.connect(ambientGain);
    ambientGain.connect(state.masterGain);
    ambient.start();
    return true;
  }

  function playTone(frequency, duration, waveform = "sine", volume = .1) {
    if (!state.audioEnabled || !state.audioContext) return;
    const now = state.audioContext.currentTime;
    const oscillator = state.audioContext.createOscillator();
    const gain = state.audioContext.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(gain);
    gain.connect(state.masterGain);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function playLockChord(lock) {
    const notes = [261.63, 293.66, 329.63, 349.23, 392, 440];
    bands.forEach((band, index) => {
      if (lock.requiredMask & band.bit) playTone(notes[index], .8, "sine", .08);
    });
  }

  canvas.addEventListener("pointermove", event => {
    if (state.panPointer) {
      const rect = canvas.getBoundingClientRect();
      const factor = WIDTH / rect.width / state.camera.zoom;
      state.camera.x -= (event.clientX - state.panPointer.x) * factor;
      state.camera.y -= (event.clientY - state.panPointer.y) * factor;
      state.panPointer.x = event.clientX;
      state.panPointer.y = event.clientY;
      draw();
    }
    const point = pointerPosition(event);
    if (state.architectMode) {
      state.ignoreCableClickUntil = Date.now() + 400;
      placeArchitectItem(point);
      return;
    }
    const brake = towers.find(tower => {
      const handleX = tower.x + 37 + 16 * tower.brake.tension;
      const handleY = tower.y + 105 + 27 + 23 * tower.brake.tension;
      return Math.hypot(point.x - handleX, point.y - handleY) < 18;
    });
    if (brake) {
      state.brakeDrag = brake;
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    const breaker = relays.find(relay => Math.hypot(point.x - relay.x, point.y - relay.y) < 27);
    if (breaker && breaker.tripped) {
      breaker.tripped = false;
      state.shakeUntil = 0;
      showToast("BREAKER RESET · RELAY RE-ARMED");
      draw();
      return;
    }
    if (state.cableDrag) {
      state.cableDrag.amplitude = point.y - state.cableDrag.anchorY;
      draw();
    }
    state.cursor.x = point.x;
    state.cursor.y = point.y;
    state.cursorOnCanvas = true;
    hoveredWheel = wheels.find(wheel => Math.hypot(wheel.x - point.x, wheel.y - point.y) < wheel.radius + 10) || null;
    if (state.gondolaDrag) {
      const gondola = state.gondolaDrag.gondola;
      const position = gondolaPosition(gondola);
      const angle = Math.atan2(point.x - position.pivot.x, point.y - position.pivot.y);
      const now = performance.now();
      const elapsed = Math.max(.001, (now - state.gondolaDrag.time) / 1000);
      let difference = angle - gondola.angle;
      while (difference > Math.PI) difference -= Math.PI * 2;
      while (difference < -Math.PI) difference += Math.PI * 2;
      gondola.angularVelocity = difference / elapsed * .18;
      gondola.angle = angle;
      state.gondolaDrag.time = now;
      draw();
    }
    updateInspector();
    draw();
  });
  canvas.addEventListener("pointerleave", () => {
    state.cursorOnCanvas = false;
    state.panPointer = null;
    updateInspector();
  });
  canvas.addEventListener("pointerdown", event => {
    if (event.button === 1) {
      event.preventDefault();
      state.panPointer = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
    } else if (event.button === 0) {
      const point = pointerPosition(event);
      const dialLock = locks.find(lock => Math.hypot(point.x - lock.x, point.y - lock.y) < 72);
      if (dialLock && Math.hypot(point.x - dialLock.x, point.y - dialLock.y) > 31) {
        state.lockDrag = dialLock;
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      const trayX = 354;
      const trayY = 654;
      const filterIndex = filters.findIndex((filter, index) => {
        const left = trayX + index * 116;
        return point.x >= left && point.x <= left + 106 && point.y >= trayY - 9 && point.y <= trayY + 19;
      });
      if (filterIndex >= 0) {
        state.filterDrag = { filter: filters[filterIndex] };
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      const shutter = gondolas.find(gondola => {
        const position = gondolaPosition(gondola);
        return Math.hypot(point.x - (position.x + 27), point.y - (position.y - 22)) < 15;
      });
      if (shutter) {
        shutter.shutterOpen = !shutter.shutterOpen;
        showToast(shutter.shutterOpen ? "SHUTTER OPEN · WIDE FAN" : "SHUTTER CLOSED · TIGHT BEAM");
        draw();
        return;
      }
      const handle = {
        x: emitter.x + Math.cos(emitter.angle) * 66,
        y: emitter.y + Math.sin(emitter.angle) * 66
      };
      if (Math.hypot(point.x - handle.x, point.y - handle.y) < 18) {
        state.emitterDrag = true;
        canvas.setPointerCapture(event.pointerId);
        canvas.style.cursor = "crosshair";
        return;
      }
      const mirror = mirrors.find(item => {
        const handleX = item.x + Math.cos(item.angle) * item.length / 2;
        const handleY = item.y + Math.sin(item.angle) * item.length / 2;
        return Math.hypot(point.x - handleX, point.y - handleY) < 22
          || Math.hypot(point.x - item.x, point.y - item.y) < item.length / 2;
      });
      if (mirror) {
        state.mirrorDrag = mirror;
        canvas.setPointerCapture(event.pointerId);
        canvas.style.cursor = "grabbing";
        return;
      }
      const grabbedPrism = gondolas.find(gondola => {
        const prism = prismPosition(gondola);
        return Math.hypot(point.x - prism.x, point.y - prism.y) < 20;
      });
      if (grabbedPrism) {
        state.prismDrag = { gondola: grabbedPrism };
        canvas.setPointerCapture(event.pointerId);
        canvas.style.cursor = "grabbing";
        return;
      }
      const louver = gondolas.find(gondola => {
        const position = gondolaPosition(gondola);
        return Math.hypot(point.x - (position.x - 20), point.y - (position.y - 39)) < 18;
      });
      if (louver) {
        louver.louverAngle = louver.louverAngle >= .6 ? -.6 : louver.louverAngle + .24;
        showToast(`ROOF LOUVER · ${Math.round(louver.louverAngle * 57.3)}°`);
        draw();
        return;
      }
      const grabbedGondola = gondolas.find(gondola => {
        const position = gondolaPosition(gondola);
        return Math.hypot(point.x - position.x, point.y - position.y) < 48;
      });
      if (grabbedGondola) {
        state.gondolaDrag = { gondola: grabbedGondola, time: performance.now() };
        canvas.setPointerCapture(event.pointerId);
        canvas.style.cursor = "grabbing";
      } else if (cableDistance(point) < 20) {
        const projection = ((point.x - cable.x1) * (cable.x2 - cable.x1) + (point.y - cable.y1) * (cable.y2 - cable.y1))
          / ((cable.x2 - cable.x1) ** 2 + (cable.y2 - cable.y1) ** 2);
        const cableY = cable.y1 + (cable.y2 - cable.y1) * projection;
        state.cableDrag = { anchorY: cableY, amplitude: point.y - cableY };
        canvas.setPointerCapture(event.pointerId);
        canvas.style.cursor = "ns-resize";
      }
    }
  });
  canvas.addEventListener("pointerup", event => {
    if (state.brakeDrag) {
      const tension = state.brakeDrag.brake.tension;
      const direction = cable.direction;
      gondolas.forEach(gondola => {
        gondola.progressVelocity += direction * tension * .55;
        gondola.angularVelocity += direction * tension * .18;
      });
      state.brakeDrag.brake.tension = 0;
      state.brakeDrag = null;
      showToast(`BRAKE RELEASED · ${Math.round(tension * 100)}% KINETIC TENSION`);
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      draw();
      return;
    }
    if (state.filterDrag) {
      const point = pointerPosition(event);
      const target = gondolas.find(gondola => {
        const prism = prismPosition(gondola);
        return Math.hypot(point.x - prism.x, point.y - prism.y) < 64;
      });
      if (target) {
        target.filterIndex = filters.indexOf(state.filterDrag.filter);
        showToast(`FILTER INSTALLED · ${state.filterDrag.filter.name}`);
      }
      state.filterDrag = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      draw();
      return;
    }
    state.emitterDrag = false;
    state.prismDrag = null;
    state.mirrorDrag = null;
    state.lockDrag = null;
    if (state.gondolaDrag) {
      state.gondolaDrag = null;
      canvas.style.cursor = "crosshair";
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    }
    if (state.cableDrag) {
      activateCable(state.cableDrag.amplitude);
      state.cableDrag = null;
      state.ignoreCableClickUntil = Date.now() + 300;
      canvas.style.cursor = "crosshair";
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    }
    if (state.panPointer) {
      state.panPointer = null;
      canvas.style.cursor = "crosshair";
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    }
  });
  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    const pointer = pointerPosition(event);
    const dialLock = locks.find(lock => Math.hypot(pointer.x - lock.x, pointer.y - lock.y) < 72);
    if (dialLock) {
      dialLock.tuning = Math.max(-.5, Math.min(.5, dialLock.tuning - Math.sign(event.deltaY) * .06));
      draw();
      return;
    }
    const gondola = gondolas.find(item => {
      const position = gondolaPosition(item);
      return Math.hypot(pointer.x - position.x, pointer.y - position.y) < 60;
    });
    if (gondola) {
      const prism = prismPosition(gondola);
      if (Math.hypot(pointer.x - prism.x, pointer.y - prism.y) < 30) {
        const detent = Math.PI / 12;
        gondola.prismAngle = Math.round((gondola.prismAngle - event.deltaY * .006) / detent) * detent;
        showToast(`PRISM · ${Math.round(gondola.prismAngle * 180 / Math.PI)}°`);
        draw();
        return;
      }
      gondola.louverAngle = Math.max(-.7, Math.min(.7, gondola.louverAngle - event.deltaY * .001));
      draw();
      return;
    }
    const before = pointerPosition(event);
    const zoomFactor = Math.exp(-event.deltaY * .001);
    state.camera.zoom = Math.max(.55, Math.min(2.4, state.camera.zoom * zoomFactor));
    const after = pointerPosition(event);
    state.camera.x += before.x - after.x;
    state.camera.y += before.y - after.y;
    draw();
  }, { passive: false });
  canvas.addEventListener("click", event => {
    if (Date.now() < state.ignoreCableClickUntil) return;
    const point = pointerPosition(event);
    if (cableDistance(point) < 18) activateCable(10);
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Tab") {
      event.preventDefault();
      architectToggle.click();
    }
    if (event.key === "`" || event.key === "~") setDebug(!state.debug);
    if (event.key === "Shift") {
      state.drafting = true;
      draftToggle.setAttribute("aria-pressed", "true");
      draw();
    }
    if (event.code === "Space") {
      event.preventDefault();
      gondolas[0].shutterOpen = !gondolas[0].shutterOpen;
      showToast(gondolas[0].shutterOpen ? "SHUTTER OPEN · WIDE FAN" : "SHUTTER CLOSED · TIGHT BEAM");
      draw();
    }
  });
  debugToggle.addEventListener("click", () => setDebug(!state.debug));
  architectToggle.addEventListener("click", () => {
    state.architectMode = !state.architectMode;
    architectToggle.setAttribute("aria-pressed", String(state.architectMode));
    architectTool.hidden = !state.architectMode;
    state.architectCableStart = null;
    showToast(state.architectMode ? "ARCHITECT MODE · CHOOSE A PLACEMENT TOOL" : "ARCHITECT MODE CLOSED");
  });
  levelSelect.addEventListener("change", () => loadLevel(Number(levelSelect.value)));
  titleScreen.addEventListener("click", event => {
    const button = event.target.closest("[data-level]");
    if (!button) return;
    levelSelect.value = button.dataset.level;
    titleScreen.querySelectorAll("[data-level]").forEach(item => item.classList.toggle("selected", item === button));
    loadLevel(Number(button.dataset.level));
  });
  startExpedition.addEventListener("click", () => {
    loadLevel(Number(levelSelect.value));
    titleScreen.hidden = true;
  });
  draftToggle.addEventListener("click", () => {
    state.drafting = !state.drafting;
    draftToggle.setAttribute("aria-pressed", String(state.drafting));
    draw();
  });
  audioToggle.addEventListener("click", async () => {
    if (!initializeAudio()) return;
    state.audioEnabled = !state.audioEnabled;
    if (state.audioEnabled) await state.audioContext.resume();
    state.masterGain.gain.value = state.audioEnabled ? .2 : 0;
    audioToggle.textContent = state.audioEnabled ? "AUDIO ON" : "AUDIO OFF";
    audioToggle.setAttribute("aria-pressed", String(state.audioEnabled));
  });
  lockHud.addEventListener("click", event => {
    const button = event.target.closest("[data-lock-id]");
    if (!button) return;
    const lock = locks.find(item => item.id === button.dataset.lockId);
    if (lock) {
      playLockChord(lock);
      state.camera.x = lock.x;
      state.camera.y = lock.y;
      state.camera.zoom = 1.65;
      draw();
    }
  });
  window.addEventListener("resize", resize);

  loadLevel(0);
  resize();
  window.requestAnimationFrame(function frame(time) {
    updateGondolas(lastFrame ? (time - lastFrame) / 1000 : 0);
    lastFrame = time;
    state.clock = time;
    draw();
    window.requestAnimationFrame(frame);
  });
})();
