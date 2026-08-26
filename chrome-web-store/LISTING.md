# HideTheAI — Chrome Web Store submission

## Store listing

**Name**

Hide AI Overviews & AI Sites | HideTheAI

**Summary**

Hide Google AI Overviews, block 1,100+ AI-related sites, and filter AI-labeled media—with no tracking.

**Category**

Functionality & UI

**Language**

English

**Detailed description**

Hide Google AI Overviews and clean up Google Search with HideTheAI. Choose Classic Web, append `-ai`, or keep normal Google while blocking AI sites and content farms.

By default, it adds `-ai` to ordinary Google searches to reduce AI Overviews. You can instead use Google's Classic Web results view or leave the search query unchanged.

HideTheAI can also:

- Hide enabled categories of AI-related sites from Google results.
- Filter more than 1,100 AI-related and generated-media sites across configurable categories.
- Hide AI-labeled images, music, and video on supported stock, media, and art websites.
- Apply native non-AI filters on supported websites when available.
- Hide custom domains that you add.

Every feature can be configured from the extension toolbar. Search rewriting, result hiding, and on-site filtering can be enabled or disabled independently.

HideTheAI has no advertising or analytics. Search queries, browsing activity, page content, settings, and custom domains are not sent to the developer. Page analysis happens locally in your browser. Chrome may sync extension preferences through your signed-in Google account.

HideTheAI is open source and is not affiliated with or endorsed by Google.

## URLs

- Homepage: https://hidetheai.com/
- Privacy policy: https://hidetheai.com/privacy.html
- Support: https://hidetheai.com/support
- Source: https://github.com/SkipTheSlop/HideTheAI

## Privacy practices

**Single purpose**

Reduce the amount of AI-generated and AI-promotional content users encounter by rewriting Google searches, hiding matching Google results, and filtering AI-labeled media on specifically supported websites.

**Storage permission justification**

The `storage` permission saves the user's search mode, enabled filter categories, on-site filtering preference, and custom blocked domains with Chrome Sync. These settings are not sent to the developer.

**Host permission justification**

Content scripts run only on the Google domains and stock, media, and art websites listed in the manifest. On Google, access is required to rewrite searches and hide result cards that match enabled categories or custom domains. On supported media websites, access is required to activate native non-AI filters or hide visibly AI-labeled assets. URLs, search queries, result links, labels, and visible text are processed locally and are not transmitted.

**Remote code**

No. All executable code and blocklists are included in the extension package.

**Reviewer notes about bundled rules and site controls**

The bundled blocklist contains some adult-oriented domain names because HideTheAI blocks those sites from Google results. The extension does not open, promote, contact, or display content from those domains.

When the user enables on-site asset filtering, HideTheAI may apply a supported site's visible non-AI filter or add that site's documented non-AI URL parameter. It only activates matching filter controls on the specifically listed asset sites and does not transmit page data.

**Data-use statement**

Select only:

- **Web history** — HideTheAI temporarily processes the current supported page URL and Google search query locally.
- **Website content** — HideTheAI temporarily processes result links, labels, and visible page text locally.

Leave all other data-type boxes unchecked. HideTheAI does not transmit this information to the developer or third parties, retain it after the page is processed, or use it for analytics. Preferences and custom domains are stored through `chrome.storage.sync`, which Chrome may sync through the user's Google account.

Select all three required certifications. HideTheAI does not sell or transfer user data, use it for purposes unrelated to its single purpose, or use it for creditworthiness or lending.

**Limited Use certification**

HideTheAI's use of information received from Chrome and Google APIs complies with the Chrome Web Store User Data Policy, including the Limited Use requirements.

## Distribution

- Visibility: Public
- Pricing: Free
- Regions: All regions
- In-app purchases: None

## Reviewer test instructions

No account or credentials are required.

1. Install the extension and pin HideTheAI to the Chrome toolbar.
2. Open the toolbar popup. Confirm that **Normal Google + `-ai`** is selected.
3. Search Google for `best studio monitors`. Confirm that the query becomes `best studio monitors -ai`.
4. In the popup, select **Classic Web**. Repeat a Google search and confirm the resulting URL contains `udm=14`.
5. Select **Normal Google**. Confirm that subsequent Google searches are no longer rewritten.
6. Leave **Enable search result hiding** on. Search Google for `ChatGPT`. Matching results from enabled categories should be hidden.
7. Turn **Enable search result hiding** off and repeat the search. Previously hidden results should be visible.
8. Turn result hiding back on, expand **Custom domains**, add `example.com`, and save. A Google result from that domain should be hidden.
9. Open a supported website such as Pixabay or Adobe Stock and perform a search. With on-site asset filtering enabled, HideTheAI applies the site's non-AI filter where supported and hides visibly AI-labeled assets.
10. Turn **On supported asset sites: hide AI assets** off to confirm on-site filtering stops.

## Required upload files

- Package: `HideTheAI-1.0.1-store.zip`
- Icon: `assets/icon-128.png`
- Screenshot: `assets/screenshot-search-modes.png`
- Screenshot: `assets/screenshot-result-filters.png`
- Small promotional tile: `assets/promo-440x280.png`
- Marquee promotional image: `assets/promo-1400x560.png`

## Final dashboard checklist

- Verify the developer account email and enable two-step verification.
- Verify ownership of `hidetheai.com` in the developer dashboard.
- Upload the Store package, not the website download package.
- Complete the Store Listing, Privacy, Distribution, and Test Instructions tabs using this document.
- Confirm the homepage and privacy-policy URLs are live before submission.
- Select **Submit for Review** and choose whether approval should publish automatically or wait for manual publishing.
- After the listing has established usage and ratings, nominate it for the Featured badge through Chrome Web Store One Stop Support.
