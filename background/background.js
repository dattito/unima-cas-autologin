// Background service worker for message handling and coordination

console.log('[CAS Auto-Login] Background service worker started');

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[CAS Auto-Login] Message received:', message);

  switch (message.action) {
    case 'getCredentials':
      handleGetCredentials(sendResponse);
      return true; // Keep channel open for async response

    case 'saveCredentials':
      handleSaveCredentials(message.data, sendResponse);
      return true;

    case 'clearCredentials':
      handleClearCredentials(sendResponse);
      return true;

    default:
      sendResponse({ success: false, error: 'Unknown action' });
  }
});

// Handle credential retrieval
async function handleGetCredentials(sendResponse) {
  try {
    const result = await chrome.storage.local.get(['credentials', 'autoSubmit']);
    sendResponse({ success: true, data: result });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Handle credential save
async function handleSaveCredentials(data, sendResponse) {
  try {
    await chrome.storage.local.set(data);
    sendResponse({ success: true });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Handle credential clear
async function handleClearCredentials(sendResponse) {
  try {
    await chrome.storage.local.remove(['credentials', 'autoSubmit']);
    sendResponse({ success: true });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// Optional: Listen for CAS page navigation (for debugging)
if (chrome.webNavigation) {
  chrome.webNavigation.onCompleted.addListener(
    (details) => {
      console.log('[CAS Auto-Login] CAS page loaded:', details.url);
    },
    { url: [{ hostContains: 'cas.uni-mannheim.de' }] }
  );
}
