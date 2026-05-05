let ttsState = { speaking: false, paused: false };

function broadcast(msg) {
  chrome.runtime.sendMessage(msg).catch(() => {});
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'speak': {
      const { text, voiceName, rate = 1.0, pitch = 1.0 } = message;

      chrome.tts.stop();
      ttsState = { speaking: false, paused: false };

      const options = {
        rate,
        pitch,
        onEvent(event) {
          if (event.type === 'start') {
            ttsState = { speaking: true, paused: false };
            broadcast({ action: 'ttsStart' });
          } else if (event.type === 'end') {
            ttsState = { speaking: false, paused: false };
            broadcast({ action: 'ttsEnd' });
          } else if (event.type === 'interrupted' || event.type === 'cancelled') {
            ttsState = { speaking: false, paused: false };
            broadcast({ action: 'ttsStopped' });
          } else if (event.type === 'error') {
            ttsState = { speaking: false, paused: false };
            broadcast({ action: 'ttsError', error: event.errorMessage || 'TTS error' });
          }
        }
      };

      if (voiceName) options.voiceName = voiceName;

      chrome.tts.speak(text, options, () => {
        if (chrome.runtime.lastError) {
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ success: true });
        }
      });
      break;
    }

    case 'pause':
      chrome.tts.pause();
      ttsState.paused = true;
      sendResponse({ success: true });
      break;

    case 'resume':
      chrome.tts.resume();
      ttsState.paused = false;
      sendResponse({ success: true });
      break;

    case 'stop':
      chrome.tts.stop();
      ttsState = { speaking: false, paused: false };
      sendResponse({ success: true });
      break;

    case 'getStatus':
      sendResponse({ ...ttsState });
      break;

    default:
      sendResponse({ success: false, error: 'Unknown action' });
  }

  return true;
});
