# HideTheAI

![HideTheAI icon](images/icon-128.png)

HideTheAI is a free, open-source Chrome extension that reduces AI Overviews,
filters known AI sites from Google results, and hides AI-labeled media on
supported stock and art sites.

[Website](https://hidetheai.com/) ·
[Features](FEATURES.md) · [Support](https://hidetheai.com/support) · [Privacy](privacy.html) ·
[Report an issue](https://github.com/SkipTheSlop/HideTheAI/issues) ·
[Security](SECURITY.md)

## Features

- Appends `-ai` to normal Google searches by default.
- Offers a Classic Web mode using Google's `udm=14` results view.
- Hides enabled categories and custom domains from Google result pages.
- Includes 1,100+ whole-domain rules for AI-related and generated-media sites.
- Filters AI-labeled assets on supported stock, media, and art sites.
- Stores preferences in Chrome Sync without sending them to HideTheAI.

See [FEATURES.md](FEATURES.md) for supported sites, categories, and detailed
behavior.

## Install

Install [HideTheAI from the Chrome Web Store](https://chromewebstore.google.com/detail/alnpocdjakpbhimfmgfeoojcafbbodmi).

To install the extension manually instead:

1. Download and extract the
   [current release ZIP](https://hidetheai.com/downloads/HideTheAI-1.0.1.zip),
   or clone the repository:

   ```sh
   git clone https://github.com/SkipTheSlop/HideTheAI.git
   ```

2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the extracted `HideTheAI-1.0.1` folder or the cloned repository folder.
6. Pin HideTheAI from Chrome's extensions menu for quick access to settings.

To update a manual installation, pull or download the latest source, then select
**Reload** on the HideTheAI card in `chrome://extensions`.

## Search modes

- **Normal Google + `-ai`** (default): keeps the standard results page and
  appends `-ai` once.
- **Classic Web**: adds `udm=14` for Google's plain Web results while preserving
  explicit tabs such as Images, News, Videos, and Shopping.
- **Normal Google**: leaves the query and search mode unchanged.

Result hiding and on-site asset filtering can be configured independently from
the extension settings. Custom blocked domains accept one domain per line.

## Permissions and privacy

HideTheAI requests:

- **Storage** to save settings and custom blocked domains with
  `chrome.storage.sync`.
- **Site access** on supported Google, stock-media, art, and asset sites so its
  content scripts can rewrite searches or hide matching page elements.

The extension contains no analytics or advertising code and does not transmit
browsing history, search queries, settings, or custom domains to HideTheAI.
Chrome may sync extension settings through the signed-in Google account. Review
the complete [privacy policy](privacy.html).

The public landing page loads fonts from Google Fonts. Site reports are sent to
the developer through Netlify Forms only when the user submits the form.

## Development

This is a dependency-free Manifest V3 extension with no build step. Load the
repository folder as an unpacked extension, edit the source files, then reload
the extension from `chrome://extensions`.

Main files:

- `manifest.json`: extension metadata, permissions, and supported hosts
- `settings.js`: filter categories and default settings
- `ai-image-blocklist.js`: vendored expanded AI-image domain list
- `content.js`: search rewriting and result filtering
- `options.html`, `options.css`, `options.js`: extension settings interface
- `index.html`, `landing.css`, `landing.js`: public landing page

See [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Reporting sites and bugs

Use the site-report form on the landing page for blocklist suggestions and
include supporting evidence. Use
[GitHub Issues](https://github.com/SkipTheSlop/HideTheAI/issues) for bugs and
feature requests.

Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

HideTheAI is available under the [MIT License](LICENSE).

Google and Chrome are trademarks of Google LLC. HideTheAI is an independent
project and is not affiliated with or endorsed by Google.
