import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const storage = new Map();
const sandbox = {
  URL,
  console,
  window: {
    location: {
      hostname: "www.google.com",
      pathname: "/search",
      href: "https://www.google.com/search?q=test"
    },
    sessionStorage: {
      getItem: (key) => storage.get(key) || null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: (key) => storage.delete(key)
    }
  }
};

sandbox.window.window = sandbox.window;
vm.createContext(sandbox);

for (const filename of ["ai-image-blocklist.js", "settings.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, filename), "utf8"), sandbox);
}

const contentSource = fs.readFileSync(path.join(root, "content.js"), "utf8");
const initializationStart = contentSource.indexOf(
  "  if (chrome.storage && chrome.storage.onChanged)"
);

if (initializationStart === -1) {
  throw new Error("Could not locate content-script initialization");
}

const instrumentedSource = `${contentSource.slice(0, initializationStart)}
  window.__hideTheAiTest = {
    applyQuerySettings,
    findResultContainer,
    getEnabledCategoryConfigs,
    getResultUrl,
    setSearchMode: (searchMode) => {
      settings.searchMode = searchMode;
    }
  };
})();`;

vm.runInContext(instrumentedSource, sandbox);
const api = sandbox.window.__hideTheAiTest;

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function fakeContainer(destinations) {
  return {
    querySelectorAll: () => destinations.map((href) => ({ href }))
  };
}

const adUrl = new URL("https://www.google.com/aclk");
adUrl.searchParams.set("adurl", "https://chatgpt.com/signup");
assert(
  api.getResultUrl({ href: adUrl.toString() }).hostname === "chatgpt.com",
  "Google ad destinations should resolve to the advertised hostname"
);

const aggregateContainer = fakeContainer([
  "https://openai.com/news/example",
  "https://example.org/story"
]);
const specificContainer = fakeContainer(["https://openai.com/news/example"]);
const aggregateLink = {
  closest: (selector) => {
    if (selector === "div[data-hveid]") return specificContainer;
    if (selector === ".MjjYud") return aggregateContainer;
    return null;
  }
};
assert(
  api.findResultContainer(aggregateLink) === specificContainer,
  "Filtering should choose a specific result instead of a mixed-result module"
);

api.setSearchMode("normal-minus-ai");
assert(
  api.applyQuerySettings("studio monitors") === "studio monitors -ai",
  "Minus-AI mode should append the suffix"
);
api.setSearchMode("normal");
assert(
  api.applyQuerySettings("studio monitors -ai") === "studio monitors",
  "Leaving Minus-AI mode should remove an extension-added suffix"
);
assert(
  api.applyQuerySettings("handwritten query -ai") === "handwritten query -ai",
  "Normal mode should preserve a suffix the extension did not add"
);

const configs = api.getEnabledCategoryConfigs();
const expandedDomains = configs.find(
  (category) => category.label === "Expanded AI image blocklist"
).domains;
assert(
  !expandedDomains.includes("chatgpt.com") && !expandedDomains.includes("openai.com"),
  "Expanded rules should not override dedicated category toggles"
);

console.log("Content logic checks passed");
