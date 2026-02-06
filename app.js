// ============================================
// Squall Timer - メインロジック
// ============================================

// ============================================
// 状態管理
// ============================================
let currentMode = 'timer'; // 'timer' or 'countdown'
let timerInterval = null;
let remainingSeconds = 0;
let totalSeconds = 0;
let isRunning = false;
let isPaused = false;

// ============================================
// ユーティリティ
// ============================================
function pickRandom(array) {
    return array[Math.floor(Math.random() * array.length)];
}

function formatTime(seconds) {
    if (seconds >= 86400) {
        // 1日以上
        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        return `${days}日 ${hours}時間`;
    } else if (seconds >= 3600) {
        // 1時間以上
        const hours = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    } else {
        // 1時間未満
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
}

// ============================================
// UI更新
// ============================================
function updateTimeDisplay() {
    const display = document.getElementById('time-display');
    display.textContent = formatTime(remainingSeconds);

    // 警告表示
    display.classList.remove('warning', 'danger');
    if (isRunning && remainingSeconds <= 60) {
        display.classList.add('danger');
    } else if (isRunning && remainingSeconds <= 300) {
        display.classList.add('warning');
    }
}

function updateSquallComment(comment) {
    document.getElementById('squall-comment').textContent = comment;
}

function updateSquallState(state) {
    const image = document.getElementById('squall-image');
    image.classList.remove('focus', 'encourage', 'complete');
    if (state !== SQUALL_STATES.IDLE) {
        image.classList.add(state);
    }
}

function updateButtons() {
    const startBtn = document.getElementById('start-btn');
    const pauseBtn = document.getElementById('pause-btn');

    if (isRunning) {
        startBtn.classList.add('hidden');
        pauseBtn.classList.remove('hidden');
        pauseBtn.textContent = isPaused ? '▶ 再開' : '⏸ 一時停止';
    } else {
        startBtn.classList.remove('hidden');
        pauseBtn.classList.add('hidden');
    }
}

// ============================================
// タイマーロジック
// ============================================
function setTimer(minutes) {
    clearInterval(timerInterval);
    totalSeconds = minutes * 60;
    remainingSeconds = totalSeconds;
    isRunning = false;
    isPaused = false;

    updateTimeDisplay();
    updateButtons();
    updateSquallState(SQUALL_STATES.IDLE);
    updateSquallComment(pickRandom(COMMENTS_IDLE));

    // プリセットボタンのアクティブ状態
    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.minutes) === minutes);
    });
}

function startTimer() {
    if (remainingSeconds <= 0) return;

    isRunning = true;
    isPaused = false;
    updateButtons();
    updateSquallComment(pickRandom(COMMENTS_START));
    updateSquallState(SQUALL_STATES.FOCUS);

    timerInterval = setInterval(() => {
        if (!isPaused) {
            remainingSeconds--;
            updateTimeDisplay();

            // 状況に応じてコメント更新
            if (remainingSeconds <= 0) {
                completeTimer();
            } else if (remainingSeconds === 60) {
                updateSquallComment(pickRandom(COMMENTS_FINAL));
                updateSquallState(SQUALL_STATES.ENCOURAGE);
            } else if (remainingSeconds === 300) {
                updateSquallComment(pickRandom(COMMENTS_ALMOST));
                updateSquallState(SQUALL_STATES.ENCOURAGE);
            }
        }
    }, 1000);
}

function pauseTimer() {
    isPaused = !isPaused;
    updateButtons();

    if (isPaused) {
        updateSquallComment(pickRandom(COMMENTS_PAUSE));
        updateSquallState(SQUALL_STATES.IDLE);
    } else {
        updateSquallComment(pickRandom(COMMENTS_RUNNING));
        updateSquallState(SQUALL_STATES.FOCUS);
    }
}

function resetTimer() {
    clearInterval(timerInterval);
    remainingSeconds = totalSeconds;
    isRunning = false;
    isPaused = false;

    updateTimeDisplay();
    updateButtons();
    updateSquallComment(pickRandom(COMMENTS_RESET));
    updateSquallState(SQUALL_STATES.IDLE);
}

function completeTimer() {
    clearInterval(timerInterval);
    isRunning = false;
    isPaused = false;
    remainingSeconds = 0;

    updateTimeDisplay();
    updateButtons();
    updateSquallComment(pickRandom(COMMENTS_COMPLETE));
    updateSquallState(SQUALL_STATES.COMPLETE);

    // 通知音
    playAlarm();
}

function playAlarm() {
    const audio = document.getElementById('alarm-sound');
    if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => {
            // 自動再生がブロックされた場合は無視
        });
    }
}

// ============================================
// カウントダウンロジック
// ============================================
function loadSavedCountdowns() {
    const saved = localStorage.getItem('squall-countdowns');
    return saved ? JSON.parse(saved) : [];
}

function saveCountdowns(countdowns) {
    localStorage.setItem('squall-countdowns', JSON.stringify(countdowns));
}

function renderSavedCountdowns() {
    const container = document.getElementById('saved-countdowns');
    const countdowns = loadSavedCountdowns();

    if (countdowns.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = countdowns.map((cd, index) => `
    <div class="saved-item" data-index="${index}">
      <div>
        <div class="saved-item-name">${cd.name}</div>
        <div class="saved-item-date">${new Date(cd.date).toLocaleString('ja-JP')}</div>
      </div>
      <button class="saved-item-delete" onclick="deleteCountdown(${index})">×</button>
    </div>
  `).join('');

    // クリックで選択
    container.querySelectorAll('.saved-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (e.target.classList.contains('saved-item-delete')) return;
            const index = parseInt(item.dataset.index);
            selectCountdown(countdowns[index]);
        });
    });
}

function addCountdown(name, date) {
    const countdowns = loadSavedCountdowns();
    countdowns.push({ name, date });
    saveCountdowns(countdowns);
    renderSavedCountdowns();
    updateSquallComment(pickRandom(COMMENTS_COUNTDOWN_SET));
}

function deleteCountdown(index) {
    const countdowns = loadSavedCountdowns();
    countdowns.splice(index, 1);
    saveCountdowns(countdowns);
    renderSavedCountdowns();
}

function selectCountdown(countdown) {
    const now = new Date().getTime();
    const target = new Date(countdown.date).getTime();
    const diff = Math.max(0, Math.floor((target - now) / 1000));

    remainingSeconds = diff;
    updateTimeDisplay();

    // 状況に応じたコメント
    if (diff <= 0) {
        updateSquallComment(pickRandom(COMMENTS_COUNTDOWN_TODAY));
        updateSquallState(SQUALL_STATES.COMPLETE);
    } else if (diff < 86400) {
        updateSquallComment(pickRandom(COMMENTS_COUNTDOWN_SOON));
        updateSquallState(SQUALL_STATES.ENCOURAGE);
    } else {
        updateSquallComment(pickRandom(COMMENTS_COUNTDOWN_FAR));
        updateSquallState(SQUALL_STATES.IDLE);
    }

    document.getElementById('countdown-name').value = countdown.name;
    document.getElementById('countdown-date').value = countdown.date;

    // 自動更新開始
    startCountdownUpdate(countdown);
}

let countdownUpdateInterval = null;

function startCountdownUpdate(countdown) {
    clearInterval(countdownUpdateInterval);

    countdownUpdateInterval = setInterval(() => {
        const now = new Date().getTime();
        const target = new Date(countdown.date).getTime();
        const diff = Math.max(0, Math.floor((target - now) / 1000));

        remainingSeconds = diff;
        updateTimeDisplay();

        if (diff <= 0) {
            clearInterval(countdownUpdateInterval);
            updateSquallComment(pickRandom(COMMENTS_COUNTDOWN_TODAY));
            updateSquallState(SQUALL_STATES.COMPLETE);
            playAlarm();
        }
    }, 1000);
}

// ============================================
// モード切替
// ============================================
function switchMode(mode) {
    currentMode = mode;
    clearInterval(timerInterval);
    clearInterval(countdownUpdateInterval);

    const timerControls = document.getElementById('timer-controls');
    const countdownControls = document.getElementById('countdown-controls');
    const modeTimerBtn = document.getElementById('mode-timer');
    const modeCountdownBtn = document.getElementById('mode-countdown');

    if (mode === 'timer') {
        timerControls.classList.remove('hidden');
        countdownControls.classList.add('hidden');
        modeTimerBtn.classList.add('active');
        modeCountdownBtn.classList.remove('active');

        remainingSeconds = totalSeconds || 0;
        isRunning = false;
        isPaused = false;
    } else {
        timerControls.classList.add('hidden');
        countdownControls.classList.remove('hidden');
        modeTimerBtn.classList.remove('active');
        modeCountdownBtn.classList.add('active');

        renderSavedCountdowns();
        remainingSeconds = 0;
    }

    updateTimeDisplay();
    updateButtons();
    updateSquallComment(pickRandom(COMMENTS_IDLE));
    updateSquallState(SQUALL_STATES.IDLE);
}

// ============================================
// イベントリスナー
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    // モード切替
    document.getElementById('mode-timer').addEventListener('click', () => switchMode('timer'));
    document.getElementById('mode-countdown').addEventListener('click', () => switchMode('countdown'));

    // プリセットボタン
    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            setTimer(parseInt(btn.dataset.minutes));
        });
    });

    // カスタム時間設定
    document.getElementById('set-custom').addEventListener('click', () => {
        const minutes = parseInt(document.getElementById('custom-minutes').value);
        if (minutes > 0) {
            setTimer(minutes);
        }
    });

    // タイマー操作
    document.getElementById('start-btn').addEventListener('click', startTimer);
    document.getElementById('pause-btn').addEventListener('click', pauseTimer);
    document.getElementById('reset-btn').addEventListener('click', resetTimer);

    // カウントダウン設定
    document.getElementById('set-countdown').addEventListener('click', () => {
        const name = document.getElementById('countdown-name').value.trim();
        const date = document.getElementById('countdown-date').value;

        if (name && date) {
            addCountdown(name, date);
            selectCountdown({ name, date });
        }
    });

    document.getElementById('clear-countdown').addEventListener('click', () => {
        document.getElementById('countdown-name').value = '';
        document.getElementById('countdown-date').value = '';
        clearInterval(countdownUpdateInterval);
        remainingSeconds = 0;
        updateTimeDisplay();
        updateSquallComment(pickRandom(COMMENTS_IDLE));
        updateSquallState(SQUALL_STATES.IDLE);
    });

    // 初期化
    updateSquallComment(pickRandom(COMMENTS_IDLE));
    updateTimeDisplay();
});
