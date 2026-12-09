"use strict";

const root = document.documentElement;
const cover = document.querySelector("#sampul");
const invitation = document.querySelector("#undangan");
const openButton = document.querySelector("#buka");
const musicButton = document.querySelector("#musik");
const weddingTrack = document.querySelector("#lagu-undangan");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const guestParam = new URLSearchParams(location.search).get("to")?.trim();

if (guestParam) {
  document.querySelector("#nama-tamu").textContent = [...guestParam].slice(0, 100).join("");
}

const coverItems = cover.querySelectorAll("[data-reveal]");
const invitationItems = invitation.querySelectorAll("[data-reveal]");
for (const item of [...coverItems, ...invitationItems]) {
  item.style.setProperty("--reveal-delay", (Number(item.dataset.delay) || 0) + "ms");
}

let lastScroll = 0;
let movingUp = false;
let observer;
const motionSupported = !reducedMotion.matches && "IntersectionObserver" in window;
if (motionSupported) {
  root.classList.add("motion");
  cover.addEventListener("animationend", (event) => {
    if (event.target === cover && event.animationName === "cover-open") cover.hidden = true;
  });
  observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (target.contains(document.activeElement)) continue;
      target.classList.toggle("immediate", !isIntersecting || movingUp);
      target.classList.toggle("shown", isIntersecting);
    }
  }, { rootMargin: "0px 0px -10px 0px", threshold: 0 });
  window.addEventListener("scroll", () => {
    const nextScroll = window.scrollY;
    if (Math.abs(nextScroll - lastScroll) > 3) {
      movingUp = nextScroll < lastScroll;
      lastScroll = nextScroll;
    }
  }, { passive: true });

  requestAnimationFrame(() => requestAnimationFrame(() => {
    coverItems.forEach((element) => element.classList.add("shown"));
  }));
}

invitation.hidden = true;
root.classList.add("cover-open");

openButton.addEventListener("click", (event) => {
  event.preventDefault();
  if (!invitation.hidden) return;
  if (motionSupported && !reducedMotion.matches) {
    cover.classList.add("opening");
  } else {
    cover.hidden = true;
  }
  cover.inert = true;
  invitation.hidden = false;
  musicButton.hidden = false;
  playMusic();
  root.classList.remove("cover-open");
  window.scrollTo(0, 0);
  invitation.focus({ preventScroll: true });
  invitationItems.forEach((element) => observer?.observe(element));
});

const receptionTime = Date.parse("2026-12-19T08:00:00+07:00");
const countdownItems = [...document.querySelectorAll("#hitung-mundur b")];
function updateCountdown() {
  let remaining = Math.max(0, Math.ceil((receptionTime - Date.now()) / 1000));
  const units = [86400, 3600, 60, 1];
  for (const [index, unit] of units.entries()) {
    countdownItems[index].textContent = Math.floor(remaining / unit);
    remaining %= unit;
  }
}
updateCountdown();
if (Date.now() < receptionTime) {
  const countdownTimer = window.setInterval(() => {
    updateCountdown();
    if (Date.now() >= receptionTime) window.clearInterval(countdownTimer);
  }, 1000);
}

function updateMusicButton() {
  const playing = !weddingTrack.paused;
  musicButton.setAttribute("aria-pressed", String(playing));
  musicButton.title = playing ? "Jeda Restu — Syahrini" : "Putar Restu — Syahrini";
}

function playMusic() {
  weddingTrack.play().catch(updateMusicButton);
}

weddingTrack.addEventListener("playing", updateMusicButton);
weddingTrack.addEventListener("pause", updateMusicButton);
weddingTrack.addEventListener("error", updateMusicButton);
musicButton.addEventListener("click", () => {
  if (weddingTrack.paused) {
    playMusic();
  } else {
    weddingTrack.pause();
  }
});

const photoDialog = document.querySelector("#foto-besar");
const dialogImage = photoDialog.querySelector("img");
const gallery = [...document.querySelectorAll(".gallery a")];
let photoIndex = 0;
function showPhoto(index) {
  photoIndex = (index + gallery.length) % gallery.length;
  const item = gallery[photoIndex];
  dialogImage.src = item.href;
  dialogImage.alt = item.querySelector("img").alt;
  photoDialog.querySelector("#urutan-foto").textContent = (photoIndex + 1) + " / " + gallery.length;
}

for (const [index, link] of gallery.entries()) {
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showPhoto(index);
    photoDialog.showModal();
  });
}

photoDialog.querySelector(".prev").addEventListener("click", () => showPhoto(photoIndex - 1));
photoDialog.querySelector(".next").addEventListener("click", () => showPhoto(photoIndex + 1));
photoDialog.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") showPhoto(photoIndex - 1);
  if (event.key === "ArrowRight") showPhoto(photoIndex + 1);
});

const shareButton = document.querySelector("#bagikan-undangan");
const shareDialog = document.querySelector("#dialog-bagikan");
const shareName = document.querySelector("#nama-penerima");
const shareLink = document.querySelector("#tautan-undangan");
const shareStatus = document.querySelector("#status-bagikan");
const shareWhatsApp = document.querySelector("#kirim-whatsapp");

function updateShareLink() {
  const inviteUrl = new URL(location.pathname, location.origin);
  const recipient = shareName.value.trim();
  if (recipient) inviteUrl.searchParams.set("to", recipient);
  shareLink.value = inviteUrl.href;

  const whatsAppUrl = new URL("https://wa.me/");
  whatsAppUrl.searchParams.set("text", "Undangan pernikahan Johan & Salwa\n" + inviteUrl.href);
  shareWhatsApp.href = whatsAppUrl.href;
  shareStatus.textContent = "";
}

shareButton.hidden = false;
shareButton.addEventListener("click", () => {
  shareName.value = "";
  updateShareLink();
  shareDialog.showModal();
});
shareName.addEventListener("input", updateShareLink);

document.querySelector("#salin-undangan").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(shareLink.value);
    shareStatus.textContent = "Link sudah disalin.";
  } catch {
    shareLink.focus();
    shareLink.select();
    shareStatus.textContent = "Link dipilih. Salin dari kolom di atas.";
  }
});
