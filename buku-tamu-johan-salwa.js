"use strict";

{
  const guestbook = document.querySelector(".guestbook");
  const form = guestbook.querySelector("form");
  const nameInput = form.elements.namedItem("name");
  const send = form.querySelector('button[type="submit"]');
  const status = document.querySelector("#status-ucapan");
  const wishesList = document.querySelector("#daftar-ucapan");
  const loadError = document.querySelector("#gagal-muat-ucapan");
  const moreButton = document.querySelector("#ucapan-lama");
  const endpoint = new URL(guestbook.dataset.endpoint);
  const dateFormat = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
  });
  const wishes = new Map();
  let nextBefore = null;
  let loadedOlderPage = false;
  let loading = false;
  let pendingSubmission;

  const invitedName = new URLSearchParams(location.search).get("to")?.trim();
  if (invitedName) nameInput.value = invitedName.slice(0, nameInput.maxLength);

  function wishCard(wish) {
    const card = document.createElement("li");
    const header = document.createElement("div");
    header.className = "wish-header";
    const name = document.createElement("strong");
    name.textContent = wish.name;
    const attendance = document.createElement("span");
    attendance.className = "wish-attendance";
    attendance.dataset.attendance = wish.attendance;
    attendance.textContent = wish.attendance === "hadir" ? "Hadir" : "Tidak hadir";
    header.append(name, attendance);

    const date = new Date(wish.submitted_at * 1000);
    const stamp = document.createElement("time");
    stamp.dateTime = date.toISOString();
    stamp.textContent = dateFormat.format(date) + " WIB";
    const message = document.createElement("p");
    message.textContent = wish.message;
    card.append(header, stamp, message);
    return card;
  }

  function renderWishes() {
    const ordered = [...wishes.values()].sort((first, second) => second.id - first.id);
    wishesList.replaceChildren(...ordered.map(wishCard));
    wishesList.hidden = ordered.length === 0;
    moreButton.hidden = !nextBefore;
  }

  async function loadWishes(older = false) {
    if (loading) return;
    loading = true;
    moreButton.disabled = true;
    const url = new URL(endpoint);
    if (older && nextBefore) url.searchParams.set("before", nextBefore);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Unable to load wishes");
      const data = await response.json();
      const previousSize = wishes.size;
      for (const wish of data.wishes) wishes.set(wish.id, wish);
      if (!loadedOlderPage || older) nextBefore = data.nextBefore;
      if (older) loadedOlderPage = true;
      if (wishes.size !== previousSize || older) renderWishes();
      loadError.hidden = true;
    } catch {
      loadError.textContent = "Ucapan belum bisa dimuat. Coba muat ulang halaman.";
      loadError.hidden = false;
    } finally {
      loading = false;
      moreButton.disabled = false;
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (send.disabled) return;
    const data = new FormData(form);
    const details = {
      name: data.get("name").trim(),
      message: data.get("message").trim(),
      attendance: data.get("attendance"),
      website: data.get("website"),
    };
    if (!details.name || !details.message) {
      status.textContent = "Isi nama dan ucapan dulu, ya.";
      return;
    }
    const signature = JSON.stringify(details);
    if (pendingSubmission?.signature !== signature) {
      pendingSubmission = { signature, id: crypto.randomUUID() };
    }
    send.disabled = true;
    status.textContent = "Mengirim ucapan…";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...details, submission: pendingSubmission.id }),
      });
      if (!response.ok) throw new Error("Unable to send wish");
      const { wish } = await response.json();
      wishes.set(wish.id, wish);
      pendingSubmission = undefined;
      form.reset();
      nameInput.value = details.name;
      renderWishes();
      status.textContent = "Terima kasih, ucapanmu sudah terkirim.";
    } catch {
      status.textContent = "Ucapan belum bisa dikirim. Coba lagi sebentar.";
    } finally {
      send.disabled = false;
    }
  });

  send.disabled = false;
  moreButton.addEventListener("click", () => loadWishes(true));
  document.querySelector("#buka").addEventListener("click", () => {
    loadWishes();
    window.setInterval(() => {
      if (!document.hidden) loadWishes();
    }, 15000);
  }, { once: true });
}
