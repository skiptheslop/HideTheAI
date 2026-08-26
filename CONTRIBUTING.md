# Contributing to HideTheAI

Contributions are welcome through
[issues](https://github.com/SkipTheSlop/HideTheAI/issues) and pull requests.

## Development setup

HideTheAI is a dependency-free Manifest V3 Chrome extension. There is no build
step.

1. Fork and clone the repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the repository folder.
5. After changing extension files, select **Reload** on the extension card.

## Pull requests

- Keep changes focused and explain the user-facing reason for them.
- Verify the affected search mode or supported site manually.
- Update `README.md`, `FEATURES.md`, and `privacy.html` when behavior,
  permissions, or data handling changes.
- Do not commit credentials, local environment files, browser profiles, or
  generated tooling output.

## Blocklist changes

For a domain addition, include public evidence showing why it belongs in the
selected category. Avoid adding individual pages when a narrowly scoped domain
or path rule is sufficient. Blocklist changes are reviewed manually.

## Release archive

After changing extension runtime files, update the version in `manifest.json`
when appropriate and run:

```sh
./scripts/build-release.sh
```

Commit the resulting versioned ZIP with the source changes. Keep the matching
version and download filename in `index.html`, `landing.js`, and `README.md`.

For a Chrome Web Store submission package with `manifest.json` at the ZIP root,
run:

```sh
./scripts/build-store-package.sh
```

Store listing copy, reviewer instructions, and image assets live in
`chrome-web-store/`.

## Security issues

Do not open a public issue for a vulnerability. Follow
[SECURITY.md](SECURITY.md) instead.
