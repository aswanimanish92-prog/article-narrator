# Project: Article Reader Chrome Extension

## Objective
Build a Chrome Extension using Manifest V3 that extracts the main article text from the active browser tab and reads it aloud using Chrome's native `chrome.tts` API.

## Core Requirements
1. **Manifest V3:** The extension must be fully compliant with Manifest V3 standards.
2. **Content Extraction (Content Script):** Write logic to extract the main readable body text of the current page. Try to filter out navigation menus, footers, and sidebars so it only reads the actual article. 
3. **Text-to-Speech (Background Service Worker):** Use the built-in, free `chrome.tts` API. Do not use any external paid APIs.
4. **Popup UI:** Create a modern, minimalist HTML/CSS popup interface containing:
   - A "Read Article" button.
   - A "Pause/Resume" toggle.
   - A "Stop" button.
   - A dropdown menu to let the user select their preferred voice.

## Workflow Execution
Please generate all necessary files (`manifest.json`, `popup.html`, `popup.js`, `content.js`, `background.js`, and any CSS) right now in this directory.