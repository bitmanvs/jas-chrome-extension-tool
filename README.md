# JAS (Chrome Extension)

## Install (load unpacked)

1. Clone or download this repository.
2. Open Chrome and go to `chrome://extensions`.
3. Toggle on "Developer mode" (top-right).
4. Click "Load unpacked" and select the project folder.
5. Confirm the "JAS" extension appears and is enabled.

## Use

1. Open any job application page.
2. Press the default hotkey `Ctrl+Shift+Z` (or click the JAS toolbar icon).
3. Files are saved to `C:/Users/<YourUser>/Downloads/JAS/<YYYY-MM-DD>/`.
   - The text file content is:
     ```
     <page title>
     <page url>
     ```

## Customize

- Options page: Right‑click the JAS icon → Options (or open `chrome://extensions`, click JAS → Details → Extension options).
  - Screenshot width/height
  - Save folder (relative to Downloads)
  - Custom hotkey handled by the content script
- Global command shortcut: set or change in `chrome://extensions/shortcuts` (entry: "JAS Tool").
