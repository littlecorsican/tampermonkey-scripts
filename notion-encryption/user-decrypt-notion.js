window.addEventListener("DOMContentLoaded", () => {
  const SECRET_KEY = "secret-key"; 

  const encryptBtn = document.createElement("button");
  encryptBtn.textContent = "🔐 Encrypt";
  encryptBtn.style.position = "fixed";
  encryptBtn.style.top = "10px";
  encryptBtn.style.right = "10px";
  encryptBtn.style.zIndex = "9999";

  const decryptBtn = document.createElement("button");
  decryptBtn.textContent = "🔓 Decrypt";
  decryptBtn.style.position = "fixed";
  decryptBtn.style.top = "40px";
  decryptBtn.style.right = "10px";
  decryptBtn.style.zIndex = "9999";

  document.body.append(encryptBtn, decryptBtn);

  let panel = null;
  let panelVisible = false;

  encryptBtn.onclick = () => {
    if (!panel) {
      panel = createPanel();
      document.body.appendChild(panel);
      panelVisible = true;
      return;
    }

    panelVisible = !panelVisible;
    panel.style.display = panelVisible ? "block" : "none";
  };

  function createPanel() {
    const panel = document.createElement("div");
    panel.style.position = "fixed";
    panel.style.top = "80px";
    panel.style.right = "10px";
    panel.style.background = "#111";
    panel.style.padding = "10px";
    panel.style.borderRadius = "8px";
    panel.style.zIndex = "9999";
    panel.style.color = "white";

    const input = document.createElement("textarea");
    input.placeholder = "Enter text...";
    input.style.width = "300px";
    input.style.height = "80px";
    input.style.display = "block";
    input.style.marginBottom = "5px";

    const actionBtn = document.createElement("button");
    actionBtn.textContent = "Encrypt";

    actionBtn.onclick = async () => {
      const encrypted = await encryptText(input.value, SECRET_KEY);
      await navigator.clipboard.writeText(encrypted);
      alert("Encrypted text copied to clipboard!");
    };

    panel.append(input, actionBtn);
    return panel;
  }



decryptBtn.onclick = async () => {
  const container = document.querySelector(".notion-page-content");
  if (!container) {
    alert("notion-page-content not found");
    return;
  }

  const decryptedTexts = [];

  async function processDiv(div) {
    const childDivs = div.querySelectorAll(":scope > div"); // direct children
    if (childDivs.length > 0) {
      for (const child of childDivs) {
        await processDiv(child); // recurse
      }
    } else {
      const text = div.innerText.trim();
      if (!text) return;
      if (looksEncrypted(text)) {
        try {
          const decrypted = await decryptText(text, SECRET_KEY);
          decryptedTexts.push(decrypted);
        } catch {
          console.warn("Failed to decrypt:", text);
        }
      }
    }
  }

  const topDivs = container.querySelectorAll(":scope > div");
  for (const div of topDivs) {
    await processDiv(div);
  }

  if (decryptedTexts.length === 0) {
    alert("No encrypted text found!");
    return;
  }

  // Create floating panel
  const panel = document.createElement("div");
  panel.style.position = "fixed";
  panel.style.top = "50px";
  panel.style.right = "10px";
  panel.style.width = "400px";
  panel.style.maxHeight = "80vh";
  panel.style.overflowY = "auto";
  panel.style.background = "#111";
  panel.style.color = "white";
  panel.style.padding = "15px";
  panel.style.borderRadius = "8px";
  panel.style.zIndex = "9999";
  panel.style.boxShadow = "0 0 10px rgba(0,0,0,0.5)";

  // Close button
  const closeBtn = document.createElement("button");
  closeBtn.textContent = "❌";
  closeBtn.style.float = "right";
  closeBtn.style.marginBottom = "10px";
  closeBtn.onclick = () => panel.remove();

  // Content
  const content = document.createElement("div");
  content.style.whiteSpace = "pre-wrap";
  content.style.marginTop = "10px";
  content.textContent = decryptedTexts.join("\n\n");

  panel.append(closeBtn, content);
  document.body.appendChild(panel);
};



  function looksEncrypted(str) {
    return /^[A-Za-z0-9+/=]+$/.test(str) && str.length > 40;
  }

  async function encryptText(text, password) {
    const enc = new TextEncoder();

    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"]
    );

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      enc.encode(text)
    );

    const combined = new Uint8Array([...salt, ...iv, ...new Uint8Array(cipher)]);
    return btoa(String.fromCharCode(...combined));
  }

  async function decryptText(base64, password) {
    const data = Uint8Array.from(atob(base64), c => c.charCodeAt(0));

    const salt = data.slice(0, 16);
    const iv = data.slice(16, 28);
    const cipher = data.slice(28);

    const enc = new TextEncoder();

    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      cipher
    );

    return new TextDecoder().decode(plain);
  }
});
