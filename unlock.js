(() => {
  "use strict";

  const payload = window.__PRIVATE_SITE__;
  const gate = document.getElementById("gate");
  const card = document.getElementById("gate-card");
  const form = document.getElementById("gate-form");
  const input = document.getElementById("gate-password");
  const error = document.getElementById("gate-error");
  const button = form?.querySelector("button");

  if (!payload || !gate || !form || !input || !button) return;

  input.addEventListener("input", () => {
    input.value = input.value.replace(/\D/g, "").slice(0, 4);
    error.hidden = true;
  });

  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const fromB64 = (value) => {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  };

  async function decryptSite(password) {
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"],
    );
    const key = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: fromB64(payload.salt),
        iterations: payload.iterations,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"],
    );
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromB64(payload.iv), tagLength: 128 },
      key,
      fromB64(payload.data),
    );
    return { site: JSON.parse(dec.decode(plaintext)), key };
  }

  function mountSite(site, key) {
    document.title = site.title;
    window.SITE_DATA = site.data;
    window.__PRIVATE_DECRYPT_ASSET__ = async (url, mime = "audio/mpeg") => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Private asset ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length <= 28) throw new Error("Private asset is too small");
      const iv = bytes.slice(0, 12);
      const ciphertext = bytes.slice(12);
      const plaintextAsset = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv, tagLength: 128 },
        key,
        ciphertext,
      );
      return new Blob([plaintextAsset], { type: mime });
    };
    gate.classList.add("is-open");
    window.setTimeout(() => {
      document.body.classList.remove("gate-body");
      document.body.innerHTML = site.body;
      const script = document.createElement("script");
      script.src = "app.js";
      document.body.appendChild(script);
    }, 460);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const password = input.value.trim();
    if (!/^\d{4}$/.test(password)) {
      error.hidden = false;
      input.select();
      card.classList.remove("is-wrong");
      void card.offsetWidth;
      card.classList.add("is-wrong");
      return;
    }

    error.hidden = true;
    button.disabled = true;
    button.textContent = "Abriendo…";

    try {
      const { site, key } = await decryptSite(password);
      mountSite(site, key);
    } catch {
      button.disabled = false;
      button.textContent = "Entrar";
      error.hidden = false;
      input.select();
      card.classList.remove("is-wrong");
      void card.offsetWidth;
      card.classList.add("is-wrong");
    }
  });
})();
