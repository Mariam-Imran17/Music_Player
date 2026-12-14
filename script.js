/* ===== Songs =====
   Apne gaane yahan add karein. src mein apni mp3 file ka path likhein
   (jaise "songs/song1.mp3"). Abhi demo links lage hain. */
const songs = [
  { id: 1, title: "Midnight Drive",  artist: "Neon Waves",   src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "Golden Hour",     artist: "Sunset Club",  src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "Paper Planes",    artist: "The Drifters", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
  { id: 4, title: "Lost in Static",  artist: "Echo Valley",  src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3" },
  { id: 5, title: "Slow Bloom",      artist: "Aria Moon",    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3" }
];

/* ===== Elements ===== */
const $ = id => document.getElementById(id);
const player = $("player"), audio = new Audio();
const titleEl = $("title"), artistEl = $("artist");
const playBtn = $("playBtn"), prevBtn = $("prev"), nextBtn = $("next");
const progress = $("progress"), curEl = $("currentTime"), durEl = $("duration");
const volume = $("volume"), muteBtn = $("muteBtn");
const autoplayToggle = $("autoplayToggle");
const favBtn = $("favBtn"), favCount = $("favCount");
const songList = $("songList"), emptyMsg = $("emptyMsg");
const listLabel = $("listLabel"), clearRecent = $("clearRecent");
const tabs = document.querySelectorAll(".tab");

/* ===== State (localStorage mein save hota hai) ===== */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let favorites = load("vinyl_favorites", []);   // [songId, ...]
let recent    = load("vinyl_recent", []);      // [{id, at}, ...] newest first
let autoplay  = load("vinyl_autoplay", true);
let currentIndex = 0;
let activeTab = "playlist";
const MAX_RECENT = 15;

/* ===== Helpers ===== */
const fmt = s => {
  if (!isFinite(s)) return "0:00";
  return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
};
const byId = id => songs.find(s => s.id === id);
const isFav = id => favorites.includes(id);

function timeAgo(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return m + " min ago";
  const h = Math.floor(m / 60);
  if (h < 24) return h + " hr ago";
  return Math.floor(h / 24) + " day ago";
}

const heartSVG = '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.1C1 8.8 2.7 5 6.3 5c2 0 3.5 1.1 4.2 2.3h3C14.2 6.1 15.7 5 17.7 5c3.6 0 5.3 3.8 3.9 6.9C19.5 16.4 12 21 12 21z"/></svg>';

/* ===== Favourites ===== */
function toggleFav(id) {
  favorites = isFav(id) ? favorites.filter(f => f !== id) : [id, ...favorites];
  save("vinyl_favorites", favorites);
  updateFavUI();
  renderList();
}

function updateFavUI() {
  const song = songs[currentIndex];
  favBtn.classList.toggle("active", isFav(song.id));
  favBtn.title = isFav(song.id) ? "Remove from favourites" : "Add to favourites";
  favCount.textContent = favorites.length;
}

/* ===== Recently played ===== */
function addRecent(id) {
  recent = recent.filter(r => r.id !== id);      // duplicate hatao
  recent.unshift({ id, at: Date.now() });        // sab se upar
  recent = recent.slice(0, MAX_RECENT);
  save("vinyl_recent", recent);
  if (activeTab === "recent") renderList();
}

clearRecent.addEventListener("click", () => {
  recent = [];
  save("vinyl_recent", recent);
  renderList();
});

/* ===== List rendering ===== */
function visibleItems() {
  if (activeTab === "favorites") return favorites.map(id => ({ song: byId(id) })).filter(x => x.song);
  if (activeTab === "recent")    return recent.map(r => ({ song: byId(r.id), at: r.at })).filter(x => x.song);
  return songs.map(song => ({ song }));
}

function renderList() {
  const items = visibleItems();
  songList.innerHTML = "";

  listLabel.textContent = { playlist: "All songs", favorites: "Your favourites", recent: "Last played" }[activeTab];
  clearRecent.hidden = !(activeTab === "recent" && recent.length);

  emptyMsg.hidden = items.length > 0;
  emptyMsg.textContent = activeTab === "favorites"
    ? "Abhi koi favourite nahi. Kisi gaane par ♥ dabayein."
    : "Abhi tak koi gaana nahi chala.";

  items.forEach(({ song, at }, i) => {
    const li = document.createElement("li");
    if (songs[currentIndex].id === song.id) li.classList.add("current");

    li.innerHTML = `
      <span class="row-index">${i + 1}</span>
      <div class="row-info">
        <div class="row-title"></div>
        <div class="row-artist"></div>
      </div>
      ${at ? `<span class="row-time">${timeAgo(at)}</span>` : ""}
      <button class="row-fav ${isFav(song.id) ? "active" : ""}" title="Favourite">${heartSVG}</button>`;
    li.querySelector(".row-title").textContent = song.title;
    li.querySelector(".row-artist").textContent = song.artist;

    li.addEventListener("click", () => { loadSong(songs.indexOf(song)); play(); });
    li.querySelector(".row-fav").addEventListener("click", e => {
      e.stopPropagation();
      toggleFav(song.id);
    });
    songList.appendChild(li);
  });
}

tabs.forEach(t => t.addEventListener("click", () => {
  tabs.forEach(x => x.classList.remove("active"));
  t.classList.add("active");
  activeTab = t.dataset.tab;
  renderList();
}));

/* ===== Playback ===== */
function loadSong(i) {
  currentIndex = (i + songs.length) % songs.length;
  const s = songs[currentIndex];
  audio.src = s.src;
  titleEl.textContent = s.title;
  artistEl.textContent = s.artist;
  progress.value = 0;
  curEl.textContent = "0:00";
  durEl.textContent = "0:00";
  updateFavUI();
  renderList();
}

function play() {
  audio.play().then(() => {
    player.classList.add("playing");
    addRecent(songs[currentIndex].id);
  }).catch(() => {});
}
function pause() { audio.pause(); player.classList.remove("playing"); }

playBtn.addEventListener("click", () => (audio.paused ? play() : pause()));
prevBtn.addEventListener("click", () => { loadSong(currentIndex - 1); play(); });
nextBtn.addEventListener("click", () => { loadSong(currentIndex + 1); play(); });
favBtn.addEventListener("click", () => toggleFav(songs[currentIndex].id));

audio.addEventListener("loadedmetadata", () => { durEl.textContent = fmt(audio.duration); });
audio.addEventListener("timeupdate", () => {
  if (audio.duration) progress.value = (audio.currentTime / audio.duration) * 100;
  curEl.textContent = fmt(audio.currentTime);
});
progress.addEventListener("input", () => {
  if (audio.duration) audio.currentTime = (progress.value / 100) * audio.duration;
});
audio.addEventListener("ended", () => {
  if (autoplay) { loadSong(currentIndex + 1); play(); }
  else pause();
});

/* ===== Volume & autoplay ===== */
volume.addEventListener("input", () => { audio.volume = volume.value / 100; audio.muted = audio.volume === 0; });
muteBtn.addEventListener("click", () => { audio.muted = !audio.muted; muteBtn.style.opacity = audio.muted ? .4 : 1; });

autoplayToggle.classList.toggle("on", autoplay);
autoplayToggle.addEventListener("click", () => {
  autoplay = !autoplay;
  autoplayToggle.classList.toggle("on", autoplay);
  save("vinyl_autoplay", autoplay);
});

/* ===== Init ===== */
audio.volume = volume.value / 100;
loadSong(0);