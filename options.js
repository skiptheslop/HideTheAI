const defaultSettings = window.googleSearchFilterDefaults;
const settingsForm = document.querySelector("#settings-form");
const storageDefaults = {
  ...defaultSettings,
  searchMode: null,
  useWebFilter: null,
  appendMinusAi: null,
  blocklistMigrationVersion: 0
};

const searchModeInputs = [...document.querySelectorAll('input[name="search-mode"]')];
const filterAssetsOnSitesInput = document.querySelector("#filter-assets-on-sites");
const blockListedSitesInput = document.querySelector("#block-listed-sites");
const resultHidingSettings = document.querySelector("#result-hiding-settings");
const filterCategoriesContainer = document.querySelector("#filter-categories");
const blockedSitesInput = document.querySelector("#blocked-sites");
const blockedSitesCount = document.querySelector("#blocked-sites-count");
const saveBlocklistButton = document.querySelector("#save-blocklist");
const resetBlocklistButton = document.querySelector("#reset-blocklist");
const status = document.querySelector("#status");
let statusTimer;
let settingsLoaded = false;

settingsForm.inert = true;
settingsForm.setAttribute("aria-busy", "true");
status.hidden = true;

function resolveSearchMode(settings) {
  if (settings.searchMode) {
    return settings.searchMode;
  }

  if (settings.useWebFilter === null && settings.appendMinusAi === null) {
    return defaultSettings.searchMode;
  }

  if (settings.useWebFilter) {
    return "web";
  }

  if (settings.appendMinusAi) {
    return "normal-minus-ai";
  }

  return "normal";
}

function showStatus(message, { isError = false, persist = isError } = {}) {
  window.clearTimeout(statusTimer);
  status.textContent = message;
  status.hidden = false;
  status.dataset.tone = isError ? "error" : "success";
  status.setAttribute("role", isError ? "alert" : "status");
  status.setAttribute("aria-live", isError ? "assertive" : "polite");

  if (!persist) {
    statusTimer = window.setTimeout(() => {
      status.textContent = "";
      status.hidden = true;
    }, 2200);
  }
}

function applySettings(settings) {
  const searchMode = resolveSearchMode(settings);
  const selectedMode = searchModeInputs.find((input) => input.value === searchMode);

  if (selectedMode) {
    selectedMode.checked = true;
  }

  blockListedSitesInput.checked = settings.blockListedSites;
  filterAssetsOnSitesInput.checked = settings.filterAssetsOnSites ?? defaultSettings.filterAssetsOnSites;
  updateResultHidingVisibility();
  renderFilterCategories(settings.enabledCategories);
  blockedSitesInput.value = migrateBlockedSites(
    settings.blockedSites,
    settings.blocklistMigrationVersion
  ).join("\n");
  updateBlockedSitesCount();
}

function readCurrentSettings() {
  return {
    searchMode: getSelectedSearchMode(),
    filterAssetsOnSites: filterAssetsOnSitesInput.checked,
    blockListedSites: blockListedSitesInput.checked,
    enabledCategories: readEnabledCategories()
  };
}

function getSelectedSearchMode() {
  return searchModeInputs.find((input) => input.checked)?.value || defaultSettings.searchMode;
}

function normalizeDomain(value) {
  const trimmed = value.trim().toLowerCase().replace(/^\*\./, "");

  if (!trimmed || /\s/.test(trimmed)) {
    return "";
  }

  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    const hostname = url.hostname.replace(/^www\./, "");
    return hostname.includes(".") ? hostname : "";
  } catch {
    return "";
  }
}

function parseBlockedSiteEntries() {
  const entries = blockedSitesInput.value
    .split(/\r?\n|,/)
    .map((value) => value.trim())
    .filter(Boolean);
  const normalizedEntries = entries.map((value) => ({
    value,
    domain: normalizeDomain(value)
  }));

  return {
    domains: [...new Set(normalizedEntries.map(({ domain }) => domain).filter(Boolean))].sort(),
    invalidEntries: normalizedEntries
      .filter(({ domain }) => !domain)
      .map(({ value }) => value)
  };
}

function parseBlockedSites() {
  return parseBlockedSiteEntries().domains;
}

function migrateBlockedSites(blockedSites, migrationVersion = 0) {
  const normalizedSites = (blockedSites || []).map(normalizeDomain).filter(Boolean).sort();
  const legacySiteSets = defaultSettings.legacyBlockedSiteSets || [
    defaultSettings.legacyBlockedSites || []
  ];

  if (
    !migrationVersion &&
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

function updateBlockedSitesCount() {
  const count = parseBlockedSites().length;
  blockedSitesCount.textContent = `${count} ${count === 1 ? "site" : "sites"}`;
}

function updateResultHidingVisibility() {
  const isEnabled = blockListedSitesInput.checked;
  resultHidingSettings.hidden = !isEnabled;
}

function readEnabledCategories() {
  return [...filterCategoriesContainer.querySelectorAll('input[data-category-key]')].reduce(
    (categories, input) => ({
      ...categories,
      [input.dataset.categoryKey]: input.checked
    }),
    { ...defaultSettings.enabledCategories }
  );
}

function renderFilterCategories(enabledCategories = {}) {
  const selectedCategories = {
    ...defaultSettings.enabledCategories,
    ...(enabledCategories || {})
  };

  filterCategoriesContainer.textContent = "";

  Object.entries(defaultSettings.filterCategories).forEach(([key, category]) => {
    const label = document.createElement("label");
    label.className = "category-toggle";

    const input = document.createElement("input");
    input.type = "checkbox";
    input.dataset.categoryKey = key;
    input.checked = Boolean(selectedCategories[key]);
    input.addEventListener("change", saveSettings);

    const text = document.createElement("span");
    const title = document.createElement("strong");
    const description = document.createElement("small");

    title.textContent = category.label;
    description.textContent = category.description;
    text.append(title, description);
    label.append(input, text);
    filterCategoriesContainer.append(label);
  });
}

function saveSettings() {
  if (!settingsLoaded) {
    return;
  }

  chrome.storage.sync.set(readCurrentSettings(), () => {
    if (chrome.runtime.lastError) {
      showStatus("Could not save settings.", { isError: true });
      return;
    }

    showStatus("Settings saved.");
  });
}

function saveBlocklist({ normalizeInput = true, showConfirmation = true } = {}) {
  if (!settingsLoaded) {
    return;
  }

  const { domains: blockedSites, invalidEntries } = parseBlockedSiteEntries();

  if (invalidEntries.length) {
    showStatus(`Check this domain: ${invalidEntries[0]}`, { isError: true });
    blockedSitesInput.focus();
    return;
  }

  if (JSON.stringify(blockedSites).length > 7500) {
    showStatus("This blocklist is too large for Chrome Sync.", { isError: true });
    blockedSitesInput.focus();
    return;
  }

  if (normalizeInput) {
    blockedSitesInput.value = blockedSites.join("\n");
  }
  chrome.storage.sync.set({ blockedSites }, () => {
    if (chrome.runtime.lastError) {
      showStatus("Could not save custom domains.", { isError: true });
      return;
    }

    updateBlockedSitesCount();
    if (showConfirmation) {
      showStatus("Blocklist saved.");
    }
  });
}

function resetBlocklist() {
  if (!settingsLoaded) {
    return;
  }

  if (parseBlockedSites().length && !window.confirm("Clear all custom domains?")) {
    return;
  }

  blockedSitesInput.value = "";
  chrome.storage.sync.set({
    blockedSites: defaultSettings.blockedSites
  }, () => {
    if (chrome.runtime.lastError) {
      showStatus("Could not clear custom domains.", { isError: true });
      return;
    }

    updateBlockedSitesCount();
    showStatus("Custom domains cleared.");
  });
}

chrome.storage.sync.get(storageDefaults, (settings) => {
  if (chrome.runtime.lastError) {
    applySettings(defaultSettings);
    settingsLoaded = true;
    settingsForm.inert = false;
    settingsForm.removeAttribute("aria-busy");
    showStatus("Could not load synced settings.", { isError: true });
    return;
  }

  const resolvedSettings = {
    ...defaultSettings,
    ...settings
  };
  const migratedBlockedSites = migrateBlockedSites(
    resolvedSettings.blockedSites,
    resolvedSettings.blocklistMigrationVersion
  );

  applySettings({
    ...resolvedSettings,
    blockedSites: migratedBlockedSites
  });
  settingsLoaded = true;
  settingsForm.inert = false;
  settingsForm.removeAttribute("aria-busy");

  if (!resolvedSettings.blocklistMigrationVersion) {
    chrome.storage.sync.set({
      blockedSites: migratedBlockedSites,
      blocklistMigrationVersion: defaultSettings.blocklistMigrationVersion
    }, () => {
      if (chrome.runtime.lastError) {
        showStatus("Could not finish settings migration.", { isError: true });
      }
    });
  }
});

searchModeInputs.forEach((input) => {
  input.addEventListener("change", saveSettings);
});
filterAssetsOnSitesInput.addEventListener("change", saveSettings);
blockListedSitesInput.addEventListener("change", () => {
  updateResultHidingVisibility();
  saveSettings();
});
blockedSitesInput.addEventListener("input", updateBlockedSitesCount);
saveBlocklistButton.addEventListener("click", saveBlocklist);
resetBlocklistButton.addEventListener("click", resetBlocklist);
