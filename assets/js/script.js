(function() {
    if (document.querySelector('script[data-goatcounter]')) return;
    
    var script = document.createElement('script');
    script.async = true;
    script.src = '//gc.zgo.at/count.js';
    script.setAttribute('data-goatcounter', 'https://viduxsh.goatcounter.com/count');
    
    document.head.appendChild(script);
})();

const themeToggle = document.querySelector("#switcher");
function getAutoTheme() {
  const h = new Date().getHours();
  return (h >= 20 || h < 8) ? "dark" : "light";
}

const THEME_KEY = "theme";
const THEME_EXPIRATION_KEY = "theme_expiration";
const THEME_TTL_MS = 60 * 60 * 1000;

function getSavedTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  const expiration = Number(localStorage.getItem(THEME_EXPIRATION_KEY));

  if (savedTheme !== "dark" && savedTheme !== "light") {
    clearSavedTheme();
    return null;
  }
  if (!Number.isFinite(expiration) || expiration <= Date.now()) {
    clearSavedTheme();
    return null;
  }
  return savedTheme;
}

function clearSavedTheme() {
  localStorage.removeItem(THEME_KEY);
  localStorage.removeItem(THEME_EXPIRATION_KEY);
}

function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
  localStorage.setItem(THEME_EXPIRATION_KEY, String(Date.now() + THEME_TTL_MS));
}

function applyTheme(theme) {
  document.body.setAttribute("data-theme", theme);
  if (themeToggle) {
    themeToggle.checked = theme === "dark";
  }
}

let currentTheme = getSavedTheme() || getAutoTheme();
applyTheme(currentTheme);

if (themeToggle) {
  themeToggle.addEventListener("change", (e) => {
    if (e.target.checked) {
      currentTheme = "dark";
    } else {
      currentTheme = "light";
    }
    applyTheme(currentTheme);
    saveTheme(currentTheme);
  });
}

window.setInterval(() => {
  const savedTheme = getSavedTheme();
  if (!savedTheme) {
    applyTheme(getAutoTheme());
  }
}, 60 * 1000);

const currentDate = new Date();
const currentYear = currentDate.getFullYear();
const birthYear = 2001;
const age = currentYear - birthYear;

const ageContainer = document.getElementById("my-age");
const copyrightContainer = document.getElementById("copyright-year");

if (ageContainer) {
  ageContainer.dataset.i18n = "footer_age";
  ageContainer.dataset.i18nAge = String(age);
}

if (copyrightContainer) {
  copyrightContainer.dataset.i18n = "footer_copyright";
  copyrightContainer.dataset.i18nYear = String(currentYear);
}
async function updateLastModified() {
  const lastModifiedContainer = document.getElementById("last-modified-date");
  if (!lastModifiedContainer) return;

  lastModifiedContainer.textContent = "Loading...";
  try {
    const sitemapUrl = new URL("../../sitemap.xml", document.currentScript.src);
    const response = await fetch(sitemapUrl, { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const sitemap = new DOMParser().parseFromString(await response.text(), "application/xml");
    if (sitemap.querySelector("parsererror")) {
      throw new Error("Invalid sitemap XML");
    }

    const sitemapEntries = Array.from(
      sitemap.getElementsByTagNameNS("http://www.sitemaps.org/schemas/sitemap/0.9", "url")
    );
    const siteRootLocation = sitemapEntries[0]?.getElementsByTagNameNS(
      "http://www.sitemaps.org/schemas/sitemap/0.9",
      "loc"
    )[0]?.textContent?.trim();
    if (!siteRootLocation) {
      throw new Error("Sitemap does not contain a site root URL");
    }

    const siteBasePath = new URL(siteRootLocation).pathname;
    const normalizeSitePath = (path) => {
      if (siteBasePath === "/") return path;
      const basePath = siteBasePath.endsWith("/") ? siteBasePath : `${siteBasePath}/`;
      if (path === basePath.slice(0, -1)) return "/";
      return path.startsWith(basePath) ? `/${path.slice(basePath.length)}` : path;
    };
    const pagePath = normalizeSitePath(window.location.pathname);
    const pageEntry = sitemapEntries.find((entry) => {
      const location = entry.getElementsByTagNameNS(
        "http://www.sitemaps.org/schemas/sitemap/0.9",
        "loc"
      )[0]?.textContent;
      return location && normalizeSitePath(new URL(location).pathname) === pagePath;
    });
    const lastModified = pageEntry?.getElementsByTagNameNS(
      "http://www.sitemaps.org/schemas/sitemap/0.9",
      "lastmod"
    )[0]?.textContent?.trim();
    const date = lastModified ? new Date(lastModified) : null;
    if (!date || isNaN(date.getTime())) {
      throw new Error(`No valid sitemap modification date found for ${pagePath}`);
    }

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    lastModifiedContainer.textContent = `${day}/${month}/${year} ${hours}:${minutes}`;
  } catch (error) {
    lastModifiedContainer.textContent = "Unavailable";
    console.error("Error loading page modification date from sitemap:", error);
  }
}
updateLastModified();

document.querySelectorAll("[data-visitor-count]").forEach((element) => {
  element.dataset.i18n = "footer_loading";
});

const footerBottom = document.querySelector("footer .footer-bottom");
if (footerBottom && !footerBottom.querySelector("[data-visitor-count]")) {
  const visitorCount = document.createElement("p");
  const visitsLabel = document.createElement("span");
  visitsLabel.dataset.i18n = "footer_visits";
  visitsLabel.textContent = "Total visits:";
  visitorCount.appendChild(visitsLabel);
  visitorCount.appendChild(document.createTextNode(" "));

  const count = document.createElement("span");
  count.dataset.visitorCount = "";
  count.dataset.i18n = "footer_loading";
  count.textContent = "Loading...";
  visitorCount.appendChild(count);

  const credits = footerBottom.querySelector(".credits");
  footerBottom.insertBefore(visitorCount, credits);
}

const visitorCountUrl = new URL("../data/visitor-count.json", document.currentScript.src);
fetch(visitorCountUrl)
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    return response.json();
  })
  .then((data) => {
    const count = Number(data.count);
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error("Invalid visitor count");
    }
    document.querySelectorAll("[data-visitor-count]").forEach((element) => {
      element.textContent = count.toLocaleString();
      element.removeAttribute("data-i18n");
    });
  })
  .catch((error) => {
    console.error("Error fetching visitor count:", error);
    document.querySelectorAll("[data-visitor-count]").forEach((element) => {
      element.textContent = "N/A";
      element.dataset.i18n = "footer_unavailable";
    });
  });

// ── PWA Service Worker Registration ──
const pwaScriptSrc = (document.currentScript && document.currentScript.src) || "";
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    let swUrl = "";
    if (pwaScriptSrc) {
      swUrl = new URL("../../sw.js", pwaScriptSrc).href;
    } else {
      const depth = (window.location.pathname.match(/\//g) || []).length - 1;
      const prefix = depth > 0 ? "../".repeat(depth) : "";
      swUrl = prefix + "sw.js";
    }
    navigator.serviceWorker
      .register(swUrl)
      .then((reg) => {
        console.log("[PWA] Service Worker registered with scope:", reg.scope);
      })
      .catch((err) => {
        console.warn("[PWA] Service Worker registration failed:", err);
      });
  });
}

// Capture install prompt for PWA
let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  window.deferredInstallPrompt = e;
  const pwaBtn = document.getElementById("pwa-install-btn");
  if (pwaBtn) {
    pwaBtn.style.display = "inline-flex";
    pwaBtn.addEventListener("click", () => {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(() => {
        deferredInstallPrompt = null;
      });
    });
  }
});
