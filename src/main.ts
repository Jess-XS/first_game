type Point = {
  x: number;
  y: number;
};

type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
type GameStatus = "RUNNING" | "PAUSED" | "GAME_OVER" | "WON";

const GRID_SIZE = 20;
const TILE_SIZE = 20;
const TICK_MS = 120;
const HIGH_SCORE_KEY = "snake_high_score";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const scoreEl = document.getElementById("score") as HTMLSpanElement;
const highScoreEl = document.getElementById("high-score") as HTMLSpanElement;
const restartBtn = document.getElementById("restart-btn") as HTMLButtonElement;

const DIRECTION_VECTORS: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

const OPPOSITE_DIRECTION: Record<Direction, Direction> = {
  UP: "DOWN",
  DOWN: "UP",
  LEFT: "RIGHT",
  RIGHT: "LEFT",
};

const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: "UP",
  ArrowDown: "DOWN",
  ArrowLeft: "LEFT",
  ArrowRight: "RIGHT",
  w: "UP",
  W: "UP",
  s: "DOWN",
  S: "DOWN",
  a: "LEFT",
  A: "LEFT",
  d: "RIGHT",
  D: "RIGHT",
};

let snake: Point[] = [];
let direction: Direction = "RIGHT";
let nextDirection: Direction = "RIGHT";
let food: Point | null = null;
let score = 0;
let highScore = Number(localStorage.getItem(HIGH_SCORE_KEY) ?? "0");
let gameStatus: GameStatus = "RUNNING";
let timerId: number | null = null;

function pointsEqual(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function spawnFood(): Point | null {
  const freeCells: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const candidate = { x, y };
      if (!snake.some((segment) => pointsEqual(segment, candidate))) {
        freeCells.push(candidate);
      }
    }
  }

  if (freeCells.length === 0) {
    return null;
  }

  const index = Math.floor(Math.random() * freeCells.length);
  return freeCells[index];
}

function updateScoreUI(): void {
  scoreEl.textContent = String(score);
  highScoreEl.textContent = String(highScore);
}

function resetGame(): void {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  direction = "RIGHT";
  nextDirection = "RIGHT";
  score = 0;
  gameStatus = "RUNNING";
  food = spawnFood();
  updateScoreUI();
  render();

  if (timerId !== null) {
    window.clearInterval(timerId);
  }
  timerId = window.setInterval(tick, TICK_MS);
}

function tick(): void {
  if (gameStatus !== "RUNNING") {
    return;
  }

  direction = nextDirection;
  const vector = DIRECTION_VECTORS[direction];
  const head = snake[0];
  const newHead: Point = {
    x: head.x + vector.x,
    y: head.y + vector.y,
  };

  const hitWall =
    newHead.x < 0 ||
    newHead.x >= GRID_SIZE ||
    newHead.y < 0 ||
    newHead.y >= GRID_SIZE;

  const willEat = food !== null && pointsEqual(newHead, food);
  const bodyToCheck = willEat ? snake : snake.slice(0, -1);
  const hitSelf = bodyToCheck.some((segment) => pointsEqual(segment, newHead));

  if (hitWall || hitSelf) {
    gameStatus = "GAME_OVER";
    render();
    return;
  }

  snake.unshift(newHead);

  if (willEat) {
    score += 1;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem(HIGH_SCORE_KEY, String(highScore));
    }
    updateScoreUI();

    food = spawnFood();
    if (food === null) {
      gameStatus = "WON";
    }
  } else {
    snake.pop();
  }

  render();
}

function drawGrid(): void {
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 1;
  for (let i = 1; i < GRID_SIZE; i++) {
    const pos = i * TILE_SIZE;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
    ctx.stroke();
  }
}

function drawFood(): void {
  if (!food) return;
  const cx = food.x * TILE_SIZE + TILE_SIZE / 2;
  const cy = food.y * TILE_SIZE + TILE_SIZE / 2;

  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(cx, cy, TILE_SIZE * 0.38, 0, Math.PI * 2);
  ctx.fill();
}

function drawSnake(): void {
  snake.forEach((segment, index) => {
    const isHead = index === 0;
    ctx.fillStyle = isHead ? "#4ade80" : "#16a34a";
    ctx.fillRect(
      segment.x * TILE_SIZE + 1,
      segment.y * TILE_SIZE + 1,
      TILE_SIZE - 2,
      TILE_SIZE - 2
    );
  });
}

function drawOverlay(title: string, subtitle: string): void {
  ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 8);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "15px system-ui, sans-serif";
  ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 22);
}

function render(): void {
  drawGrid();
  drawFood();
  drawSnake();

  if (gameStatus === "PAUSED") {
    drawOverlay("Pausado", "Pressione Espaço para continuar");
  } else if (gameStatus === "GAME_OVER") {
    drawOverlay("Fim de Jogo", "Pressione Espaço ou clique em Reiniciar");
  } else if (gameStatus === "WON") {
    drawOverlay("Você Venceu!", "Pressione Espaço para jogar novamente");
  }
}

window.addEventListener("keydown", (event: KeyboardEvent) => {
  if (event.code === "Space") {
    event.preventDefault();
    if (gameStatus === "RUNNING") {
      gameStatus = "PAUSED";
      render();
    } else if (gameStatus === "PAUSED") {
      gameStatus = "RUNNING";
      render();
    } else {
      resetGame();
    }
    return;
  }

  const requested = KEY_TO_DIRECTION[event.key];
  if (!requested) return;

  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
  }

  if (gameStatus === "RUNNING" && OPPOSITE_DIRECTION[direction] !== requested) {
    nextDirection = requested;
  }
});

restartBtn.addEventListener("click", () => {
  resetGame();
  restartBtn.blur();
});

resetGame();
