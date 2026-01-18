// Cross-browser storage abstraction layer
// This file is loaded as a regular script (not ES6 module) for Firefox compatibility

(function(global) {
  // Unified storage API wrapper
  async function saveToStorage(data) {
    try {
      if (typeof browser !== 'undefined') {
        // Firefox
        await browser.storage.local.set(data);
      } else {
        // Chrome
        await chrome.storage.local.set(data);
      }
    } catch (error) {
      console.error('[Storage] Save failed:', error);
      throw error;
    }
  }

  async function getFromStorage(keys) {
    try {
      if (typeof browser !== 'undefined') {
        // Firefox
        return await browser.storage.local.get(keys);
      } else {
        // Chrome - wrap in promise for consistency
        return await chrome.storage.local.get(keys);
      }
    } catch (error) {
      console.error('[Storage] Get failed:', error);
      throw error;
    }
  }

  async function clearStorage(keys) {
    try {
      if (typeof browser !== 'undefined') {
        // Firefox
        await browser.storage.local.remove(keys);
      } else {
        // Chrome
        await chrome.storage.local.remove(keys);
      }
    } catch (error) {
      console.error('[Storage] Clear failed:', error);
      throw error;
    }
  }

  async function getAllStorage() {
    try {
      if (typeof browser !== 'undefined') {
        return await browser.storage.local.get();
      } else {
        return await chrome.storage.local.get();
      }
    } catch (error) {
      console.error('[Storage] Get all failed:', error);
      throw error;
    }
  }

  // Export to global scope
  global.saveToStorage = saveToStorage;
  global.getFromStorage = getFromStorage;
  global.clearStorage = clearStorage;
  global.getAllStorage = getAllStorage;

})(window);
