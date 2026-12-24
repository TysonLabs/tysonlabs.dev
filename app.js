(function () {
  var commands = {
    curl: "curl -fsSL https://tysonlabs.dev/lazyide/install.sh | sh",
    homebrew: "brew tap TysonLabs/tap && brew trust TysonLabs/tap && brew install lazyide",
    scoop: "scoop bucket add lazyide https://github.com/TysonLabs/scoop-bucket\nscoop install lazyide"
  };

  var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-tab]"));
  var commandEl = document.getElementById("install-command");
  var copyBtn = document.getElementById("copy-btn");
  var copyStatus = document.getElementById("copy-status");
  var active = "curl";
  var resetTimer = null;

  function renderCommand(text) {
    commandEl.replaceChildren();
    var chunks = text.split(/(\/|\n)/);
    chunks.forEach(function (chunk) {
      if (!chunk) return;
      if (chunk === "\n") {
        commandEl.appendChild(document.createTextNode("\n"));
        return;
      }
      commandEl.appendChild(document.createTextNode(chunk));
      if (chunk === "/") commandEl.appendChild(document.createElement("wbr"));
    });
  }

  function setTab(name) {
    if (!commands[name]) return;
    active = name;
    renderCommand(commands[name]);
    tabs.forEach(function (tab) {
      var selected = tab.getAttribute("data-tab") === name;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;
    });
  }

  function markCopied() {
    copyBtn.classList.add("copied");
    copyBtn.setAttribute("aria-label", "Copied!");
    copyStatus.textContent = "Copied!";
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(function () {
      copyBtn.classList.remove("copied");
      copyBtn.setAttribute("aria-label", "Copy install command");
      copyStatus.textContent = "";
    }, 1600);
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
    } finally {
      document.body.removeChild(area);
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      setTab(tab.getAttribute("data-tab"));
    });
    tab.addEventListener("keydown", function (event) {
      var index = tabs.indexOf(tab);
      var next = index;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else return;
      event.preventDefault();
      tabs[next].focus();
      setTab(tabs[next].getAttribute("data-tab"));
    });
  });

  renderCommand(commands[active]);

  (function loadLatestRelease() {
    var badge = document.querySelector(".badge");
    var title = document.querySelector(".terminal-title");
    var cacheKey = "lazyide-latest-release";
    var cacheTtlMs = 10 * 60 * 1000;
    var releaseUrl = "https://api.github.com/repos/TysonLabs/lazyide/releases/latest";

    function applyTag(tag) {
      if (!tag || typeof tag !== "string") return;
      if (badge) badge.textContent = tag + " · Rust";
      if (title) title.textContent = "lazyide " + tag;
    }

    function readCache() {
      try {
        var raw = sessionStorage.getItem(cacheKey);
        if (!raw) return "";
        var cached = JSON.parse(raw);
        if (!cached || typeof cached.tag !== "string" || typeof cached.ts !== "number") return "";
        if (Date.now() - cached.ts > cacheTtlMs) return "";
        return cached.tag;
      } catch (err) {
        return "";
      }
    }

    function writeCache(tag) {
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify({ tag: tag, ts: Date.now() }));
      } catch (err) {
        // Ignore quota or private-mode storage failures.
      }
    }

    var cachedTag = readCache();
    if (cachedTag) {
      applyTag(cachedTag);
      return;
    }

    fetch(releaseUrl, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (response) {
        if (!response.ok) throw new Error("release lookup failed");
        return response.json();
      })
      .then(function (payload) {
        var tag = payload && payload.tag_name;
        if (!tag || typeof tag !== "string") return;
        writeCache(tag);
        applyTag(tag);
      })
      .catch(function () {
        // Keep the static fallback: "Rust" and "lazyide".
      });
  })();

  copyBtn.addEventListener("click", function () {
    var text = commands[active];
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied).catch(function () {
        fallbackCopy(text);
        markCopied();
      });
    } else {
      fallbackCopy(text);
      markCopied();
    }
  });
})();
