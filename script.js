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

  const state = {
    activationCount: 0,
    windForce: 0,
    activeBeams: [],
    cursor: { x: 0, y: 0 },
    cursorOnCanvas: false,
    debug: false,
    dpr: 1,
    displayScale: 1
  };

  const cable = { x1: 122, y1: 380, x2: 1158, y2: 310 };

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

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#111b31");
    sky.addColorStop(.52, "#293e59");
    sky.addColorStop(1, "#718397");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "rgba(228, 219, 194, .8)";
    ctx.beginPath();
    ctx.arc(1040, 112, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(246, 225, 175, .13)";
    ctx.beginPath();
    ctx.arc(1040, 112, 57, 0, Math.PI * 2);
    ctx.fill();

    polygon([[0,325],[142,166],[223,244],[348,105],[482,272],[612,146],[760,308],[901,143],[1041,269],[1165,123],[1280,260],[1280,520],[0,520]], "#64758b");
    polygon([[48,350],[220,195],[327,286],[477,140],[586,294],[745,169],[884,322],[1050,157],[1190,299],[1280,227],[1280,545],[0,545]], "#485d76");
    polygon([[105,209],[142,166],[181,205],[160,197],[145,204],[129,192]], "#d5d9d4");
    polygon([[308,153],[348,105],[391,158],[370,149],[348,161],[332,148]], "#e1e2db");
    polygon([[576,185],[612,146],[653,190],[635,182],[615,193],[601,181]], "#e0e1dc");
    polygon([[865,181],[901,143],[941,187],[924,179],[905,192],[889,178]], "#e5e3db");
    polygon([[1127,168],[1165,123],[1207,172],[1187,163],[1168,176],[1150,163]], "#e7e5df");
    polygon([[0,442],[160,313],[290,420],[430,295],[585,440],[750,319],[930,432],[1084,299],[1280,422],[1280,720],[0,720]], "#2c4055");
    polygon([[0,530],[168,390],[310,505],[486,362],[644,515],[829,387],[1001,516],[1167,365],[1280,458],[1280,720],[0,720]], "#20344a");
    polygon([[0,617],[180,484],[340,611],[506,465],[670,617],[855,467],[1030,608],[1191,451],[1280,525],[1280,720],[0,720]], "#172a40");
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
    ctx.restore();

    for (const x of [cable.x1, cable.x2]) {
      ctx.fillStyle = "#263442";
      ctx.fillRect(x - 9, 0, 18, HEIGHT);
      ctx.fillStyle = "#b99554";
      ctx.fillRect(x - 1, 0, 2, HEIGHT);
      ctx.fillStyle = "#d1b875";
      ctx.beginPath();
      ctx.arc(x, x === cable.x1 ? cable.y1 : cable.y2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4a4b43";
      ctx.beginPath();
      ctx.arc(x, x === cable.x1 ? cable.y1 : cable.y2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw() {
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    drawBackground();
    drawCable();
    updateInspector();
  }

  function updateInspector() {
    debugActivation.textContent = String(state.activationCount);
    debugWind.textContent = state.windForce.toFixed(2);
    debugBeams.textContent = String(state.activeBeams.length);
    debugCursor.textContent = state.cursorOnCanvas
      ? `${Math.round(state.cursor.x)}, ${Math.round(state.cursor.y)}`
      : "—, —";
  }

  function setDebug(enabled) {
    state.debug = enabled;
    debugPanel.hidden = !enabled;
    debugToggle.setAttribute("aria-pressed", String(enabled));
    draw();
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * WIDTH / rect.width,
      y: (event.clientY - rect.top) * HEIGHT / rect.height
    };
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => toast.classList.remove("visible"), 1500);
  }

  canvas.addEventListener("pointermove", event => {
    const point = pointerPosition(event);
    state.cursor.x = point.x;
    state.cursor.y = point.y;
    state.cursorOnCanvas = true;
    updateInspector();
  });
  canvas.addEventListener("pointerleave", () => {
    state.cursorOnCanvas = false;
    updateInspector();
  });
  canvas.addEventListener("click", event => {
    const point = pointerPosition(event);
    const distance = Math.abs((cable.y2 - cable.y1) * point.x - (cable.x2 - cable.x1) * point.y + cable.x2 * cable.y1 - cable.y2 * cable.x1)
      / Math.hypot(cable.y2 - cable.y1, cable.x2 - cable.x1);
    if (distance < 18) {
      state.activationCount += 1;
      showToast(`CABLE ACTIVATED · ${state.activationCount}`);
      draw();
    }
  });
  window.addEventListener("keydown", event => {
    if (event.key === "`" || event.key === "~") setDebug(!state.debug);
  });
  debugToggle.addEventListener("click", () => setDebug(!state.debug));
  window.addEventListener("resize", resize);

  resize();
  window.requestAnimationFrame(function frame() {
    if (state.debug) updateInspector();
    window.requestAnimationFrame(frame);
  });
})();
