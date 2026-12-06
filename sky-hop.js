function fillSkyHop(panel) {
  panel.insertAdjacentHTML('beforeend', `
    <p class="meta flight-score">Level 1 / 5 · Score 0 / 25</p>
    <div class="flight-stage">
      <canvas width="800" height="880" aria-hidden="true"></canvas>
      <div class="flight-card">
        <p class="flight-message" role="status">Fly through the gaps in the canyon.</p>
        <button class="flight-start" type="button">Start flight</button>
      </div>
    </div>
    <p class="status">Press ↑ or tap the playfield to flap.</p>`);
  const stage = panel.querySelector('.flight-stage');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  const card = panel.querySelector('.flight-card');
  const message = panel.querySelector('.flight-message');
  const start = panel.querySelector('.flight-start');
  const scoreLine = panel.querySelector('.flight-score');
  const birdX = 103;
  const radius = 11;
  const ground = 415;
  const gatesPerLevel = 5;
  const levels = [
    {speed: 135, gap: 150, palette: ['#dbd2ec', '#fff0ce', '#bba8d0', '#927fae', '#332b49', '#9a78ac']},
    {speed: 150, gap: 138, palette: ['#cbe5ec', '#fff5dc', '#9bc8d7', '#6aa8c0', '#263d56', '#5a8da8']},
    {speed: 166, gap: 126, palette: ['#dce8ca', '#fff5d5', '#b4c99c', '#86ab7f', '#304638', '#7f9f68']},
    {speed: 182, gap: 114, palette: ['#f6d3bb', '#fff2b3', '#dfaa94', '#bc7b78', '#563648', '#ba7575']},
    {speed: 200, gap: 102, palette: ['#b5b8df', '#f4e5fc', '#8889bd', '#6768a0', '#292742', '#a28fca']}
  ];
  const totalGates = gatesPerLevel * levels.length;
  const centers = [205, 173, 225, 196, 236, 190, 228, 175, 220, 193, 239, 174, 216, 190, 230, 181, 221, 168, 214, 246, 189, 226, 174, 235, 194];
  const currentLevel = () => Math.min(levels.length - 1, Math.floor(score / gatesPerLevel));
  function updateScore() {
    scoreLine.textContent = 'Level ' + (currentLevel() + 1) + ' / ' + levels.length +
      ' · Score ' + score + ' / ' + totalGates;
  }
  const obstacleWidth = 43;
  const spacing = 194;
  let columns = [];
  let distance = 0, lastTime = 0, score = 0, frame = 0;
  let birdY = 208, velocity = 0;
  let mode = 'ready';

  function rect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  function draw() {
    const [sky, moon, far, near, stone, trim] = levels[currentLevel()].palette;
    rect(0, 0, 400, 440, sky);
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(306, 104, 53, 0, Math.PI * 2);
    ctx.fill();
    for (const [color, base, speed] of [[far, 330, .12], [near, 382, .28]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 440);
      for (let x = 0; x <= 400; x += 8) {
        const position = x + distance * speed;
        ctx.lineTo(x, base + Math.sin(position / 38) * 18 + Math.sin(position / 14) * 7);
      }
      ctx.lineTo(400, 440);
      ctx.fill();
    }
    for (const column of columns) {
      const x = column.x - distance;
      if (x < -obstacleWidth - 3 || x > 403) continue;
      const upper = column.center - column.gap / 2;
      const lower = column.center + column.gap / 2;
      rect(x, 0, obstacleWidth, upper, stone);
      rect(x, lower, obstacleWidth, ground - lower, stone);
      for (const y of [upper - 8, lower]) rect(x - 3, y, obstacleWidth + 6, 8, trim);
      rect(x + 9, 0, 2, upper - 8, '#5e4a75');
      rect(x + 9, lower + 8, 2, ground - lower - 8, '#5e4a75');
    }
    rect(0, ground, 400, 25, stone);
    rect(0, ground, 400, 3, '#e3b8ce');
    for (let x = -(distance % 22); x < 400; x += 22) rect(x, ground + 10, 12, 2, '#745e8d');
    ctx.save();
    ctx.translate(birdX, birdY);
    ctx.rotate(Math.max(-.34, Math.min(.52, velocity / 650)));
    rect(-14, -3, 10, 6, '#272038');
    rect(-10, -8, 20, 16, '#272038');
    rect(-8, -6, 16, 12, '#f6f2f9');
    rect(-5, 0, 9, 4, '#a586bc');
    rect(4, -4, 3, 3, '#272038');
    rect(10, 0, 6, 3, '#d68a91');
    ctx.restore();
  }

  function idle(nextMode, text, label) {
    cancelAnimationFrame(frame);
    mode = nextMode;
    message.textContent = text;
    start.textContent = label;
    card.hidden = false;
  }

  function tick(time) {
    const dt = Math.max(0, Math.min(.04, (time - lastTime) / 1000));
    lastTime = time;
    distance += levels[currentLevel()].speed * dt;
    velocity += 810 * dt;
    birdY += velocity * dt;
    for (const column of columns) {
      const left = column.x - distance;
      if (!column.passed && left + obstacleWidth + 3 < birdX - radius) {
        column.passed = true;
        score++;
        updateScore();
        if (score === totalGates) {
          draw();
          idle('over', 'All five levels cleared!', 'Play again');
          start.focus();
          return;
        }
      }
      if (birdX + radius > left - 3 && birdX - radius < left + obstacleWidth + 3 &&
          (birdY - radius < column.center - column.gap / 2 || birdY + radius > column.center + column.gap / 2)) {
        draw();
        idle('over', 'Flight over. Score ' + score + '.', 'Try again');
        start.focus();
        return;
      }
    }
    if (birdY - radius < 0 || birdY + radius > ground) {
      idle('over', 'Flight over. Score ' + score + '.', 'Try again');
      start.focus();
      return;
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  function flap() {
    if (mode !== 'playing') {
      if (mode !== 'paused') {
        distance = score = 0;
        birdY = 208;
        columns = centers.map((center, index) => ({
          x: 343 + index * spacing,
          center,
          gap: levels[Math.floor(index / gatesPerLevel)].gap
        }));
        updateScore();
        draw();
      }
      panel.querySelector('h2').focus({preventScroll:true});
      card.hidden = true;
      mode = 'playing';
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
    velocity = -243;
  }

  start.addEventListener('click', flap);
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
    event.preventDefault();
    flap();
  }, {passive: false});
  panel.addEventListener('keydown', event => {
    if (event.key !== 'ArrowUp' || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) flap();
  });
  function pause() {
    if (mode === 'playing') idle('paused', 'Flight paused.', 'Resume');
  }
  panel.addEventListener('focusout', event => {
    if (event.relatedTarget && !panel.contains(event.relatedTarget)) pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  panel.addEventListener('flight-close', pause);
  draw();
}

const flightTab = document.querySelector('.flight-tab');
flightTab.addEventListener('click', () => {
  flightTab.setAttribute('aria-pressed', 'true');
  openWindow('game/sky-hop', 'Sky Hop', 'flight-window', fillSkyHop, flightTab, () => {
    windows.get('game/sky-hop').dispatchEvent(new Event('flight-close'));
    flightTab.setAttribute('aria-pressed', 'false');
  });
});
