// 게임 상수
const GRID = 20;
const CELL = 20;
const LS_KEY = 'snake-high-score';

// 캔버스 참조
let canvas, ctx;

// 게임 상태
let snake, dir, nextDir, food, score, highScore, level, state, timerId;

function getInterval() {
  return parseInt(document.getElementById('difficulty').value, 10);
}

function initApp() {
  canvas = document.getElementById('game-canvas');
  ctx = canvas.getContext('2d');

  // 저장된 최고 점수 로드
  highScore = parseInt(localStorage.getItem(LS_KEY) || '0', 10);
  document.getElementById('high-score').textContent = highScore;

  document.getElementById('action-btn').addEventListener('click', startGame);
  document.getElementById('pause-btn').addEventListener('click', togglePause);
  document.addEventListener('keydown', handleKey);

  // 초기 캔버스 배경 렌더링
  renderBackground();
}

function startGame() {
  // 뱀 초기 위치 (격자 중앙, 3칸 길이, 오른쪽 방향)
  const mid = Math.floor(GRID / 2);
  snake = [
    { x: mid,     y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
  dir     = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  food    = spawnFood();
  score   = 0;
  level   = 1;
  state   = 'running';

  document.getElementById('score').textContent = 0;
  document.getElementById('level').textContent = 1;
  document.getElementById('game-msg').textContent = '';

  // 난이도 비활성화, 버튼 전환
  document.getElementById('difficulty').disabled = true;
  document.getElementById('action-btn').hidden = true;
  document.getElementById('canvas-overlay').hidden = true;
  document.getElementById('pause-btn').hidden = false;
  document.getElementById('pause-btn').textContent = '일시정지';

  clearInterval(timerId);
  timerId = setInterval(tick, getInterval());
}

function tick() {
  // 이번 틱에 적용할 방향 확정
  dir = nextDir;

  // 새 머리 좌표 계산
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  // 충돌 검사 (벽 또는 몸통)
  if (isCollision(head)) {
    endGame();
    return;
  }

  // 머리 추가
  snake.unshift(head);

  // 음식 섭취 여부
  if (head.x === food.x && head.y === food.y) {
    score += 10;
    document.getElementById('score').textContent = score;
    food = spawnFood();

    // 레벨 갱신 (50점마다 레벨업)
    const newLevel = Math.floor(score / 50) + 1;
    if (newLevel !== level) {
      level = newLevel;
      document.getElementById('level').textContent = level;
    }
  } else {
    // 꼬리 제거 (길이 유지)
    snake.pop();
  }

  render();
}

function render() {
  renderBackground();

  // 격자선
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= GRID; i++) {
    ctx.beginPath();
    ctx.moveTo(i * CELL, 0);
    ctx.lineTo(i * CELL, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * CELL);
    ctx.lineTo(canvas.width, i * CELL);
    ctx.stroke();
  }

  // 음식 (원형)
  ctx.fillStyle = '#f87171';
  ctx.beginPath();
  ctx.arc(
    food.x * CELL + CELL / 2,
    food.y * CELL + CELL / 2,
    CELL / 2 - 2,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // 뱀 몸통
  ctx.fillStyle = '#4ade80';
  for (let i = 1; i < snake.length; i++) {
    const seg = snake[i];
    ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
  }

  // 뱀 머리 (밝은 색으로 구분)
  ctx.fillStyle = '#86efac';
  const h = snake[0];
  ctx.fillRect(h.x * CELL + 1, h.y * CELL + 1, CELL - 2, CELL - 2);
}

function renderBackground() {
  ctx.fillStyle = '#0d1b0d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function spawnFood() {
  // 뱀이 있는 칸을 피해 랜덤 위치 반환
  const occupied = new Set(snake.map(s => `${s.x},${s.y}`));
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * GRID),
      y: Math.floor(Math.random() * GRID),
    };
  } while (occupied.has(`${pos.x},${pos.y}`));
  return pos;
}

function isCollision(head) {
  // 벽 충돌
  if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) return true;
  // 몸통 충돌
  return snake.some(seg => seg.x === head.x && seg.y === head.y);
}

function endGame() {
  clearInterval(timerId);
  state = 'over';

  // 최고 점수 갱신
  if (score > highScore) {
    highScore = score;
    localStorage.setItem(LS_KEY, highScore);
    document.getElementById('high-score').textContent = highScore;
  }

  // 게임 오버 메시지 및 버튼 업데이트
  document.getElementById('game-msg').textContent = `게임 오버 — 점수: ${score}`;
  document.getElementById('difficulty').disabled = false;
  document.getElementById('action-btn').hidden = false;
  document.getElementById('action-btn').textContent = '다시 시작';
  document.getElementById('pause-btn').hidden = true;
}

function togglePause() {
  if (state === 'running') {
    clearInterval(timerId);
    state = 'paused';
    document.getElementById('pause-btn').textContent = '재개';
    document.getElementById('canvas-overlay').hidden = false;
  } else if (state === 'paused') {
    timerId = setInterval(tick, getInterval());
    state = 'running';
    document.getElementById('pause-btn').textContent = '일시정지';
    document.getElementById('canvas-overlay').hidden = true;
  }
}

function handleKey(e) {
  if (state !== 'running') return;

  const keyMap = {
    ArrowUp:    { x: 0,  y: -1 },
    ArrowDown:  { x: 0,  y: 1  },
    ArrowLeft:  { x: -1, y: 0  },
    ArrowRight: { x: 1,  y: 0  },
  };

  const newDir = keyMap[e.key];
  if (!newDir) return;

  // 역방향 입력 무시 (180도 전환 방지)
  if (newDir.x === -dir.x && newDir.y === -dir.y) return;

  // 방향키로 인한 페이지 스크롤 방지
  e.preventDefault();
  nextDir = newDir;
}

// DOM 로드 후 앱 초기화 (defer 로 실행되므로 즉시 호출)
initApp();
