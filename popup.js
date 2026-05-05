const readBtn = document.getElementById('readBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stopBtn = document.getElementById('stopBtn');
const pauseIcon = document.getElementById('pauseIcon');
const pauseLabel = document.getElementById('pauseLabel');
const playbackControls = document.getElementById('playbackControls');
const voiceSelect = document.getElementById('voiceSelect');
const statusBar = document.getElementById('statusBar');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const errorMsg = document.getElementById('errorMsg');

let isPaused = false;

// ── Voice population ──────────────────────────────────────────────────────────

function populateVoices() {
  chrome.tts.getVoices(voices => {
    const saved = voiceSelect.value;
    // Keep the default option, remove the rest
    while (voiceSelect.options.length > 1) voiceSelect.remove(1);

    voices.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v.voiceName;
      opt.textContent = `${v.voiceName}${v.lang ? ` (${v.lang})` : ''}`;
      voiceSelect.appendChild(opt);
    });

    if (saved) voiceSelect.value = saved;
  });
}

// ── Status helpers ────────────────────────────────────────────────────────────

function setStatus(state, text) {
  statusDot.className = 'status-dot' + (state ? ` ${state}` : '');
  statusText.textContent = text;
  statusBar.classList.toggle('active', state === 'playing' || state === 'paused');
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.add('visible');
}

function clearError() {
  errorMsg.classList.remove('visible');
}

function setReadingMode(active) {
  playbackControls.style.display = active ? 'flex' : 'none';
  readBtn.disabled = active;
}

function setPausedUI(paused) {
  isPaused = paused;
  pauseIcon.textContent = paused ? '▶' : '⏸';
  pauseLabel.textContent = paused ? 'Resume' : 'Pause';
  setStatus(paused ? 'paused' : 'playing', paused ? 'Paused' : 'Reading…');
}

// ── Background messaging ──────────────────────────────────────────────────────

function sendBg(action, extra = {}) {
  return new Promise(resolve => {
    chrome.runtime.sendMessage({ action, ...extra }, resolve);
  });
}

// ── Restore UI from background state on popup open ───────────────────────────

async function restoreState() {
  const status = await sendBg('getStatus');
  if (status && status.speaking) {
    setReadingMode(true);
    setPausedUI(!!status.paused);
  }
}

// ── Read button ───────────────────────────────────────────────────────────────

readBtn.addEventListener('click', async () => {
  clearError();
  readBtn.disabled = true;
  setStatus(null, 'Extracting text…');

  let tab;
  try {
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  } catch {
    showError('Could not access the active tab.');
    readBtn.disabled = false;
    setStatus(null, 'Ready');
    return;
  }

  let response;
  try {
    response = await chrome.tabs.sendMessage(tab.id, { action: 'extractText' });
  } catch {
    // Content script may not be injected on restricted pages
    showError('Cannot read this page. Try a regular article page.');
    readBtn.disabled = false;
    setStatus(null, 'Ready');
    return;
  }

  if (!response || !response.text || response.text.length < 50) {
    showError('No readable article content found on this page.');
    readBtn.disabled = false;
    setStatus(null, 'Ready');
    return;
  }

  const voiceName = voiceSelect.value;
  const result = await sendBg('speak', { text: response.text, voiceName });

  if (!result || !result.success) {
    showError(result?.error || 'TTS failed to start.');
    readBtn.disabled = false;
    setStatus(null, 'Ready');
    return;
  }

  setReadingMode(true);
  setPausedUI(false);
});

// ── Pause / Resume button ─────────────────────────────────────────────────────

pauseBtn.addEventListener('click', async () => {
  if (isPaused) {
    await sendBg('resume');
    setPausedUI(false);
  } else {
    await sendBg('pause');
    setPausedUI(true);
  }
});

// ── Stop button ───────────────────────────────────────────────────────────────

stopBtn.addEventListener('click', async () => {
  await sendBg('stop');
  setReadingMode(false);
  setStatus(null, 'Ready');
  clearError();
  isPaused = false;
});

// ── Listen for background events (e.g. TTS finished naturally) ───────────────

chrome.runtime.onMessage.addListener(msg => {
  if (msg.action === 'ttsEnd' || msg.action === 'ttsStopped') {
    setReadingMode(false);
    setStatus(null, msg.action === 'ttsEnd' ? 'Finished' : 'Ready');
    isPaused = false;
  } else if (msg.action === 'ttsError') {
    setReadingMode(false);
    setStatus(null, 'Ready');
    showError(msg.error || 'An error occurred during playback.');
    isPaused = false;
  }
});

// ── Init ──────────────────────────────────────────────────────────────────────

populateVoices();
restoreState();
