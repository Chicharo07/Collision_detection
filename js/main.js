// ===== Configuración rápida =====
// Cambia aquí la cantidad de círculos:
const NUM_CIRCLES = 10; // <-- AJUSTA N A TU GUSTO

// Rango de radios y velocidades:
const RADIUS_MIN = 14, RADIUS_MAX = 42;
const SPEED_MIN = 1.2, SPEED_MAX = 3.2;

// Throttle para la notificación (ms)
const TOAST_COOLDOWN = 800;

// ===== Setup de canvas =====
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;

// ===== Bootstrap Toast =====
let lastToastAt = 0;
function showCollisionToast() {
  const now = Date.now();
  if (now - lastToastAt < TOAST_COOLDOWN) return; // evita spam
  lastToastAt = now;
  const el = document.getElementById("collisionToast");
  if (!el) return;
  const toast = new bootstrap.Toast(el, { delay: 1200 });
  toast.show();
}

// ===== Utilidades =====
function rand(min, max) { return Math.random() * (max - min) + min; }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function randSign() { return Math.random() < 0.5 ? -1 : 1; }

// Evita velocidades casi cero
function randSpeed() {
  let v = rand(SPEED_MIN, SPEED_MAX) * (Math.random() < 0.5 ? -1 : 1);
  if (Math.abs(v) < 0.5) v = v < 0 ? -0.8 : 0.8;
  return v;
}

// Spawn desde lados distintos (alternando bordes)
function spawnAtEdge(i, radius) {
  const side = i % 4; // 0: izquierda, 1: derecha, 2: arriba, 3: abajo
  let x, y;
  switch (side) {
    case 0: x = radius + 1;           y = rand(radius + 1, H - radius - 1); break;
    case 1: x = W - radius - 1;       y = rand(radius + 1, H - radius - 1); break;
    case 2: x = rand(radius + 1, W - radius - 1); y = radius + 1;           break;
    case 3: x = rand(radius + 1, W - radius - 1); y = H - radius - 1;       break;
  }
  return { x, y };
}

// ===== Clase Circle =====
class Circle {
  constructor(x, y, radius, color, label, dx, dy) {
    this.posX = x;
    this.posY = y;
    this.radius = radius;
    this.stroke = color;
    this.label = label;
    this.dx = dx;
    this.dy = dy;
    this.isColliding = false; // para rellenar en rojo
  }

  // rebote en paredes
  walls() {
    if (this.posX + this.radius > W || this.posX - this.radius < 0) this.dx = -this.dx;
    if (this.posY + this.radius > H || this.posY - this.radius < 0) this.dy = -this.dy;
  }

  step() {
    this.walls();
    this.posX += this.dx;
    this.posY += this.dy;
  }

  draw(context) {
    context.beginPath();
    context.arc(this.posX, this.posY, this.radius, 0, Math.PI * 2, false);

    if (this.isColliding) {
      context.fillStyle = "red";
      context.fill();
    }

    context.lineWidth = 2;
    context.strokeStyle = this.stroke;
    context.stroke();

    context.font = "14px system-ui, -apple-system, Segoe UI, Arial";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = this.isColliding ? "white" : "#111";
    context.fillText(this.label, this.posX, this.posY);

    context.closePath();
  }
}

// ===== Detección & Resolución =====
function collide(a, b) {
  const dx = b.posX - a.posX;
  const dy = b.posY - a.posY;
  const rs = a.radius + b.radius;
  return (dx*dx + dy*dy) <= (rs*rs);
}

function resolveElastic(a, b) {
  // vector centro a centro
  let dx = b.posX - a.posX;
  let dy = b.posY - a.posY;
  let dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist, ny = dy / dist;

  // si ya se separan, no aplicar impulso
  const rvx = b.dx - a.dx, rvy = b.dy - a.dy;
  const rel = rvx*nx + rvy*ny;
  if (rel > 0) return;

  // impulso elástico (mismas masas, e=1)
  const j = -rel;
  a.dx -= j*nx; a.dy -= j*ny;
  b.dx += j*nx; b.dy += j*ny;

  // corrección de solape
  const overlap = (a.radius + b.radius) - dist;
  if (overlap > 0) {
    const corr = overlap/2 + 0.01;
    a.posX -= nx*corr; a.posY -= ny*corr;
    b.posX += nx*corr; b.posY += ny*corr;
  }
}

// ===== Crear N círculos =====
const circles = [];
for (let i = 0; i < NUM_CIRCLES; i++) {
  const r = randInt(RADIUS_MIN, RADIUS_MAX);
  const { x, y } = spawnAtEdge(i, r);
  const dx = randSpeed();
  const dy = randSpeed();
  circles.push(new Circle(x, y, r, "#0d6efd", String(i + 1), dx, dy)); // azul Bootstrap
}

// ===== Loop =====
function loop() {
  requestAnimationFrame(loop);
  ctx.clearRect(0, 0, W, H);

  // reset estado de colisión
  for (const c of circles) c.isColliding = false;

  // mover
  for (const c of circles) c.step();

  // detectar/resolver entre pares
  let anyCollision = false;
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const a = circles[i], b = circles[j];
      if (collide(a, b)) {
        anyCollision = true;
        a.isColliding = b.isColliding = true;
        resolveElastic(a, b);
      }
    }
  }

  // notificar si hubo alguna colisión este frame
  if (anyCollision) showCollisionToast();

  // dibujar
  for (const c of circles) c.draw(ctx);
}

loop();
