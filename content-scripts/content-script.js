// Content script for both portal2 and CAS login pages
// Note: Cannot use import statements in content scripts without bundling
// We'll need to access chrome.storage directly instead of using lib/storage.js

// Configuration
const CONFIG = {
  maxRetries: 3,
  retryDelay: 500,
  portal2Selectors: {
    // Selectors for "Anmelden am externen System" button on portal2
    loginButton: [
      'a[href*="cas.uni-mannheim.de"]',
      'a:contains("Anmelden am externen System")',
      'a[href*="/cas/login"]',
      '.cas-login-link',
      'a[title*="Anmelden"]'
    ]
  },
  formSelectors: {
    username: [
      '#username',
      'input[name="username"]',
      'input[id*="username" i]',
      'input[name*="username" i]',
      'input[type="text"][name*="user" i]',
      'input[autocomplete="username"]'
    ],
    password: [
      '#password',
      'input[name="password"]',
      'input[id*="password" i]',
      'input[name*="password" i]',
      'input[type="password"]'
    ],
    form: [
      '#fm1',
      'form[action*="login"]',
      'form:has(input[type="password"])'
    ],
    submit: [
      'input[type="submit"]',
      'button[type="submit"]',
      'button[name="submit"]',
      '.btn-submit'
    ]
  }
};

// Crypto utilities (inline since we can't import in content script)
const CRYPTO_CONFIG = {
  algorithm: 'AES-GCM',
  keyLength: 256,
  ivLength: 12,
  saltLength: 16
};

async function getDerivedKey() {
  const extensionId = chrome.runtime.id;
  const keyMaterial = new TextEncoder().encode(extensionId + navigator.userAgent);

  const baseKey = await crypto.subtle.importKey(
    'raw',
    keyMaterial,
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );

  const salt = new Uint8Array(CRYPTO_CONFIG.saltLength);
  const saltData = new TextEncoder().encode(extensionId.padEnd(CRYPTO_CONFIG.saltLength, '0'));
  salt.set(saltData.slice(0, CRYPTO_CONFIG.saltLength));

  return await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    baseKey,
    { name: CRYPTO_CONFIG.algorithm, length: CRYPTO_CONFIG.keyLength },
    false,
    ['encrypt', 'decrypt']
  );
}

async function decryptCredentials(encryptedData) {
  try {
    const key = await getDerivedKey();

    const combined = base64ToArrayBuffer(encryptedData);
    const iv = combined.slice(0, CRYPTO_CONFIG.ivLength);
    const encrypted = combined.slice(CRYPTO_CONFIG.ivLength);

    const decrypted = await crypto.subtle.decrypt(
      { name: CRYPTO_CONFIG.algorithm, iv: iv },
      key,
      encrypted
    );

    const decoded = new TextDecoder().decode(decrypted);
    return JSON.parse(decoded);
  } catch (error) {
    console.error('[CAS Auto-Login] Decryption failed:', error);
    throw new Error('Failed to decrypt credentials');
  }
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Check if user is already logged in to portal2
function isAlreadyLoggedIn() {
  // Check for common indicators of being logged in:

  // 1. Look for logout button or link
  const logoutIndicators = [
    'a[href*="logout"]',
    'a[href*="abmelden"]',
    'button[title*="Logout"]',
    'button[title*="Abmelden"]',
    '.logout-link',
    '.user-menu'
  ];

  for (const selector of logoutIndicators) {
    if (document.querySelector(selector)) {
      console.log('[CAS Auto-Login] Found logout indicator:', selector);
      return true;
    }
  }

  // 2. Check if we're on a page that requires authentication
  // (not the landing/login page)
  const authenticatedPaths = [
    '/portal2/rds',
    '/qisserver',
    '/user',
    '/student',
    '/staff'
  ];

  const currentPath = window.location.pathname;
  for (const path of authenticatedPaths) {
    if (currentPath.includes(path)) {
      console.log('[CAS Auto-Login] On authenticated path:', currentPath);
      return true;
    }
  }

  // 3. Check if the page contains user-specific content (but exclude generic ones)
  const userContentIndicators = [
    '.user-name',
    '.username',
    '#user-info'
  ];

  for (const selector of userContentIndicators) {
    const element = document.querySelector(selector);
    if (element && element.textContent.trim().length > 0) {
      console.log('[CAS Auto-Login] Found user content indicator:', selector);
      return true;
    }
  }

  // 4. If we find the login button, definitely not logged in
  const loginButton = findPortal2LoginButton();
  if (loginButton) {
    console.log('[CAS Auto-Login] Found login button, user is NOT logged in');
    return false;
  }

  // 5. If no login button and no login indicators, check the page title/content
  // to make a final determination
  const pageText = document.body.textContent.toLowerCase();
  if (pageText.includes('anmelden') || pageText.includes('login')) {
    console.log('[CAS Auto-Login] Page contains login text, user is NOT logged in');
    return false;
  }

  // Default: assume logged in if we can't find clear login indicators
  console.log('[CAS Auto-Login] No clear indicators found, assuming logged in to be safe');
  return true;
}

// Handle portal2 page - find and click login button
async function handlePortal2Page() {
  try {
    // First check if user is already logged in
    if (isAlreadyLoggedIn()) {
      console.log('[CAS Auto-Login] User is already logged in to portal2, skipping auto-login');
      return;
    }

    console.log('[CAS Auto-Login] User not logged in, looking for login button');

    // Wait for the page to fully load and find the login button
    const loginButton = await waitForPortal2LoginButton();

    if (!loginButton) {
      console.log('[CAS Auto-Login] Login button not found on portal2 page');
      return;
    }

    console.log('[CAS Auto-Login] Found login button, clicking it');

    // Small delay to ensure page is ready
    setTimeout(() => {
      loginButton.click();
    }, 500);

  } catch (error) {
    console.error('[CAS Auto-Login] Error handling portal2 page:', error);
  }
}

// Wait for portal2 login button to appear
function waitForPortal2LoginButton(retries = 0) {
  return new Promise((resolve) => {
    const button = findPortal2LoginButton();

    if (button) {
      resolve(button);
      return;
    }

    if (retries >= CONFIG.maxRetries) {
      resolve(null);
      return;
    }

    setTimeout(() => {
      waitForPortal2LoginButton(retries + 1).then(resolve);
    }, CONFIG.retryDelay);
  });
}

// Find the "Anmelden am externen System" button
function findPortal2LoginButton() {
  // Try each selector strategy
  for (const selector of CONFIG.portal2Selectors.loginButton) {
    try {
      const button = document.querySelector(selector);
      if (button && button.offsetParent !== null) {
        console.log('[CAS Auto-Login] Button found with selector:', selector);
        return button;
      }
    } catch (e) {
      continue;
    }
  }

  // Fallback: Find any link containing CAS-related text
  const allLinks = document.querySelectorAll('a');
  for (const link of allLinks) {
    const href = link.getAttribute('href') || '';
    const text = link.textContent || '';

    if (href.includes('cas.uni-mannheim.de') ||
        text.includes('Anmelden am externen System') ||
        text.includes('Login') && href.includes('cas')) {
      console.log('[CAS Auto-Login] Button found via fallback search');
      return link;
    }
  }

  return null;
}

// Main execution
(async function main() {
  try {
    const currentUrl = window.location.href;
    console.log('[CAS Auto-Login] Script loaded on:', currentUrl);

    // Check if we're on portal2 (not CAS login page)
    if (currentUrl.includes('portal2.uni-mannheim.de') && !currentUrl.includes('cas.uni-mannheim.de')) {
      console.log('[CAS Auto-Login] Detected portal2 page, looking for login button');
      await handlePortal2Page();
      return;
    }

    // Otherwise, we're on CAS login page - proceed with auto-login
    console.log('[CAS Auto-Login] Detected CAS login page');

    // Wait for form to be fully loaded
    const form = await waitForForm();
    if (!form) {
      console.log('[CAS Auto-Login] Login form not found after retries');
      return;
    }

    // Get stored credentials and settings
    const stored = await chrome.storage.local.get(['credentials', 'autoSubmit']);

    if (!stored.credentials) {
      console.log('[CAS Auto-Login] No credentials stored');
      return;
    }

    // Decrypt credentials
    const credentials = await decryptCredentials(stored.credentials);

    // Find and fill form
    const filled = await fillLoginForm(form, credentials);

    if (filled && stored.autoSubmit !== false) {
      // Small delay to ensure form is ready
      setTimeout(() => submitForm(form), 300);
    }

  } catch (error) {
    console.error('[CAS Auto-Login] Error:', error);
  }
})();

// Wait for form to appear in DOM
function waitForForm(retries = 0) {
  return new Promise((resolve) => {
    const form = detectLoginForm();

    if (form) {
      resolve(form);
      return;
    }

    if (retries >= CONFIG.maxRetries) {
      resolve(null);
      return;
    }

    setTimeout(() => {
      waitForForm(retries + 1).then(resolve);
    }, CONFIG.retryDelay);
  });
}

// Intelligent form detection
function detectLoginForm() {
  // Try each selector strategy
  for (const selector of CONFIG.formSelectors.form) {
    try {
      const form = document.querySelector(selector);
      if (form && isLoginForm(form)) {
        console.log('[CAS Auto-Login] Form detected:', selector);
        return form;
      }
    } catch (e) {
      continue;
    }
  }

  // Fallback: find any form with password field
  const forms = document.querySelectorAll('form');
  for (const form of forms) {
    if (isLoginForm(form)) {
      console.log('[CAS Auto-Login] Form detected via fallback');
      return form;
    }
  }

  return null;
}

// Validate that form is actually a login form
function isLoginForm(form) {
  const hasPassword = form.querySelector('input[type="password"]') !== null;
  const hasTextInput = form.querySelector('input[type="text"], input:not([type])') !== null;
  return hasPassword && hasTextInput;
}

// Find specific field using multiple strategies
function findField(selectors) {
  for (const selector of selectors) {
    try {
      const field = document.querySelector(selector);
      if (field && field.offsetParent !== null) {  // visible check
        return field;
      }
    } catch (e) {
      continue;
    }
  }
  return null;
}

// Fill login form with credentials
async function fillLoginForm(form, credentials) {
  try {
    const usernameField = findField(CONFIG.formSelectors.username);
    const passwordField = findField(CONFIG.formSelectors.password);

    if (!usernameField || !passwordField) {
      console.error('[CAS Auto-Login] Could not find username/password fields');
      return false;
    }

    // Fill fields with proper event triggering
    setFieldValue(usernameField, credentials.username);
    setFieldValue(passwordField, credentials.password);

    console.log('[CAS Auto-Login] Form filled successfully');
    return true;

  } catch (error) {
    console.error('[CAS Auto-Login] Fill error:', error);
    return false;
  }
}

// Set field value and trigger events (important for React/Vue forms)
function setFieldValue(field, value) {
  // Set value
  field.value = value;

  // Trigger events that frameworks listen to
  const events = [
    new Event('input', { bubbles: true }),
    new Event('change', { bubbles: true }),
    new Event('blur', { bubbles: true })
  ];

  events.forEach(event => field.dispatchEvent(event));
}

// Submit form
function submitForm(form) {
  try {
    // Try finding submit button first (better for SPA forms)
    const submitBtn = findField(CONFIG.formSelectors.submit);

    if (submitBtn) {
      console.log('[CAS Auto-Login] Clicking submit button');
      submitBtn.click();
    } else {
      console.log('[CAS Auto-Login] Submitting form directly');
      form.submit();
    }
  } catch (error) {
    console.error('[CAS Auto-Login] Submit error:', error);
  }
}
