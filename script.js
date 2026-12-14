let shuffledQuestions = [];
let selectedCategory = null;
let currentQuestion = 0;
const el = id => document.getElementById(id);

// Change this password to whatever you prefer.
// This is a casual access gate, not secure authentication.
const GAME_PASSWORD = "decrypt";
let unlocked = false;
let showEnding = false;
let outroFinished = false;
let outroTimeout = null;

// Fallback credits duration if outro.mp4 is missing or cannot play.
const FALLBACK_CREDITS_MS = 5000;
// Maximum wait for video to start or resume if it stalls.
const OUTRO_LOAD_TIMEOUT_MS = 8000;
let buzzer = null;

// Check the password and launch directly from the form submission.
el('passwordForm').addEventListener('submit', event => {
    event.preventDefault();
    if (unlocked) return;
    if (el('gamePassword').value !== GAME_PASSWORD) {
        el('passwordError').hidden = false;
        el('gamePassword').select();
        return;
    }
    unlocked = true;
    el('passwordError').hidden = true;
    el('gamePassword').value = '';
    startShow();
});
el('gamePassword').addEventListener('input', () => {
    el('passwordError').hidden = true;
});

// Change this value to adjust the length of each player's turn.
const ROUND_SECONDS = 60;

// How long a hint remains visible (milliseconds).
const HINT_DURATION = 3000;
let hintTimeout = null;

// Cancel any pending hint and remove it from the screen.
function hideHint() {
    clearTimeout(hintTimeout);
    hintTimeout = null;
    el('hintPanel').hidden = true;
    el('hintText').textContent = '';
}

// Display the current question's optional hint without pausing the clock.
function showHint() {
    if (!checkTime() || !selectedCategory || el('reveal').disabled) return;
    const item = shuffledQuestions[currentQuestion];
    if (!item || typeof item.hint !== 'string' || !item.hint.trim()) return;
    hideHint();
    el('hintText').textContent = item.hint;
    el('hintPanel').hidden = false;
    hintTimeout = setTimeout(hideHint, HINT_DURATION);
}
let deadline = null;
let timerInterval = null;
let roundFinished = false;
const categoryProgress = new Map();

function updateTimer(seconds) {
    const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
    const remainder = String(seconds % 60).padStart(2, '0');
    el('roundTimer').textContent = `${minutes}:${remainder}`;
    el('roundTimer').classList.toggle('warning', seconds <= 15 && seconds > 5);
    el('roundTimer').classList.toggle('urgent', seconds <= 5);
}

// Use a fixed deadline so switching categories never pauses the clock.
function checkTime() {
    if (showEnding || roundFinished) return false;
    if (deadline === null) return true;
    const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
    updateTimer(remaining);
    if (remaining === 0) {
        endRound();
        return false;
    }
    return true;
}

function startTimer() {
    if (showEnding || deadline !== null || roundFinished) return;
    deadline = performance.now() + ROUND_SECONDS * 1000;
    updateTimer(ROUND_SECONDS);
    timerInterval = setInterval(checkTime, 100);
}

function endRound() {
    if (showEnding || roundFinished) return;
    clearInterval(timerInterval);
    timerInterval = null;
    roundFinished = true;
    hideAnswer();
    selectedCategory = null;
    el('menu').hidden = true;
    el('game').hidden = true;
    el('controls').hidden = true;
    el('timeUp').hidden = false;
    el('timeUp').querySelector('button').focus();

    // Play the Time's Up sound once when the round ends.
    buzzer = buzzer || el('timesUpSound') || new Audio('timesup.mp3');
    buzzer.currentTime = 0;
    buzzer.volume = 0.8;
    buzzer.play().catch(error => console.warn('Time’s Up sound could not play:', error));
}

// Only this action resets the countdown and question history.
function nextPlayer() {
    if (showEnding || !roundFinished) return;
    clearInterval(timerInterval);
    timerInterval = null;
    deadline = null;
    roundFinished = false;
    categoryProgress.clear();
    el('timeUp').hidden = true;
    updateTimer(ROUND_SECONDS);
    showMenu();
}


// Fisher-Yates: shuffle a copy of the question collection.
function shuffleQuestions() {
    shuffledQuestions = [...(questionBank[selectedCategory] || [])];
    for (let i = shuffledQuestions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledQuestions[i], shuffledQuestions[j]] = [shuffledQuestions[j], shuffledQuestions[i]];
    }
}
function hideAnswer() {
    hideHint();
    el('hintButton').disabled = true;
    el('answerPanel').classList.remove('show');
    el('answerPanel').setAttribute('aria-hidden', 'true');
    el('game').classList.remove('revealed');
}
function displayQuestion() {
    hideAnswer();
    const item = shuffledQuestions[currentQuestion];
    el('reveal').disabled = el('next').disabled = !item;
    el('hintButton').disabled = !item || typeof item.hint !== 'string' || !item.hint.trim();
    if (!item) {
        el('question').textContent = shuffledQuestions.length ? 'Quiz Complete!' : 'No questions added yet';
        el('counter').textContent = '';
        el('question').textContent = 'Choose another category';
        el('answer').textContent = '';
        return;
    }
    el('question').textContent = item.question;
    // Mark the question as used as soon as it is displayed.
    categoryProgress.get(selectedCategory).next = currentQuestion + 1;
    startTimer();
    el('answer').textContent = item.answer;
    el('counter').textContent = `Question ${currentQuestion + 1} of ${shuffledQuestions.length}`;
}
function revealAnswer() {
    if (!checkTime() || !selectedCategory || currentQuestion >= shuffledQuestions.length) return;
    hideHint();
    el('hintButton').disabled = true;
    el('answerPanel').classList.add('show');
    el('answerPanel').setAttribute('aria-hidden', 'false');
    el('game').classList.add('revealed');
    el('reveal').disabled = true;
}
function nextQuestion() {
    if (!checkTime() || !selectedCategory || currentQuestion >= shuffledQuestions.length) return;
    currentQuestion++;
    displayQuestion();
}
// Resume the unused questions in a category, without resetting time.
function startCategory(category) {
    if (!checkTime()) return;
    selectedCategory = category;
    el('menu').hidden = true;
    el('game').hidden = false;
    el('controls').hidden = false;
    if (!categoryProgress.has(category)) {
        shuffleQuestions();
        categoryProgress.set(category, { questions: shuffledQuestions, next: 0 });
    }
    const progress = categoryProgress.get(category);
    shuffledQuestions = progress.questions;
    currentQuestion = progress.next;
    displayQuestion();
    el('question').setAttribute('tabindex', '-1');
    el('question').focus();
}

// Return to the category selection screen.
function showMenu() {
    if (!checkTime()) return;
    el('roundTimer').hidden = false;
    hideAnswer();
    selectedCategory = null;
    el('game').hidden = true;
    el('controls').hidden = true;
    el('menu').hidden = false;
    el('exitGame').hidden = false;
}

// Enter full screen once, then play the introduction.
async function startShow() {
    if (!unlocked || el('welcome').hidden) return;
    el('welcome').hidden = true;
    el('intro').hidden = false;
    const video = el('introVideo');
    video.src = 'intro.mp4';

    // Both requests start directly from the Start Show click.
    // If full screen is denied, the show can still run in a window.
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
    }
    try {
        await video.play();
    } catch (error) {
        finishIntro();
    }
}

// Show the menu when the video ends or cannot be played.
function finishIntro() {
    if (showEnding || el('intro').hidden) return;
    el('introVideo').pause();
    el('intro').hidden = true;
    showMenu();
}

el('introVideo').addEventListener('ended', finishIntro);
el('introVideo').addEventListener('error', finishIntro);

// Escape is handled by the browser itself. No exit toggle is needed.
document.addEventListener('keydown', event => {
    if (event.repeat || !selectedCategory) return;
    if (event.code === 'Space' && event.target.tagName !== 'BUTTON') {
        event.preventDefault(); revealAnswer();
    } else if (event.code === 'ArrowRight') {
        event.preventDefault(); nextQuestion();
    }
});


// Ask before ending the entire show. Cancel leaves the round running.
el('exitGame').addEventListener('click', () => {
    if (!showEnding && !el('exitConfirm').open) el('exitConfirm').showModal();
});
el('cancelExit').addEventListener('click', () => el('exitConfirm').close());
el('confirmExit').addEventListener('click', endShow);

function endShow() {
    if (showEnding) return;
    showEnding = true;
    el('exitConfirm').close();

    // Stop the countdown, hints, gameplay and any active sound.
    clearInterval(timerInterval);
    timerInterval = null;
    deadline = null;
    roundFinished = true;
    hideAnswer();
    selectedCategory = null;
    categoryProgress.clear();
    if (buzzer) {
        buzzer.pause();
        buzzer.currentTime = 0;
    }
    el('introVideo').pause();
    for (const id of ['welcome', 'intro', 'menu', 'game', 'controls',
        'timeUp', 'roundTimer', 'exitGame']) {
        el(id).hidden = true;
    }

    // Play the credits directly from the confirmation click.
    const video = el('outroVideo');
    el('outro').hidden = false;
    el('outroFallback').hidden = false;
    video.hidden = true;
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
    }
    video.src = 'outro.mp4';
    watchOutro();
    video.play().catch(showFallbackCredits);
}

function watchOutro() {
    clearTimeout(outroTimeout);
    outroTimeout = setTimeout(showFallbackCredits, OUTRO_LOAD_TIMEOUT_MS);
}

let fallbackActive = false;
function showFallbackCredits() {
    if (!showEnding || outroFinished || fallbackActive) return;
    fallbackActive = true;
    clearTimeout(outroTimeout);
    el('outroVideo').pause();
    el('outroVideo').hidden = true;
    el('outroFallback').hidden = false;
    outroTimeout = setTimeout(finishOutro, FALLBACK_CREDITS_MS);
}

el('outroVideo').addEventListener('playing', () => {
    if (!showEnding || outroFinished || fallbackActive) return;
    clearTimeout(outroTimeout);
    el('outroVideo').hidden = false;
    el('outroFallback').hidden = true;
});
el('outroVideo').addEventListener('waiting', () => {
    if (showEnding && !outroFinished && !fallbackActive) watchOutro();
});
el('outroVideo').addEventListener('error', showFallbackCredits);
el('outroVideo').addEventListener('ended', finishOutro);

// Return to a blank browser page. Reload to require the password again.
function finishOutro() {
    if (!showEnding || outroFinished) return;
    outroFinished = true;
    clearTimeout(outroTimeout);
    el('outroVideo').pause();
    el('outro').hidden = true;
    document.body.classList.add('show-ended');
    if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
    }
}
