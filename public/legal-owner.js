// Fills in the owner's details on the legal notice when the visitor asks for them.
(() => {
  const button = document.getElementById("owner-show");
  const status = document.getElementById("owner-status");
  if (!button || !status) return;
  button.hidden = false;
  button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = "";
    try {
      const reply = await fetch("/api/owner", { method: "POST" });
      if (!reply.ok) throw new Error(String(reply.status));
      const owner = await reply.json();
      const list = document.getElementById("owner-details");
      for (const key of ["name", "address", "taxId"]) {
        if (!owner[key]) throw new Error(key);
        list.querySelector(`[data-owner="${key}"]`).textContent = owner[key];
      }
      list.hidden = false;
      list.focus();
      button.hidden = true;
    } catch {
      status.textContent = status.dataset.fail;
      button.disabled = false;
    }
  });
})();
