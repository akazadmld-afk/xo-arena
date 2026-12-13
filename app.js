(() => {
 const cells = [...document.querySelectorAll('.cell')];
 const statusText = document.getElementById('statusText');
 const xScore = document.getElementById('xScore');
 const oScore = document.getElementById('oScore');
 const drawScore = document.getElementById('drawScore');
 const difficulty = document.getElementById('difficulty');
 const oLabel = document.getElementById('oLabel');
 const toast = document.getElementById('toast');
 const soundBtn = document.getElementById('soundBtn');
  let soundEnabled = localStorage.getItem('xoSound') !== 'off';
  let audioContext = null;

  function updateSoundButton() {
    soundBtn.textContent = soundEnabled ? '♫' : '♪';
    soundBtn.title = soundEnabled ? 'Sound on' : 'Sound off';
    soundBtn.setAttribute(
      'aria-label',
      soundEnabled ? 'Turn sound off' : 'Turn sound on'
    );
  }

  function playTone(frequency, start, duration, type = 'sine') {
    if (!soundEnabled) return;

    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;

      audioContext = audioContext || new Audio();
      if (audioContext.state === 'suspended') {
        audioContext.resume();
      }

      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const time = audioContext.currentTime + start;

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.07, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(time);
      oscillator.stop(time + duration);
    } catch (error) {
      // Sound is optional; the game continues without it.
    }
  }

  function playMoveSound() {
    playTone(520, 0, 0.09, 'sine');
  }

  function playWinSound() {
    [523, 659, 784, 1047].forEach((frequency, i) => {
      playTone(frequency, i * 0.12, 0.22);
    });
  }

  function playDrawSound() {
    [440, 370, 330].forEach((frequency, i) => {
      playTone(frequency, i * 0.15, 0.18);
    });
  }

 const wins = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
 ];

 let board = Array(9).fill('');
 let turn = 'X';
 let mode = 'cpu';
 let level = 'medium';
 let over = false;
 let scores = {X:0,O:0,D:0};

 try {
  scores = JSON.parse(localStorage.getItem('xoScores')) || scores;
 } catch(e) {}

 function paintScores() {
  xScore.textContent = scores.X;
  oScore.textContent = scores.O;
  drawScore.textContent = scores.D;
 }

 function saveScores() {
  try {
   localStorage.setItem('xoScores',JSON.stringify(scores));
  } catch(e) {}
  paintScores();
 }

 function winner(b) {
  for (const line of wins) {
   const [a,c,d] = line;
   if (b[a] && b[a] === b[c] && b[a] === b[d])
    return {player:b[a],line};
  }
  return null;
 }

 function render() {
  cells.forEach((el,i) => {
   el.textContent = board[i];
   el.className = 'cell' + (board[i] ? ' '+board[i].toLowerCase() : '');
   el.disabled = !!board[i] || over ||
    (mode === 'cpu' && turn === 'O');
  });
 }

 
function finish() {
  const w = winner(board);

  if (w) {
    over = true;
    scores[w.player]++;
    saveScores();
    playWinSound();

    w.line.forEach(i => cells[i].classList.add('winner'));

    const winLine = document.getElementById('winLine');

    if (winLine) {
      winLine.innerHTML = '';

      const first = w.line[0];
      const last = w.line[2];

      const x1 = ((first % 3) + 0.5) * 100;
      const y1 = (Math.floor(first / 3) + 0.5) * 100;
      const x2 = ((last % 3) + 0.5) * 100;
      const y2 = (Math.floor(last / 3) + 0.5) * 100;

      const line = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'line'
      );

      line.setAttribute('x1', x1);
      line.setAttribute('y1', y1);
      line.setAttribute('x2', x2);
      line.setAttribute('y2', y2);
      line.setAttribute('pathLength', '100');

      winLine.setAttribute('viewBox', '0 0 300 300');
      winLine.appendChild(line);
    }

    statusText.textContent =
      mode === 'cpu'
        ? (w.player === 'X' ? 'You win!' : 'Computer wins!')
        : `Player ${w.player} wins!`;

    render();
    return true;
  }

  if (board.every(Boolean)) {
    over = true;
    scores.D++;
    saveScores();
    playDrawSound();
    statusText.textContent = "It's a draw!";
    render();
    return true;
  }

  return false;
}


 function afterMove() {
  if (finish()) return;

  turn = turn === 'X' ? 'O' : 'X';
  render();

  if (mode === 'cpu' && turn === 'O') {
   statusText.textContent = 'Computer is thinking...';
   setTimeout(computerMove, 420);
  } else {
   statusText.textContent =
    mode === 'cpu' ? 'Your turn — X' : `Player ${turn}'s turn`;
  }
 }

 function humanMove(i) {
  if (over || board[i]) return;
  if (mode === 'cpu' && turn !== 'X') return;

  board[i] = turn;
  playMoveSound();
  afterMove();
 }

 // Minimax: computer O maximizes, player X minimizes.
 function minimax(b, player) {
  const w = winner(b);

  if (w) return w.player === 'O' ? 10 : -10;
  if (b.every(Boolean)) return 0;

  let best = player === 'O' ? -Infinity : Infinity;

  for (let i=0; i<9; i++) {
   if (!b[i]) {
    b[i] = player;
    const score = minimax(b, player === 'O' ? 'X' : 'O');
    b[i] = '';

    best = player === 'O'
     ? Math.max(best,score)
     : Math.min(best,score);
   }
  }

  return best;
 }

 function computerMove() {
  if (over || mode !== 'cpu' || turn !== 'O') return;

  const free = board
   .map((v,i) => v ? null : i)
   .filter(i => i !== null);

  if (!free.length) return;

  let choice;

  if (level === 'easy') {
   choice = free[Math.floor(Math.random()*free.length)];
  }
  else if (level === 'medium' && Math.random() < 0.45) {
   choice = free[Math.floor(Math.random()*free.length)];
  }
  else {
   let best = -Infinity;

   for (const i of free) {
    board[i] = 'O';
    const score = minimax(board,'X');
    board[i] = '';

    if (score > best) {
     best = score;
     choice = i;
    }
   }
  }

  if (choice === undefined) return;

  board[choice] = 'O';
  playMoveSound();
  afterMove();
 }

 function reset() {
  board = Array(9).fill('');
  turn = 'X';
  over = false;

  const winLine = document.getElementById('winLine');
  if (winLine) winLine.innerHTML = '';

  render();

  statusText.textContent =
    mode === 'cpu' ? 'Your turn — X' : "Player X's turn";
 }

 function newGame() {
  scores = {X:0,O:0,D:0};
  saveScores();
  reset();
 }

 cells.forEach((cell,i) =>
  cell.addEventListener('click',() => humanMove(i))
 );

 document.getElementById('resetBtn')
  .addEventListener('click',reset);

 document.getElementById('newGameBtn')
  .addEventListener('click',newGame);

 document.querySelectorAll('.mode').forEach(btn => {
  btn.addEventListener('click',() => {
   mode = btn.dataset.mode;

   document.querySelectorAll('.mode')
    .forEach(b => b.classList.toggle('active',b === btn));

   difficulty.hidden = mode === 'friend';
   oLabel.textContent = mode === 'cpu' ? 'COMPUTER O' : 'PLAYER O';

   newGame();
  });
 });

 document.querySelectorAll('[data-level]').forEach(btn => {
  btn.addEventListener('click',() => {
   level = btn.dataset.level;

   document.querySelectorAll('[data-level]')
    .forEach(b => b.classList.toggle('selected',b === btn));

   reset();
  });
 });

 document.getElementById('themeBtn')
  .addEventListener('click',() => document.body.classList.toggle('light'));

 // XO ARENA SETTINGS

const settingsBtn = document.getElementById('settingsBtn');
const settingsOverlay = document.getElementById('settingsOverlay');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const settingsDoneBtn = document.getElementById('settingsDoneBtn');
const settingsSoundBtn = document.getElementById('settingsSoundBtn');
const settingsThemeBtn = document.getElementById('settingsThemeBtn');

function updateSettingsButtons() {
  settingsSoundBtn.textContent = soundEnabled ? 'On' : 'Off';
  settingsThemeBtn.textContent =
    document.body.classList.contains('light') ? 'Light' : 'Dark';
}

function openSettings() {
  updateSettingsButtons();
  settingsOverlay.classList.add('active');
}

function closeSettings() {
  settingsOverlay.classList.remove('active');
}

settingsBtn.addEventListener('click', openSettings);
closeSettingsBtn.addEventListener('click', closeSettings);
settingsDoneBtn.addEventListener('click', closeSettings);

settingsOverlay.addEventListener('click', (event) => {
  if (event.target === settingsOverlay) closeSettings();
});

settingsSoundBtn.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  localStorage.setItem('xoSound', soundEnabled ? 'on' : 'off');
  updateSoundButton();
  updateSettingsButtons();

  if (soundEnabled) playTone(660, 0, 0.12);
});

settingsThemeBtn.addEventListener('click', () => {
  document.body.classList.toggle('light');
  updateSettingsButtons();
});
 
 paintScores();
 render();
 statusText.textContent = 'Your turn — X';

 if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load',() =>
   navigator.serviceWorker.register('./sw.js').catch(() => {})
  );
 }

   soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem('xoSound', soundEnabled ? 'on' : 'off');
    updateSoundButton();

    if (soundEnabled) {
      playTone(660, 0, 0.12);
    }
  });
 
  updateSoundButton();
})();
