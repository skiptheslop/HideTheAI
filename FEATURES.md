# Features

HideTheAI is a small Chrome extension for reducing AI-related noise
in Google Search.

## Search Modes

The extension has three search modes. Normal Google + `-ai` is enabled by default.

- **Normal Google + `-ai`**: keeps Google's normal results page and appends
  `-ai` to the search query. This can preserve more standard Google modules
  while trying to suppress AI Overviews.
- **Classic Web**: adds `udm=14` to Google search URLs so results open in
  Google's classic Web results view. This is the most reliable mode for avoiding
  AI Overviews and expanded result modules. Explicit tabs such as Images, News,
  Videos, and Shopping remain available and keep their own search mode.
- **Normal Google**: leaves the search mode and query untouched. The AI site
  blocklist can still hide matching result cards.

Search rewriting and result hiding support `google.com` plus common regional
Google domains in Canada, the UK, Australia, New Zealand, India, Japan, Europe,
Brazil, and Mexico.

## Result Hiding, Blocklist, And Filter Categories

Enabled by default.

Result hiding is the master switch for hiding Google result cards. When enabled,
the extension hides results whose links or snippets match enabled filter
categories or custom domains. When disabled, category filters and custom domains
do not hide results.

Subdomains are matched automatically, so blocking `example.com` also blocks
`blog.example.com`.

The default filter categories are:

- **AI tools and companies**: general AI products, model companies, and AI tool
  directories.
- **AI slop generators**: generated image, music, video, and low-effort AI
  media sites.
- **Expanded AI image blocklist**: part of more than 1,100 whole-domain rules
  covering AI-related and generated-media sites.
- **AI-generated articles**: curated sites that publish AI-generated articles
  or operate as AI content mills.
- **Artist replacement tools**: tools and companies that replace human artists,
  writers, producers and creatives.
- **OpenAI pages**: optional filtering for OpenAI blogs, announcements, product
  pages, and articles.
- **In Google results: stock-site AI media**: Google result cards pointing to
  AI-generated media on stock, asset, royalty-free, or art sites when visible AI
  markers are present.

### Expanded AI Image Blocklist

Enabled by default as its own category, so it can be switched off independently
of the smaller built-in categories.

The list is vendored in `ai-image-blocklist.js` and contains only whole-domain
rules. Path-specific rules are excluded because treating them as whole-domain
rules could incorrectly block multipurpose sites. The extension uses the list
locally and does not contact a remote list at runtime.

The initial AI-generated article blocklist contains:

- `celebritiesdeaths.com`
- `dailytimeupdate.com`
- `getintoknowledge.com`
- `globalvillagespace.com`
- `ibusinessday.com`
- `irelandtopnews.com`
- `scoopearth.com`

Sites are included only when reporting identifies the site as publishing mostly
or entirely AI-generated articles with little human oversight.

Included domains and examples include:

- `openai.com`
- `chatgpt.com`
- `anthropic.com`
- `claude.ai`
- `copy.ai`
- `jasper.ai`
- `perplexity.ai`
- `midjourney.com`
- `huggingface.co`
- `toolify.ai`
- `futurepedia.io`
- `theresanaiforthat.com`
- `suno.com`
- `udio.com`
- `klingai.com`
- `higgsfield.ai`
- `landr.com`
- `ariamastering.com`

## In Google Results: Stock-Site AI Media

Enabled by default through the stock-site AI media category.

The extension hides AI-generated images, videos, and music from Google results
for stock, royalty-free, and asset/content sites when the result contains
reliable AI markers. The first implementation uses patterns proven in the
`pixabay-music-downloader` project:

- Pixabay AI catalog URLs such as `content_type=ai`.
- Pixabay result/detail text such as `AI generated` or `AI-generated`.
- Free Music Archive metadata text such as `AI generated? Yes`.

The filter is intentionally scoped to matching stock-site hosts and visible AI
markers so normal stock-site results are not hidden just because they come from
Pixabay or a similar library.

## On Supported Asset Sites: Hide AI Assets

Enabled by default.

The extension also runs directly on supported stock, royalty-free, asset, and
art sites. This is separate from Google result hiding.

Supported behavior:

- **Pixabay**: when visiting music, image, or video search pages, the extension
  forces `content_type=authentic`. If a Pixabay URL has `content_type=ai`, it is
  replaced with `content_type=authentic`.
- **Adobe Stock**: when visiting search pages, the extension adds the
  `filters[gentech]=false` non-AI filter when possible.
- **Pixabay, Chosic, and Free Music Archive**: visible asset rows/cards with
  reliable AI markers such as `AI generated`, `AI-generated`, or
  `AI generated? Yes` are hidden.
- **ArtStation**: when the native `Hide Projects Created With AI` or
  `Hide products created with AI` control is visible, the extension tries to
  enable it. It also hides visible project cards labeled with markers such as
  `CreatedWithAI` or `Created with AI`.
- **DeviantArt**: when the native `Suppress AI` control is visible, the
  extension tries to enable it. It also hides visible deviations labeled with
  markers such as `Created using AI tools`.
- **Freepik and MotionElements**: when visible AI-exclusion controls are
  available, the extension tries to enable them. It also hides visibly
  AI-labeled asset cards.
- **Behance, Dribbble, and Newgrounds**: conservative fallback support hides
  only cards/items with visible AI labels such as `AI-generated`,
  `AI art`, or `Created with AI`.

The on-site filter is conservative on sites without a known authentic-only URL
parameter. For those sites, it uses native controls when visible and hides only
visibly AI-labeled items instead of rewriting broad search or category pages.

## Options Page

The extension includes a toolbar popup and an options page available from
`chrome://extensions`.

From the popup/options page, you can:

- Choose the search mode.
- Enable or disable on-site asset filtering.
- Enable or disable result hiding.
- Enable or disable curated filter categories when result hiding is on.
- Add or remove custom domains that apply when result hiding is on.
- Clear custom domains without changing category choices.

The popup also links to the landing page's site-submission form.

Settings are saved with `chrome.storage.sync`, so Chrome can sync them across
browser profiles where extension sync is enabled. HideTheAI does not receive
those settings or collect browsing history, searches, or analytics.

## Site Submission Flow

Implemented as a static form on the landing page.

The popup links directly to that form, where users can draft submissions for AI
slop sites, AI promotion sites, AI-generated blogs, generated media pages, and
similar domains.

The form does not send data until the user selects **Submit for review**. It
then sends the submitted domain or URL, category, and explanation to Netlify
Forms for delivery to the developer.

## Planned / Not Yet Implemented

### Hosted Review Queue

Not yet implemented.

Submitted sites are reviewed manually and can be added to built-in categories
in future extension releases. A future moderation workflow may add duplicate
detection, review state, and a published curated blocklist feed.
