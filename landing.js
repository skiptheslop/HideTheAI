const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/alnpocdjakpbhimfmgfeoojcafbbodmi?utm_source=item-share-cb";
const DOWNLOAD_URL = "downloads/HideTheAI-1.0.1.zip";

const form = document.querySelector("#report-form");
const urlInput = document.querySelector("#report-url");
const evidenceInput = document.querySelector("#report-evidence");
const submitButton = document.querySelector("#report-submit");
const status = document.querySelector("#report-status");
const navToggle = document.querySelector(".nav-toggle");
const navPanel = document.querySelector("#masthead-nav-panel");
const installSteps = document.querySelector(".install-steps");

const formFields = [urlInput, evidenceInput];

let statusTimer;

const SIDELOAD_STEPS = [
  "Download and unzip the HideTheAI extension.",
  "Open Chrome and go to <code>chrome://extensions</code>.",
  "Enable <strong>Developer mode</strong>, click <strong>Load unpacked</strong>, and select the extension folder.",
  "Pin it in the menu, then search without the slop."
];

const WEB_STORE_STEPS = [
  "Open HideTheAI in the Chrome Web Store.",
  "Click <strong>Add to Chrome</strong> and approve the prompt.",
  "Pin it in the menu, then search without the slop."
];

function getInstallUrl() {
  return CHROME_STORE_URL.trim() || DOWNLOAD_URL;
}

function isWebStoreLive() {
  return Boolean(CHROME_STORE_URL.trim());
}

function wireInstallCtas() {
  const webStoreLive = isWebStoreLive();
  const url = getInstallUrl();

  document.querySelectorAll(".install-cta").forEach((link) => {
    if (webStoreLive) {
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener";
      link.removeAttribute("download");
    } else if (link.closest("#install")) {
      link.href = url;
      link.setAttribute("download", "");
      link.removeAttribute("target");
      link.removeAttribute("rel");
    } else {
      link.href = "#install";
      link.removeAttribute("download");
      link.removeAttribute("target");
      link.removeAttribute("rel");
    }
  });

  if (installSteps) {
    const steps = webStoreLive ? WEB_STORE_STEPS : SIDELOAD_STEPS;
    installSteps.innerHTML = steps
      .map((step) => `<li>${step}</li>`)
      .join("");
  }
}

function setNavOpen(open) {
  if (!navToggle || !navPanel) return;
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  navPanel.hidden = !open;
  navPanel.classList.toggle("is-open", open);
}

function initMobileNav() {
  if (!navToggle || !navPanel) return;

  navToggle.addEventListener("click", () => {
    const open = navToggle.getAttribute("aria-expanded") !== "true";
    setNavOpen(open);
  });

  navPanel.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setNavOpen(false));
  });

  document.addEventListener("click", (event) => {
    if (
      navToggle.getAttribute("aria-expanded") === "true" &&
      !navPanel.contains(event.target) &&
      !navToggle.contains(event.target)
    ) {
      setNavOpen(false);
      navToggle.focus();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
      setNavOpen(false);
      navToggle.focus();
    }
  });
}

function clearFieldError(field) {
  field.removeAttribute("aria-invalid");
  if (field.getAttribute("aria-describedby") === "report-status") {
    field.removeAttribute("aria-describedby");
  }
}

function clearAllFieldErrors() {
  formFields.forEach(clearFieldError);
}

function markFieldError(field, message) {
  clearAllFieldErrors();
  window.clearTimeout(statusTimer);
  field.setAttribute("aria-invalid", "true");
  field.setAttribute("aria-describedby", "report-status");
  status.textContent = message;
  field.focus();
}

function normalizeDomain(value) {
  const trimmed = value.trim();

  if (!trimmed) {
    return "";
  }

  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    return hostname.includes(".") && !hostname.includes(" ") ? hostname : "";
  } catch {
    return "";
  }
}

function showStatus(message, { persist = false } = {}) {
  status.textContent = message;
  window.clearTimeout(statusTimer);
  if (!persist) {
    statusTimer = window.setTimeout(() => {
      status.textContent = "";
    }, 3200);
  }
}

function validate() {
  clearAllFieldErrors();

  if (!normalizeDomain(urlInput.value)) {
    markFieldError(urlInput, "Add a valid domain or URL first.");
    return false;
  }
  if (!evidenceInput.value.trim()) {
    markFieldError(evidenceInput, "Tell us why it belongs on the list.");
    return false;
  }
  return true;
}

formFields.forEach((field) => {
  field.addEventListener("input", () => {
    if (field.getAttribute("aria-invalid") === "true") {
      const valid =
        field === urlInput
          ? normalizeDomain(urlInput.value)
          : field === evidenceInput
            ? evidenceInput.value.trim()
            : true;
      if (valid) {
        clearFieldError(field);
        if (!formFields.some((item) => item.getAttribute("aria-invalid") === "true")) {
          status.textContent = "";
          window.clearTimeout(statusTimer);
        }
      }
    }
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!validate()) return;

  const originalButtonText = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = "Sending…";
  form.setAttribute("aria-busy", "true");
  showStatus("Sending your report…", { persist: true });

  try {
    const formData = new FormData(form);
    const response = await fetch("/", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams(formData).toString()
    });

    if (!response.ok) {
      throw new Error(`Form submission failed with status ${response.status}.`);
    }

    form.reset();
    clearAllFieldErrors();
    showStatus("Thanks. Your site was submitted for review.", { persist: true });
  } catch {
    showStatus("Could not send your report. Please try again.", { persist: true });
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = originalButtonText;
    form.removeAttribute("aria-busy");
  }
});

wireInstallCtas();
initMobileNav();
