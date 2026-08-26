(function () {
  const suffix = "-ai";
  const appendedQueryMarkerKey = "hideTheAiAppendedQuery";
  const defaultSettings = window.googleSearchFilterDefaults;
  const storageDefaults = {
    ...defaultSettings,
    searchMode: null,
    filterAssetsOnSites: null,
    enabledCategories: null,
    blocklistMigrationVersion: 0,
    useWebFilter: null,
    appendMinusAi: null
  };
  const filterCategoryEntries = Object.entries(defaultSettings.filterCategories || {});
  const categorySpecificDomains = new Set(
    filterCategoryEntries
      .filter(([key]) => key !== "expandedAiImageBlocklist")
      .flatMap(([, category]) => category.domains || [])
  );
  const expandedDomainsWithoutCategoryOverlaps = (
    defaultSettings.filterCategories?.expandedAiImageBlocklist?.domains || []
  ).filter((domain) => !categorySpecificDomains.has(domain));
  const blockedDomainSetCache = new WeakMap();
  const googleSearchHosts = new Set([
    "google.com",
    "www.google.com",
    "google.ca",
    "www.google.ca",
    "google.co.uk",
    "www.google.co.uk",
    "google.com.au",
    "www.google.com.au",
    "google.co.nz",
    "www.google.co.nz",
    "google.co.in",
    "www.google.co.in",
    "google.co.jp",
    "www.google.co.jp",
    "google.de",
    "www.google.de",
    "google.fr",
    "www.google.fr",
    "google.es",
    "www.google.es",
    "google.it",
    "www.google.it",
    "google.nl",
    "www.google.nl",
    "google.ie",
    "www.google.ie",
    "google.at",
    "www.google.at",
    "google.be",
    "www.google.be",
    "google.ch",
    "www.google.ch",
    "google.cz",
    "www.google.cz",
    "google.dk",
    "www.google.dk",
    "google.fi",
    "www.google.fi",
    "google.no",
    "www.google.no",
    "google.pl",
    "www.google.pl",
    "google.pt",
    "www.google.pt",
    "google.se",
    "www.google.se",
    "google.com.br",
    "www.google.com.br",
    "google.com.mx",
    "www.google.com.mx"
  ]);
  let settings = { ...defaultSettings };
  let settingsLoaded = false;
  let blocklistObserver;
  let assetObserver;
  let blocklistRefreshScheduled = false;
  let assetRefreshScheduled = false;
  let lastObservedUrl = window.location.href;

  function isGoogleHost() {
    return googleSearchHosts.has(window.location.hostname.toLowerCase());
  }

  function isGoogleSearchPage() {
    return isGoogleHost() && window.location.pathname === "/search";
  }

  function isPixabayHost() {
    return /(^|\.)pixabay\.com$/i.test(window.location.hostname);
  }

  function isChosicHost() {
    return /(^|\.)chosic\.com$/i.test(window.location.hostname);
  }

  function isFmaHost() {
    return /(^|\.)freemusicarchive\.org$/i.test(window.location.hostname);
  }

  function isArtStationHost() {
    return /(^|\.)artstation\.com$/i.test(window.location.hostname);
  }

  function isDeviantArtHost() {
    return /(^|\.)deviantart\.com$/i.test(window.location.hostname);
  }

  function isAdobeStockHost() {
    return /(^|\.)stock\.adobe\.com$/i.test(window.location.hostname);
  }

  function isFreepikHost() {
    return /(^|\.)freepik\.com$/i.test(window.location.hostname);
  }

  function isMotionElementsHost() {
    return /(^|\.)motionelements\.com$/i.test(window.location.hostname);
  }

  function isBehanceHost() {
    return /(^|\.)behance\.net$/i.test(window.location.hostname);
  }

  function isDribbbleHost() {
    return /(^|\.)dribbble\.com$/i.test(window.location.hostname);
  }

  function isNewgroundsHost() {
    return /(^|\.)newgrounds\.com$/i.test(window.location.hostname);
  }

  function isSupportedAssetHost() {
    return (
      isPixabayHost() ||
      isChosicHost() ||
      isFmaHost() ||
      isArtStationHost() ||
      isDeviantArtHost() ||
      isAdobeStockHost() ||
      isFreepikHost() ||
      isMotionElementsHost() ||
      isBehanceHost() ||
      isDribbbleHost() ||
      isNewgroundsHost()
    );
  }

  function resolveSearchMode(rawSettings) {
    if (rawSettings.searchMode) {
      return rawSettings.searchMode;
    }

    if (rawSettings.useWebFilter === null && rawSettings.appendMinusAi === null) {
      return defaultSettings.searchMode;
    }

    // Migrate older saved settings without changing the user's effective mode.
    if (rawSettings.useWebFilter) {
      return "web";
    }

    if (rawSettings.appendMinusAi) {
      return "normal-minus-ai";
    }

    return "normal";
  }

  function hasSuffixTerm(query) {
    return query
      .trim()
      .split(/\s+/)
      .some((term) => term.toLowerCase() === suffix);
  }

  function withSuffix(query) {
    const trimmed = query.trim();

    if (!trimmed || hasSuffixTerm(trimmed)) {
      return query;
    }

    return `${trimmed} ${suffix}`;
  }

  function withoutTrailingSuffix(query) {
    const terms = query.trim().split(/\s+/);

    if (terms.at(-1)?.toLowerCase() !== suffix) {
      return query;
    }

    return terms.slice(0, -1).join(" ");
  }

  function getMarkedAppendedQuery() {
    try {
      return window.sessionStorage.getItem(appendedQueryMarkerKey) || "";
    } catch {
      return "";
    }
  }

  function markAppendedQuery(query) {
    try {
      window.sessionStorage.setItem(appendedQueryMarkerKey, query);
    } catch {
      // Search rewriting still works when session storage is unavailable.
    }
  }

  function clearMarkedAppendedQuery() {
    try {
      window.sessionStorage.removeItem(appendedQueryMarkerKey);
    } catch {
      // Nothing to clear when session storage is unavailable.
    }
  }

  function normalizeDomain(value) {
    return value
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .split("?")[0]
      .split("#")[0];
  }

  function unique(values) {
    return [...new Set(values.filter(Boolean))];
  }

  function migrateBlockedSites(blockedSites) {
    const normalizedSites = (blockedSites || []).map(normalizeDomain).filter(Boolean).sort();
    const legacySiteSets = defaultSettings.legacyBlockedSiteSets || [
      defaultSettings.legacyBlockedSites || []
    ];

    if (
      !settings.blocklistMigrationVersion &&
      legacySiteSets.some((legacySites) => {
        const normalizedLegacySites = legacySites.map(normalizeDomain).sort();
        return (
          normalizedSites.length === normalizedLegacySites.length &&
          normalizedSites.every((site, index) => site === normalizedLegacySites[index])
        );
      })
    ) {
      return [];
    }

    return normalizedSites;
  }

  function getEnabledCategories() {
    return {
      ...defaultSettings.enabledCategories,
      ...(settings.enabledCategories || {})
    };
  }

  function getEnabledCategoryConfigs() {
    const enabledCategories = getEnabledCategories();

    return filterCategoryEntries
      .filter(([key]) => enabledCategories[key])
      .map(([key, category]) => (
        key === "expandedAiImageBlocklist"
          ? {
              ...category,
              domains: expandedDomainsWithoutCategoryOverlaps
            }
          : category
      ));
  }

  function getCustomBlockedDomains() {
    return unique(migrateBlockedSites(settings.blockedSites).map(normalizeDomain));
  }

  function getBlockedDomainSet(blockedDomains) {
    if (!Array.isArray(blockedDomains)) {
      return new Set();
    }

    let domainSet = blockedDomainSetCache.get(blockedDomains);
    if (!domainSet) {
      domainSet = new Set(blockedDomains.map(normalizeDomain).filter(Boolean));
      blockedDomainSetCache.set(blockedDomains, domainSet);
    }
    return domainSet;
  }

  function isBlockedHostname(hostname, blockedDomains) {
    const domainSet = getBlockedDomainSet(blockedDomains);
    let candidate = normalizeDomain(hostname);

    while (candidate) {
      if (domainSet.has(candidate)) {
        return true;
      }

      const dotIndex = candidate.indexOf(".");
      if (dotIndex === -1) {
        break;
      }
      candidate = candidate.slice(dotIndex + 1);
    }

    return false;
  }

  function regexMatches(value, pattern) {
    if (!value || !pattern) {
      return false;
    }

    try {
      return new RegExp(pattern, "i").test(value);
    } catch {
      return false;
    }
  }

  function patternListMatches(value, patterns) {
    return (patterns || []).some((pattern) => regexMatches(value, pattern));
  }

  function simpleTextMatches(value, pattern) {
    return value.toLowerCase().includes(String(pattern).toLowerCase());
  }

  function getResultText(container, link) {
    return `${container?.innerText || ""}\n${link.textContent || ""}`.trim();
  }

  function getResultUrl(link) {
    const url = new URL(link.href);

    if (
      googleSearchHosts.has(url.hostname.toLowerCase()) &&
      (url.pathname === "/url" || url.pathname === "/aclk")
    ) {
      const redirectTarget =
        url.searchParams.get("adurl") ||
        url.searchParams.get("url") ||
        url.searchParams.get("q");

      if (redirectTarget && /^https?:\/\//i.test(redirectTarget)) {
        return new URL(redirectTarget);
      }
    }

    return url;
  }

  function getRuleMatchReason(url, resultText) {
    const category = getEnabledCategoryConfigs().find((categoryConfig) => {
      const matchesCategoryHost = isBlockedHostname(
        url.hostname,
        categoryConfig.domains || []
      );

      if (matchesCategoryHost) {
        const pathPatterns = categoryConfig.pathPatterns || [];

        if (!pathPatterns.length || patternListMatches(url.pathname, pathPatterns)) {
          return true;
        }

        if (patternListMatches(resultText, categoryConfig.textPatterns)) {
          return true;
        }
      }

      return (categoryConfig.hostRules || []).some((rule) => {
        if (!isBlockedHostname(url.hostname, [rule.domain])) {
          return false;
        }

        const hasPathRules = Boolean(rule.pathPatterns?.length);
        const hasUrlRules = Boolean(rule.urlPatterns?.length);
        const hasTextRules = Boolean(rule.textPatterns?.length);
        const matchesPath = hasPathRules && rule.pathPatterns.some((pattern) => (
          simpleTextMatches(url.pathname, pattern) || regexMatches(url.pathname, pattern)
        ));
        const matchesUrl = hasUrlRules && rule.urlPatterns.some((pattern) => (
          simpleTextMatches(url.href, pattern) || regexMatches(url.href, pattern)
        ));
        const matchesText = hasTextRules && patternListMatches(resultText, rule.textPatterns);

        if (hasPathRules && (hasUrlRules || hasTextRules)) {
          return matchesPath && (matchesUrl || matchesText);
        }

        return matchesPath || matchesUrl || matchesText;
      });
    });

    return category ? category.label : "";
  }

  function applyQuerySettings(query) {
    if (settings.searchMode === "normal-minus-ai") {
      const nextQuery = withSuffix(query);

      if (nextQuery !== query) {
        markAppendedQuery(nextQuery);
      }

      return nextQuery;
    }

    const markedQuery = getMarkedAppendedQuery();
    if (markedQuery && query.trim() === markedQuery.trim()) {
      clearMarkedAppendedQuery();
      return withoutTrailingSuffix(query);
    }

    if (markedQuery) {
      clearMarkedAppendedQuery();
    }

    return query;
  }

  function hasExplicitSearchVertical(url) {
    const udm = url.searchParams.get("udm");
    return Boolean((udm && udm !== "14") || url.searchParams.has("tbm"));
  }

  function updateSearchUrl() {
    if (!settingsLoaded || !isGoogleHost()) {
      return;
    }

    const url = new URL(window.location.href);

    if (url.pathname !== "/search" || !url.searchParams.has("q")) {
      return;
    }

    const currentQuery = url.searchParams.get("q") || "";
    const nextQuery = applyQuerySettings(currentQuery);
    let shouldRedirect = false;

    if (nextQuery !== currentQuery) {
      url.searchParams.set("q", nextQuery);
      shouldRedirect = true;
    }

    if (settings.searchMode === "web") {
      if (hasExplicitSearchVertical(url)) {
        if (url.searchParams.get("udm") === "14") {
          url.searchParams.delete("udm");
          shouldRedirect = true;
        }
      } else if (url.searchParams.get("udm") !== "14") {
        url.searchParams.set("udm", "14");
        shouldRedirect = true;
      }
    }

    if (settings.searchMode !== "web" && url.searchParams.get("udm") === "14") {
      url.searchParams.delete("udm");
      shouldRedirect = true;
    }

    if (shouldRedirect) {
      window.location.replace(url.toString());
    }
  }

  function getContainerDestinationHosts(container) {
    const hosts = new Set();

    container.querySelectorAll('a[href^="http"]').forEach((candidateLink) => {
      try {
        const resultUrl = getResultUrl(candidateLink);
        if (!googleSearchHosts.has(resultUrl.hostname.toLowerCase())) {
          hosts.add(resultUrl.hostname.toLowerCase());
        }
      } catch {
        // Ignore malformed or transient result links.
      }
    });

    return hosts;
  }

  function isAggregateResultContainer(container) {
    return getContainerDestinationHosts(container).size > 1;
  }

  function findResultContainer(link) {
    const candidates = [
      link.closest("[data-sokoban-container]"),
      link.closest(".g"),
      link.closest("div[data-hveid]"),
      link.closest(".MjjYud"),
      link.closest("li")
    ].filter((candidate, index, all) => candidate && all.indexOf(candidate) === index);

    const resultContainer = candidates.find(
      (candidate) => !isAggregateResultContainer(candidate)
    );

    return resultContainer || link;
  }

  function findAssetContainer(element) {
    return (
      element.closest("article") ||
      element.closest("li") ||
      element.closest(".item") ||
      element.closest(".track-info") ||
      element.closest(".play-item") ||
      element.closest(".search-result") ||
      element.closest(".gallery-item") ||
      element.closest(".grid-item") ||
      element.closest(".masonry-item") ||
      element.closest(".shot-thumbnail-container") ||
      element.closest(".work") ||
      element.closest("[data-project-id]") ||
      element.closest("[data-deviationid]")
    );
  }

  function isElementVisible(element) {
    if (
      !element ||
      element.hasAttribute("disabled") ||
      element.getAttribute("aria-disabled") === "true"
    ) {
      return false;
    }

    const style = window.getComputedStyle(element);
    const bounds = element.getBoundingClientRect();
    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      bounds.width > 0 &&
      bounds.height > 0
    );
  }

  function normalizeControlText(element) {
    return (element.innerText || element.textContent || "").replace(/\s+/g, " ").trim();
  }

  function findClickableByText(patterns) {
    const candidates = document.querySelectorAll(
      "label, button, [role='button'], [role='menuitem'], [role='option']"
    );

    return [...candidates].find((element) => (
      isElementVisible(element) &&
      patternListMatches(normalizeControlText(element), patterns)
    ));
  }

  function getAiMediaPatterns() {
    return [
      "\\bAI generated\\b",
      "\\bAI-generated\\b",
      "\\bAI generated\\?\\s*Yes\\b",
      "\\bCreatedWithAI\\b",
      "\\bCreated\\s+with\\s+AI\\b",
      "\\bCreated\\s+using\\s+AI\\s+tools\\b",
      "\\bcreated\\s+with\\s+AI\\b",
      "\\bgenerated\\s+by\\s+AI\\b",
      "\\bAI music\\b",
      "\\bAI image(s)?\\b",
      "\\bAI video(s)?\\b",
      "\\bAI art\\b",
      "\\bAI artwork\\b"
    ];
  }

  function getAiControlPatterns() {
    return [
      "\\bExclude\\s+AI-generated\\b",
      "\\bExclude\\s+Generative\\s+AI\\b",
      "\\bExclude\\s+AI\\b",
      "\\bHide\\s+AI\\b",
      "\\bHide\\s+AI-generated\\b",
      "\\bNo\\s+AI\\b",
      "\\bHuman-made\\b",
      "\\bContributor-captured\\b",
      "\\bOnly\\s+contributor-captured\\b",
      "\\bSuppress\\s+AI\\b"
    ];
  }

  function shouldFilterAssetsOnSites() {
    return settingsLoaded && Boolean(settings.filterAssetsOnSites);
  }

  function ensurePixabayAuthenticOnly() {
    if (!shouldFilterAssetsOnSites() || !isPixabayHost()) {
      return;
    }

    const url = new URL(window.location.href);
    const isSearchPage = /^\/(music|images|videos)\/search\//.test(url.pathname);

    if (!isSearchPage || url.searchParams.get("content_type") === "authentic") {
      return;
    }

    url.searchParams.set("content_type", "authentic");
    window.location.replace(url.toString());
  }

  function ensureAdobeStockNonAi() {
    if (!shouldFilterAssetsOnSites() || !isAdobeStockHost()) {
      return;
    }

    const url = new URL(window.location.href);
    const hasSearchContext = url.pathname.includes("/search") || url.searchParams.has("k");
    const currentFilter = url.searchParams.get("filters[gentech]");

    if (!hasSearchContext || currentFilter === "false" || currentFilter === "exclude") {
      return;
    }

    url.searchParams.set("filters[gentech]", "false");
    window.location.replace(url.toString());
  }

  function clickIfInactive(element) {
    if (!isElementVisible(element)) {
      return false;
    }

    const input = element.matches("input") ? element : element.querySelector("input");

    if (input && "checked" in input) {
      if (!input.checked) {
        element.click();
        return true;
      }

      return false;
    }

    const ariaChecked = element.getAttribute("aria-checked");
    const ariaPressed = element.getAttribute("aria-pressed");

    if (ariaChecked === "false" || ariaPressed === "false") {
      element.click();
      return true;
    }

    return false;
  }

  function activateArtStationAiFilter() {
    if (!shouldFilterAssetsOnSites() || !isArtStationHost()) {
      return;
    }

    const hideAiPatterns = [
      "\\bHide\\s+Projects\\s+Created\\s+With\\s+AI\\b",
      "\\bHide\\s+projects\\s+created\\s+with\\s+AI\\b",
      "\\bHide\\s+products\\s+created\\s+with\\s+AI\\b"
    ];

    const visibleControl = findClickableByText(hideAiPatterns);

    if (visibleControl && clickIfInactive(visibleControl)) {
      return;
    }

    const allMediaControl = findClickableByText(["\\bAll\\s+Media\\b"]);

    if (allMediaControl && !allMediaControl.dataset.googleSearchFiltersOpened) {
      allMediaControl.dataset.googleSearchFiltersOpened = "true";
      allMediaControl.click();
      window.setTimeout(() => {
        const nestedControl = findClickableByText(hideAiPatterns);
        clickIfInactive(nestedControl);
      }, 250);
    }
  }

  function activateDeviantArtSuppressAi() {
    if (!shouldFilterAssetsOnSites() || !isDeviantArtHost()) {
      return;
    }

    const suppressAiControl = findClickableByText(["\\bSuppress\\s+AI\\b"]);
    clickIfInactive(suppressAiControl);
  }

  function activateGenericAiExclusionControls() {
    if (
      !shouldFilterAssetsOnSites() ||
      !(
        isFreepikHost() ||
        isMotionElementsHost() ||
        isBehanceHost() ||
        isDribbbleHost() ||
        isNewgroundsHost()
      )
    ) {
      return;
    }

    const aiExclusionControl = findClickableByText(getAiControlPatterns());
    clickIfInactive(aiExclusionControl);
  }

  function activateNativeAssetFilters() {
    activateArtStationAiFilter();
    activateDeviantArtSuppressAi();
    activateGenericAiExclusionControls();
  }

  function hideAiAssetElements() {
    if (!shouldFilterAssetsOnSites() || isGoogleHost()) {
      return;
    }

    if (!isSupportedAssetHost()) {
      return;
    }

    const patterns = getAiMediaPatterns();
    const candidates = document.querySelectorAll(
      [
        "article",
        "li",
        ".item",
        ".track-info",
        ".play-item",
        ".search-result",
        ".gallery-item",
        ".grid-item",
        ".masonry-item",
        ".shot-thumbnail-container",
        ".work",
        "[data-project-id]",
        "[data-deviationid]"
      ].join(", ")
    );

    candidates.forEach((element) => {
      const text = element.innerText || "";

      if (!patternListMatches(text, patterns)) {
        return;
      }

      const assetContainer = findAssetContainer(element);

      if (assetContainer) {
        assetContainer.hidden = true;
        assetContainer.dataset.googleSearchFiltersAssetBlocked = "ai-media";
      }
    });
  }

  function restoreAiAssetElements() {
    document.querySelectorAll("[data-google-search-filters-asset-blocked]").forEach((element) => {
      element.hidden = false;
      delete element.dataset.googleSearchFiltersAssetBlocked;
    });
  }

  function refreshAiAssetElements() {
    restoreAiAssetElements();
    hideAiAssetElements();
  }

  function hideBlockedResults() {
    if (!settingsLoaded || !isGoogleSearchPage() || !settings.blockListedSites) {
      return;
    }

    const customBlockedDomains = getCustomBlockedDomains();
    const hasCategoryRules = getEnabledCategoryConfigs().length > 0;

    if (!customBlockedDomains.length && !hasCategoryRules) {
      return;
    }

    document.querySelectorAll('a[href^="http"]').forEach((link) => {
      let url;

      try {
        url = getResultUrl(link);
      } catch {
        return;
      }

      const resultContainer = findResultContainer(link);
      const resultText = getResultText(resultContainer, link);
      const isCustomDomainBlocked = isBlockedHostname(url.hostname, customBlockedDomains);
      const categoryMatchReason = getRuleMatchReason(url, resultText);

      if (resultContainer && (isCustomDomainBlocked || categoryMatchReason)) {
        resultContainer.hidden = true;
        resultContainer.dataset.googleSearchFiltersBlocked = categoryMatchReason || url.hostname;
      }
    });
  }

  function restoreBlockedResults() {
    document.querySelectorAll("[data-google-search-filters-blocked]").forEach((element) => {
      element.hidden = false;
      delete element.dataset.googleSearchFiltersBlocked;
    });
  }

  function refreshBlockedResults() {
    restoreBlockedResults();
    hideBlockedResults();
  }

  function scheduleBlockedResultsRefresh() {
    if (blocklistRefreshScheduled) {
      return;
    }

    blocklistRefreshScheduled = true;
    window.setTimeout(() => {
      blocklistRefreshScheduled = false;

      if (window.location.href !== lastObservedUrl) {
        lastObservedUrl = window.location.href;
        updateSearchUrl();
      }

      hideBlockedResults();
    }, 80);
  }

  function observeSearchResults() {
    if (blocklistObserver || !document.body || !isGoogleHost()) {
      return;
    }

    blocklistObserver = new MutationObserver(scheduleBlockedResultsRefresh);

    blocklistObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  function observeAssetResults() {
    if (assetObserver || !document.body || isGoogleHost()) {
      return;
    }

    assetObserver = new MutationObserver(() => {
      if (assetRefreshScheduled) {
        return;
      }

      assetRefreshScheduled = true;
      window.setTimeout(() => {
        assetRefreshScheduled = false;
        activateNativeAssetFilters();
        hideAiAssetElements();
      }, 80);
    });

    assetObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  function upsertHiddenInput(form, name, value) {
    let input = form.querySelector(`input[name="${name}"]`);

    if (!input) {
      input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      form.appendChild(input);
    }

    input.value = value;
  }

  function removeInput(form, name, value) {
    form.querySelectorAll(`input[name="${name}"]`).forEach((input) => {
      if (value === undefined || input.value === value) {
        input.remove();
      }
    });
  }

  function updateForm(form) {
    if (!isGoogleHost()) {
      return;
    }

    const queryInput = form.querySelector('textarea[name="q"], input[name="q"]');

    if (queryInput && typeof queryInput.value === "string") {
      queryInput.value = applyQuerySettings(queryInput.value);
    }

    const currentUrl = new URL(window.location.href);
    const hasSearchVertical = hasExplicitSearchVertical(currentUrl);

    if (settings.searchMode === "web" && !hasSearchVertical) {
      upsertHiddenInput(form, "udm", "14");
    } else {
      removeInput(form, "udm", "14");
    }
  }

  function attachFormHandlers() {
    document.addEventListener(
      "submit",
      (event) => {
        if (event.target instanceof HTMLFormElement) {
          updateForm(event.target);
        }
      },
      true
    );
  }

  function loadSettings(callback) {
    if (!chrome.storage || !chrome.storage.sync) {
      settingsLoaded = true;
      callback();
      return;
    }

    chrome.storage.sync.get(storageDefaults, (storedSettings) => {
      if (chrome.runtime.lastError) {
        settings = { ...defaultSettings };
        settingsLoaded = true;
        callback();
        return;
      }

      settings = {
        ...defaultSettings,
        ...storedSettings,
        filterAssetsOnSites: storedSettings.filterAssetsOnSites ?? defaultSettings.filterAssetsOnSites,
        searchMode: resolveSearchMode(storedSettings)
      };
      settingsLoaded = true;

      if (!storedSettings.blocklistMigrationVersion) {
        const migratedBlockedSites = migrateBlockedSites(settings.blockedSites);
        settings.blockedSites = migratedBlockedSites;
        settings.blocklistMigrationVersion = defaultSettings.blocklistMigrationVersion;
        chrome.storage.sync.set({
          blockedSites: migratedBlockedSites,
          blocklistMigrationVersion: defaultSettings.blocklistMigrationVersion
        });
      }

      callback();
      refreshBlockedResults();
      activateNativeAssetFilters();
      refreshAiAssetElements();
    });
  }

  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "sync") {
        return;
      }

      settings = Object.keys(storageDefaults).reduce(
        (nextSettings, key) => ({
          ...nextSettings,
          [key]: changes[key] ? changes[key].newValue : settings[key]
        }),
        { ...settings }
      );
      settings.searchMode = resolveSearchMode(settings);
      updateSearchUrl();
      ensurePixabayAuthenticOnly();
      ensureAdobeStockNonAi();
      refreshBlockedResults();
      activateNativeAssetFilters();
      refreshAiAssetElements();
    });
  }

  loadSettings(() => {
    updateSearchUrl();
    ensurePixabayAuthenticOnly();
    ensureAdobeStockNonAi();
    activateNativeAssetFilters();
  });

  if (isGoogleHost()) {
    window.addEventListener("popstate", updateSearchUrl);
    window.addEventListener("hashchange", updateSearchUrl);
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      () => {
        attachFormHandlers();
        observeSearchResults();
        observeAssetResults();
        hideBlockedResults();
        activateNativeAssetFilters();
        hideAiAssetElements();
      },
      { once: true }
    );
  } else {
    attachFormHandlers();
    observeSearchResults();
    observeAssetResults();
    hideBlockedResults();
    activateNativeAssetFilters();
    hideAiAssetElements();
  }
})();
