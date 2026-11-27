(() => {
  const MAP_KEY = "__mic_ref_map";

  function ensureMap() {
    if (!window[MAP_KEY]) window[MAP_KEY] = new Map();
    return window[MAP_KEY];
  }

  function visible(el) {
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom >= 0 && rect.top <= window.innerHeight;
  }

  function elementLabel(el) {
    const aria = el.getAttribute("aria-label");
    if (aria) return aria;
    if (el.labels && el.labels.length) return el.labels[0].textContent.trim().slice(0, 80);
    const placeholder = el.getAttribute("placeholder");
    if (placeholder) return placeholder;
    const text = el.textContent.trim().replace(/\s+/g, " ");
    return text.slice(0, 80);
  }

  function snapshot() {
    const map = ensureMap();
    map.clear();
    const selector = [
      "a[href]",
      "button",
      "input",
      "select",
      "textarea",
      "[role='button']",
      "[role='link']",
      "[role='tab']",
      "[role='checkbox']",
      "[role='menuitem']",
      "[onclick]",
      "[contenteditable='true']"
    ].join(",");

    const elements = [];
    let counter = 0;
    for (const el of document.querySelectorAll(selector)) {
      if (counter >= 300) break;
      if (!visible(el)) continue;
      counter += 1;
      const ref = "e" + counter;
      map.set(ref, el);
      const rect = el.getBoundingClientRect();
      elements.push({
        ref,
        tag: el.tagName.toLowerCase(),
        type: el.getAttribute("type") || el.getAttribute("role") || "",
        label: elementLabel(el),
        value: el.value !== undefined ? String(el.value).slice(0, 120) : "",
        href: el.tagName === "A" ? el.href : "",
        y: Math.round(rect.top + window.scrollY)
      });
    }

    const bodyText = (document.body.innerText || "").replace(/\n{3,}/g, "\n\n").slice(0, 12000);

    const forms = [...document.querySelectorAll("form")].slice(0, 10).map((f, i) => {
      const fields = [...f.querySelectorAll("input, select, textarea")].map((el) => ({
        ref: [...map.entries()].find(([, v]) => v === el)?.[0] || "",
        name: el.name || el.id || "",
        type: el.type || el.tagName.toLowerCase(),
        label: elementLabel(el),
        required: el.required
      }));
      return { formIndex: i, action: f.action, method: f.method, fields };
    });

    return {
      url: location.href,
      title: document.title,
      scrollY: Math.round(window.scrollY),
      pageHeight: document.body.scrollHeight,
      viewportHeight: window.innerHeight,
      bodyText,
      interactiveElements: elements,
      forms,
      refCount: counter
    };
  }

  function perform(action) {
    const map = ensureMap();
    const el = map.get(action.ref);
    if (!el) return { ok: false, error: `Unknown ref "${action.ref}". Ask to read the page again to refresh refs.` };

    el.scrollIntoView({ block: "center" });
    if (action.type === "click") {
      el.click();
      return { ok: true, clicked: action.ref };
    }
    if (action.type === "type") {
      if (el.tagName === "SELECT") {
        el.value = action.text;
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return { ok: true, selected: action.text };
      }
      el.focus();
      if (el.isContentEditable) {
        el.textContent = action.text;
      } else {
        el.value = action.text;
      }
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      if (action.submit) {
        const form = el.closest("form");
        if (form) {
          form.requestSubmit ? form.requestSubmit() : form.submit();
          return { ok: true, typed: action.text, submitted: true };
        }
        if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
          el.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, bubbles: true })
          );
          return { ok: true, typed: action.text, enterPressed: true };
        }
      }
      return { ok: true, typed: action.text };
    }
    if (action.type === "scroll") {
      const delta = action.amount || 600;
      window.scrollBy({ top: action.direction === "up" ? -delta : delta, behavior: "smooth" });
      return { ok: true, scrolled: action.direction || "down" };
    }
    return { ok: false, error: `Unknown action type "${action.type}"` };
  }

  if (!window.__micContentLoaded) {
    window.__micContentLoaded = true;
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      try {
        if (msg.cmd === "snapshot") sendResponse({ ok: true, data: snapshot() });
        else if (msg.cmd === "perform") sendResponse(perform(msg.action));
        else sendResponse({ ok: false, error: "Unknown command" });
      } catch (err) {
        sendResponse({ ok: false, error: String(err) });
      }
      return false;
    });
  }

  return true;
})();
