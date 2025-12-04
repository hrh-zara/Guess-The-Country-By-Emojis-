const DATA = [
  {country:"Nigeria", emojis:["🌽","🦁","🇳🇬"]},
  {country:"Saudi Arabia", emojis:["🕌","🌴","🐪"]},
  {country:"United States", emojis:["🗽","🍔","🦅"]},
  {country:"Japan", emojis:["🗾","🍣","🎌"]},
  {country:"France", emojis:["🗼","🥐","🇫🇷"]},
  {country:"Italy", emojis:["🍝","🍕","🛵"]},
  {country:"India", emojis:["🕌","🍛","🐘"]},
  {country:"United Kingdom", emojis:["🎡","☕️","👑"]},
  {country:"Brazil", emojis:["⚽️","🌴","🎉"]},
  {country:"Canada", emojis:["🍁","🏒","🦌"]},
  {country:"Australia", emojis:["🦘","🏄","🌊"]},
  {country:"Egypt", emojis:["🪦","🏺","🦂"]},
  {country:"Mexico", emojis:["🌮","🌵","🎉"]},
  {country:"China", emojis:["🀄️","🥟","🐉"]},
  {country:"Russia", emojis:["❄️","🐻","🏰"]},
  {country:"Spain", emojis:["💃","🥘","🎺"]},
  {country:"Germany", emojis:["🍺","🥨","🏰"]},
  {country:"South Korea", emojis:["🎮","🍜","🇰🇷"]},
  {country:"Turkey", emojis:["🕌","🍢","🦅"]},
  {country:"Argentina", emojis:["⚽️","🥩","🕺"]},
  {country:"Kenya", emojis:["🦁","🌍","🥾"]},
  {country:"South Africa", emojis:["🦏","🌄","⚽️"]},
  {country:"Thailand", emojis:["🛶","🍤","🐘"]},
  {country:"Netherlands", emojis:["🌷","🚲","🧀"]},
  {country:"Greece", emojis:["🏛️","🏺","🌊"]},
  {country:"Sweden", emojis:["❄️","🎿","🔧"]},
  {country:"Portugal", emojis:["🍷","🥘","⛵️"]},
  {country:"Vietnam", emojis:["🍜","🌿","🛶"]},
  {country:"Philippines", emojis:["🏝️","🥥","🇵🇭"]},
  {country:"Palestine", emojis:["🫒","🌿","🕌"]},
  {country:"UAE", emojis:["🏙️","🛢️","🇦🇪"]},
  {country:"Iceland", emojis:["❄️","🔭","🌋"]},
  {country:"Switzerland", emojis:["⛰️","🫕","🎿"]},
  {country:"Poland", emojis:["🏰","🍲","🇵🇱"]},
  {country:"Morocco", emojis:["🕌","🧂","🧆"]}
].map(item => {
  // Join emojis into a single string for display
  return {...item, emojiStr: item.emojis.join(" ")}
});

/* ----------------- GAME STATE ------------------ */
let currentAnswer = null;
let score = 0, streak = 0, round = 0, correctCount = 0, wrongCount = 0;
let timerEnabled = false;
let timeLeft = 10, timerInterval = null;
let quickMode = true; // Quick = infinite puzzles; Timed = per-round countdown

// When true, Timed mode runs continuously across puzzles until the timer runs out
let continuousTimed = false;

// Track countries used during a single session (challenge or continuous timed)
let usedCountries = new Set();

// NEW: 60-second challenge timer
let challengeTimeLeft = 60;
let challengeTimerInterval = null;
let challengeMode = false;

/* ---------- UI Hooks ---------- */
const emojiBox = document.getElementById('emojiBox');
const choicesDiv = document.getElementById('choices');
const scoreEl = document.getElementById('score');
const streakEl = document.getElementById('streak');
const roundEl = document.getElementById('round');
const correctEl = document.getElementById('correctCount');
const wrongEl = document.getElementById('wrongCount');
const timerEl = document.getElementById('timer');
const topScoreEl = document.getElementById('topScore');
const nextBtn = document.getElementById('nextBtn');
const dailyBtn = document.getElementById('dailyBtn');
const shareBtn = document.getElementById('shareBtn');
const toggleMode = document.getElementById('toggleMode');
const modeLabel = document.getElementById('modeLabel');

/* ---------- Utilities ---------- */
function randInt(max){ 
  return Math.floor(Math.random() * max); 
}

function sample(arr, n){
  const copy = arr.slice();
  const out = [];
  for(let i = 0; i < n && copy.length; i++){
    const idx = randInt(copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

/* ---------- Top-score persistence ---------- */
function getTopScore(){
  const v = localStorage.getItem('emojiTopScore');
  return v ? parseInt(v, 10) : 0;
}

function setTopScore(n){
  localStorage.setItem('emojiTopScore', String(n));
  if(topScoreEl) topScoreEl.textContent = n;
}

function loadTopScore(){
  if(topScoreEl) topScoreEl.textContent = getTopScore();
}

/* ---------- Puzzle generation ---------- */
function newPuzzle(seed = null){
  // Don't clear the running continuous timer between puzzles when in Timed continuous mode
  if(!continuousTimed) clearTimer();
  round++;
  roundEl.textContent = round;
  
  // If seed provided, pick deterministically
  let pool = DATA;
  let pick;
  if(seed !== null){
    // seed: number -> deterministic pick
    pick = pool[seed % pool.length];
  } else {
    // For challenge-like sessions avoid repeating a correct country within the same session
    if(challengeMode || continuousTimed){
      // available pool excludes countries already used in this session
      let available = pool.filter(p => !usedCountries.has(p.country));
      // If we've exhausted all countries, clear the set and start fresh
      if(available.length === 0){
        usedCountries.clear();
        available = pool.slice();
      }
      pick = available[randInt(available.length)];
    } else {
      pick = pool[randInt(pool.length)];
    }
  }
  
  currentAnswer = pick.country;
  emojiBox.textContent = pick.emojiStr;

  // Mark this country as used for the current session so it won't reappear
  if(challengeMode || continuousTimed){
    usedCountries.add(currentAnswer);
  }
  
  // Choose 3 wrong options
  const wrong = sample(pool.filter(p => p.country !== currentAnswer), 3).map(p => p.country);
  const options = sample([currentAnswer, ...wrong], 4);
  
  renderChoices(options);
  updateStatus();
  
  if(timerEnabled) {
    // For continuous Timed mode, only start the timer if it's not already running
    if(continuousTimed){
      if(!timerInterval) startTimer();
    } else {
      startTimer();
    }
  }
}

function renderChoices(options){
  choicesDiv.innerHTML = '';
  options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'choice';
    btn.type = 'button';
    btn.textContent = opt;
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => selectChoice(btn, opt));
    choicesDiv.appendChild(btn);
  });
}

/* ---------- Scoring & selection ---------- */
function selectChoice(button, choice){
  // Prevent double click
  if(button.getAttribute('data-disabled') === '1') return;
  
  const correct = (choice === currentAnswer);
  
  if(correct){
    score += timerEnabled ? Math.max(1, Math.floor(timeLeft)) : 1;
    streak++;
    correctCount++;
    button.style.outline = '3px solid rgba(16,185,129,0.5)';
    button.style.background = 'rgba(16,185,129,0.1)';
  } else {
    streak = 0;
    wrongCount++;
    button.style.outline = '3px solid rgba(239,68,68,0.5)';
    button.style.background = 'rgba(239,68,68,0.1)';
    
    // Highlight correct answer
    Array.from(choicesDiv.children).forEach(b => {
      if(b.textContent === currentAnswer){
        b.style.outline = '3px solid rgba(6,182,212,0.5)';
        b.style.background = 'rgba(6,182,212,0.1)';
      }
    });
  }
  
  disableChoices();
  updateStatus();
  // In continuous Timed mode we want the session to continue until the timer runs out.
  // Don't clear the global timed session; schedule the next puzzle and let the timer run.
  if(!continuousTimed) clearTimer();

  // Short delay then next puzzle in Quick mode, Challenge mode, or continuous Timed mode
  if(quickMode || challengeMode || continuousTimed){
    setTimeout(() => newPuzzle(), 700);
  }
}

function disableChoices(){
  Array.from(choicesDiv.children).forEach(b => {
    b.setAttribute('data-disabled', '1');
    b.setAttribute('aria-pressed', 'true');
    b.disabled = true;
  });
}

function updateStatus(){
  scoreEl.textContent = score;
  streakEl.textContent = streak;
  correctEl.textContent = correctCount;
  wrongEl.textContent = wrongCount;
  
  // Show challenge timer or regular timer
  if(challengeMode){
    timerEl.textContent = Math.ceil(challengeTimeLeft) + 's';
  } else {
    timerEl.textContent = timerEnabled ? Math.ceil(timeLeft) : '—';
  }

  // Update top score display
  if(topScoreEl){
    const ts = getTopScore();
    topScoreEl.textContent = ts;
  }
}

/* ---------- Timer logic ---------- */
function startTimer(){
  timeLeft = 60; // seconds per round
  timerEl.textContent = Math.ceil(timeLeft);
  
  timerInterval = setInterval(() => {
    timeLeft -= 0.25;
    
    if(timeLeft <= 0){
      clearTimer();
      timerEl.textContent = '0';

      // Auto-fail for the final/expired puzzle
      wrongCount++;
      streak = 0;
      updateStatus();
      disableChoices();

      // Show correct answer
      Array.from(choicesDiv.children).forEach(b => {
        if(b.textContent === currentAnswer){
          b.style.outline = '3px solid rgba(6,182,212,0.5)';
          b.style.background = 'rgba(6,182,212,0.1)';
        }
      });

      // If this was a continuous Timed session (not per-round), finish the game
      if(continuousTimed){
        finishGame();
      } else {
        if(quickMode) setTimeout(() => newPuzzle(), 800);
      }
    } else {
      timerEl.textContent = Math.ceil(timeLeft);
    }
  }, 250);
}

function clearTimer(){
  if(timerInterval) { 
    clearInterval(timerInterval); 
    timerInterval = null; 
  }
}

/* ---------- NEW: 60-Second Challenge Timer ---------- */
function startChallengeTimer(){
  challengeTimeLeft = 60;
  challengeMode = true;
  updateStatus();
  
  challengeTimerInterval = setInterval(() => {
    challengeTimeLeft -= 0.1;
    
    if(challengeTimeLeft <= 0){
      clearChallengeTimer();
      endChallenge();
    } else {
      updateStatus();
    }
  }, 100);
}

function clearChallengeTimer(){
  if(challengeTimerInterval){
    clearInterval(challengeTimerInterval);
    challengeTimerInterval = null;
  }
}

function endChallenge(){
  // Use the unified finish handler so top-score logic is applied
  challengeMode = false;
  disableChoices();
  finishGame();
}

/* ---------- Finish / End-of-session ---------- */
function finishGame(){
  // Clear any running timers
  clearTimer();
  clearChallengeTimer();
  challengeMode = false;
  continuousTimed = false;

  // Compute and persist top score
  const prevTop = getTopScore();
  let newRecord = false;
  if(score > prevTop){
    setTopScore(score);
    newRecord = true;
  }

  // Build message
  let msg = `🎉 Congratulations!\n\nYour Score: ${score}\nBest Streak: ${streak}\nCorrect: ${correctCount}\nWrong: ${wrongCount}\nRounds: ${round}\n\nTop Score: ${getTopScore()}`;
  if(newRecord) msg = `🏆 NEW HIGH SCORE!\n\n` + msg;

  // Show final results to the player
  alert(msg);

  // Reset for a fresh game
  resetRound();
  updateStatus();
}

/* ---------- Daily challenge ---------- */
function getSeedForToday(){
  // Simple deterministic seed based on local date YYYYMMDD
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const str = yyyy + mm + dd;
  
  // Numeric seed
  return parseInt(str, 10);
}

/* ---------- Share feature ---------- */
function shareResult(){
  const text = challengeMode 
    ? `I scored ${score} in 60 seconds on "Guess the Country by Emojis"! Can you beat me?`
    : `I scored ${score} with a streak of ${streak} on "Guess the Country by Emojis"! Can you beat me?`;
  
  // Web Share API
  if(navigator.share){
    navigator.share({
      title: 'Guess the Country by Emojis', 
      text, 
      url: location.href
    }).catch(() => {
      // Ignore cancel
    });
  } else {
    // Fallback to tweet link
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  }
}

/* ---------- Controls ---------- */
nextBtn.addEventListener('click', () => { 
  if(challengeMode){
    // Don't allow manual next in challenge mode
    return;
  }
  resetRound(); 
  newPuzzle(); 
});

dailyBtn.addEventListener('click', () => {
  resetRound();
  const seed = getSeedForToday();
  newPuzzle(seed);
  alert('Daily Challenge loaded — same puzzle for everyone today!');
});

shareBtn.addEventListener('click', shareResult);

toggleMode.addEventListener('click', () => {
  // Stop any ongoing challenge
  if(challengeMode){
    clearChallengeTimer();
    challengeMode = false;
  }
  
  // Cycle through modes: Quick -> Timed -> 60sec Challenge
  if(quickMode && !timerEnabled){
    // Quick -> Timed
    quickMode = false;
    timerEnabled = true;
    continuousTimed = true;
    modeLabel.textContent = 'Mode: Timed';
  } else if(!quickMode && timerEnabled){
    // Timed -> 60sec Challenge
    timerEnabled = false;
    continuousTimed = false;
    modeLabel.textContent = 'Mode: 60sec Challenge';
    resetRound();
    newPuzzle();
    startChallengeTimer();
    return;
  } else {
    // 60sec Challenge -> Quick
    quickMode = true;
    timerEnabled = false;
    continuousTimed = false;
    modeLabel.textContent = 'Mode: Quick';
  }
  
  resetRound();
  newPuzzle();
});

/* ---------- Reset helpers ---------- */
function resetRound(){
  clearTimer();
  clearChallengeTimer();
  challengeMode = false;
  score = 0; 
  streak = 0; 
  round = 0; 
  correctCount = 0; 
  wrongCount = 0;
  updateStatus();
}

/* ---------- Init ---------- */
resetRound();
newPuzzle();
loadTopScore();

/* ---------- Keyboard accessibility ---------- */
document.addEventListener('keydown', (e) => {
  if(e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4'){
    const idx = parseInt(e.key, 10) - 1;
    const btn = choicesDiv.children[idx];
    if(btn && !btn.disabled) btn.click();
  } else if(e.key === ' '){
    // Space -> new puzzle (when choices disabled and not in challenge mode)
    e.preventDefault();
    if(!challengeMode && Array.from(choicesDiv.children).every(b => b.disabled)) {
      newPuzzle();
    }
  }
});