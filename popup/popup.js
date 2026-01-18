// UI State Management
// Note: crypto.js and storage.js are loaded as separate scripts in popup.html
// Functions are available globally: encryptCredentials, decryptCredentials, saveToStorage, getFromStorage, clearStorage


const elements = {
  form: document.getElementById('credentials-form'),
  username: document.getElementById('username'),
  password: document.getElementById('password'),
  autoSubmit: document.getElementById('auto-submit'),
  saveBtn: document.getElementById('save-btn'),
  clearBtn: document.getElementById('clear-btn'),
  statusMessage: document.getElementById('status-message')
};

// Initialize popup - load existing settings
async function init() {
  try {
    const stored = await getFromStorage(['credentials', 'autoSubmit']);

    if (stored.credentials) {
      const decrypted = await decryptCredentials(stored.credentials);
      elements.username.value = decrypted.username || '';
      // Don't pre-fill password for security
      showMessage('Credentials are saved', 'success');
    }

    elements.autoSubmit.checked = stored.autoSubmit !== false; // default true
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
}

// Save credentials handler
elements.form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const username = elements.username.value.trim();
  const password = elements.password.value;
  const autoSubmit = elements.autoSubmit.checked;

  if (!username || !password) {
    showMessage('Please enter both username and password', 'error');
    return;
  }

  try {
    // Encrypt credentials before storage
    const encrypted = await encryptCredentials({ username, password });

    await saveToStorage({
      credentials: encrypted,
      autoSubmit: autoSubmit
    });

    showMessage('Credentials saved successfully!', 'success');

    // Clear password field for security
    elements.password.value = '';

  } catch (error) {
    console.error('Save failed:', error);
    showMessage('Failed to save credentials', 'error');
  }
});

// Clear credentials handler
elements.clearBtn.addEventListener('click', async () => {
  if (confirm('Are you sure you want to clear stored credentials?')) {
    try {
      await clearStorage(['credentials', 'autoSubmit']);
      elements.username.value = '';
      elements.password.value = '';
      showMessage('Credentials cleared', 'success');
    } catch (error) {
      showMessage('Failed to clear credentials', 'error');
    }
  }
});

// Utility: Show status messages
function showMessage(text, type) {
  elements.statusMessage.textContent = text;
  elements.statusMessage.className = `status-message ${type}`;

  setTimeout(() => {
    elements.statusMessage.className = 'status-message hidden';
  }, 3000);
}

// Initialize on load
init();
