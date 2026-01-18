# Uni Mannheim CAS Auto-Login Extension

A browser extension that automatically logs you into the University of Mannheim's CAS (Central Authentication Service) authentication system.

## Features

- **Complete auto-login workflow**: Automatically handles both Portal2 and CAS login pages
- **Secure credential storage**: Credentials are encrypted using AES-GCM before being stored locally
- **Smart form detection**: Automatically finds and fills username/password fields
- **Intelligent authentication detection**: Skips auto-login when already authenticated
- **Auto-submit option**: Optionally submit the login form automatically
- **Cross-browser compatible**: Works on both Chrome and Firefox (Manifest V3)
- **Privacy-focused**: No external network requests, all data stays local

## Installation

### Chrome / Edge / Brave

1. Download or clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top-right corner)
4. Click "Load unpacked"
5. Select the `unima-cas-autologin` folder
6. The extension icon should appear in your toolbar

### Firefox

1. Download or clone this repository
2. Open Firefox and navigate to `about:debugging`
3. Click "This Firefox" in the left sidebar
4. Click "Load Temporary Add-on"
5. Navigate to the `unima-cas-autologin` folder and select `manifest.json`
6. The extension will be loaded (note: temporary add-ons are removed when Firefox closes)

For permanent installation in Firefox, you'll need to sign the extension through Mozilla's AMO.

## Setup

1. Click the extension icon in your browser toolbar
2. Enter your University of Mannheim username and password
3. Optionally toggle "Automatically submit login form" (enabled by default)
4. Click "Save Credentials"
5. Your credentials are now encrypted and stored locally

## Usage

The extension works on two types of pages:

### On Portal2 (portal2.uni-mannheim.de)

When you visit `https://portal2.uni-mannheim.de`, the extension will:

1. Check if you're already logged in
2. If not logged in, automatically click the "Anmelden am externen System" button
3. Redirect you to the CAS login page
4. Proceed with automatic CAS login (see below)

**Smart Detection**: If you're already authenticated, the extension does nothing and won't cause page reloads.

### On CAS Login (cas.uni-mannheim.de/cas/login)

When you reach the CAS login page (either directly or via Portal2 redirect), the extension will:

1. Detect the login form
2. Automatically fill in your username and password
3. Submit the form (if auto-submit is enabled)
4. Complete the authentication and redirect you back

### Complete Workflow

Simply navigate to `https://portal2.uni-mannheim.de` and the extension handles everything:
- Portal2 → Clicks login button → CAS → Fills credentials → Submits → Authenticated!

You'll be logged in without any manual intervention!

## Security

### How credentials are stored

- Credentials are encrypted using **AES-GCM** (authenticated encryption)
- Encryption key is derived using **PBKDF2** with 100,000 iterations
- Each encryption uses a random Initialization Vector (IV)
- Data is stored only in your browser's local extension storage

### Security limitations

- The extension protects against casual inspection of stored data
- If an attacker has full access to your browser, they could potentially decrypt the credentials
- This is a limitation of all browser extensions - they cannot provide the same security as system-level credential managers

### Recommendations

- Do not use this extension on shared or public computers
- Consider using it only on your personal device
- Keep your browser and operating system updated
- Use strong passwords and enable 2FA if available

## Troubleshooting

### Extension doesn't auto-fill the form

1. Check that you've saved credentials (click the extension icon to verify)
2. Ensure you're on the correct URL: `https://cas.uni-mannheim.de/cas/login` or `https://portal2.uni-mannheim.de`
3. Check the browser console for error messages (F12 → Console tab)
4. Try clearing stored data and re-entering credentials

### Login button not clicked on Portal2

1. Verify you're not already logged in (extension skips auto-login if authenticated)
2. Check browser console for messages about login button detection
3. Ensure the page has fully loaded before the extension runs
4. Try manually clicking the login button once to see if credentials auto-fill on CAS page

### Page keeps reloading on Portal2

1. This was fixed in the latest version - ensure you've reloaded the extension
2. Check console for `[CAS Auto-Login] User is already logged in to portal2, skipping auto-login` message
3. If issue persists, try clearing browser cache and reloading the extension

### Login fails after auto-fill

1. Verify your credentials are correct (test by logging in manually)
2. Update your stored credentials if your password has changed
3. Try disabling auto-submit and submitting manually

### Extension icon doesn't appear

1. Ensure the extension is enabled in your browser's extensions page
2. Try reloading the extension
3. Check for any console errors during installation

## Development

### Project structure

```
unima-cas-autologin/
├── manifest.json              # Extension configuration
├── popup/
│   ├── popup.html            # Settings UI
│   ├── popup.js              # UI logic
│   └── popup.css             # Styling
├── content-scripts/
│   └── content-script.js     # Form detection and auto-fill
├── background/
│   └── background.js         # Service worker
├── lib/
│   ├── crypto.js             # Encryption utilities
│   └── storage.js            # Storage abstraction
└── icons/
    └── *.png                 # Extension icons
```

### Making changes

After making code changes:

1. Save your files
2. Go to your browser's extensions page
3. Click the refresh/reload button for this extension
4. Test your changes

## Privacy Policy

This extension:

- **Does NOT** send any data to external servers
- **Does NOT** track your usage or collect analytics
- **Does NOT** share your credentials with anyone
- **Stores** encrypted credentials locally in your browser only
- **Only runs** on `cas.uni-mannheim.de` and `portal2.uni-mannheim.de` pages

## License

MIT License - Feel free to use, modify, and distribute this extension.

## Disclaimer

This extension is not officially affiliated with the University of Mannheim. Use at your own risk. The developers are not responsible for any issues arising from the use of this extension.

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## Support

If you encounter any issues or have questions:

1. Check the Troubleshooting section above
2. Open an issue on GitHub
3. Review the browser console for error messages

---

Made for University of Mannheim students to simplify CAS authentication.
