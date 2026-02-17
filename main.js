class Timer {
    constructor(duration, onTick, onComplete) {
        this.initialDuration = duration;
        this.remainingTime = duration;
        this.isRunning = false;
        this.timerId = null;
        this.onTick = onTick;
        this.onComplete = onComplete;
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.timerId = setInterval(() => {
            this.remainingTime--;
            this.onTick(this.remainingTime);
            if (this.remainingTime <= 0) {
                this.complete();
            }
        }, 1000);
    }

    pause() {
        if (!this.isRunning) return;
        this.isRunning = false;
        clearInterval(this.timerId);
    }

    reset(newDuration) {
        this.pause();
        this.initialDuration = newDuration || this.initialDuration;
        this.remainingTime = this.initialDuration;
        this.onTick(this.remainingTime);
    }

    complete() {
        this.pause();
        this.onComplete();
    }
}

// Sound Utility
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playAlarm() {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = 'triangle';

    // "Fanfare" style sequence
    oscillator.frequency.setValueAtTime(523.25, now); // C5
    oscillator.frequency.setValueAtTime(659.25, now + 0.1); // E5
    oscillator.frequency.setValueAtTime(783.99, now + 0.2); // G5
    oscillator.frequency.setValueAtTime(1046.50, now + 0.3); // C6

    gainNode.gain.setValueAtTime(0.2, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.6);
}


// UI Controller
const timeDisplay = document.getElementById('time-display');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const inputMinutes = document.getElementById('input-minutes');
const presetBtns = document.querySelectorAll('.btn.preset');
const appContainer = document.getElementById('app');

// Default 3 mins for teeth brushing
let duration = 3 * 60;

const updateDisplay = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    timeDisplay.textContent = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    document.title = `${m}:${s.toString().padStart(2, '0')} - Tooth Timer`;
};

const onComplete = () => {
    appContainer.classList.remove('running');
    appContainer.classList.add('finished'); // Can add sparkle effect here
    startBtn.textContent = 'Start';

    // Play sound loop
    const alarmInterval = setInterval(playAlarm, 800);

    const stopAlarm = () => {
        clearInterval(alarmInterval);
        appContainer.classList.remove('finished');
        document.removeEventListener('click', stopAlarm);
    };

    setTimeout(stopAlarm, 5000);
    document.addEventListener('click', stopAlarm);
};

const timer = new Timer(
    duration,
    updateDisplay,
    onComplete
);

startBtn.addEventListener('click', () => {
    if (timer.isRunning) {
        timer.pause();
        startBtn.textContent = 'Start';
        appContainer.classList.remove('running');
    } else {
        // If starting from initial state or reset state, check input only if it was interacted with?
        // Actually, presets set the timer immediately. Manual input is the only ambiguity.
        // Let's check manual input if it has value and timer is at 0 or initial state?
        // Current logic: timer uses its internal `remainingTime`.

        // If input has value AND we are at initial duration, maybe update?
        // Simplification: Manual input change triggers reset immediately (see below).
        // So here we just start.

        timer.start();
        startBtn.textContent = 'Pause';
        appContainer.classList.add('running');
    }
});

resetBtn.addEventListener('click', () => {
    timer.reset();
    startBtn.textContent = 'Start';
    appContainer.classList.remove('running');
    appContainer.classList.remove('finished');
});

// Preset Buttons
presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const time = parseInt(btn.dataset.time);
        timer.reset(time);
        startBtn.textContent = 'Start';
        appContainer.classList.remove('running');

        // Clear manual input to avoid confusion
        inputMinutes.value = '';

        // Visual feedback
        presetBtns.forEach(b => b.style.background = '');
        btn.style.background = 'var(--color-accent)';
        btn.style.color = 'white';
        setTimeout(() => {
            btn.style.background = '';
            btn.style.color = '';
        }, 200);
    });
});

// Manual Input
inputMinutes.addEventListener('change', () => {
    if (!timer.isRunning) {
        const mins = parseInt(inputMinutes.value);
        if (mins > 0) {
            timer.reset(mins * 60);
        }
    }
});

// Initial display
updateDisplay(duration);
