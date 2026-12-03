let currentTab = 'random', openedPlaylistId = null, currentTrackId = null;
let searchQuery = '', isRepeat = false, savedVolume = 0.8;

const audio = document.getElementById('audio');
const trackList = document.getElementById('trackList');
const playlistGrid = document.getElementById('playlistGrid');
const playlistBar = document.getElementById('playlistBar');
const plViewHeader = document.getElementById('plViewHeader');
const searchBar = document.getElementById('searchBar');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');

const tabRandom = document.getElementById('tabRandom');
const tabAll = document.getElementById('tabAll');
const tabLiked = document.getElementById('tabLiked');
const tabPlaylists = document.getElementById('tabPlaylists');

const curCover = document.getElementById('curCover');
const curTitle = document.getElementById('curTitle');
const curArtist = document.getElementById('curArtist');
const curLikeBtn = document.getElementById('curLikeBtn');
const playPauseBtn = document.getElementById('playPauseBtn');
const repeatBtn = document.getElementById('repeatBtn');
const progressWrap = document.getElementById('progressWrap');
const progressFill = document.getElementById('progressFill');
const timeText = document.getElementById('timeText');
const volSlider = document.getElementById('volSlider');
const muteBtn = document.getElementById('muteBtn');

curCover.src = defaultCover;
audio.volume = 0.8;

initDB(() => {
  renderView();
  updateBottomLike();
});

function switchTab(tab) {
  currentTab = tab;
  openedPlaylistId = null;
  [tabRandom, tabAll, tabLiked, tabPlaylists].forEach(b => b.classList.remove('active'));
  if (tab === 'random') tabRandom.classList.add('active');
  if (tab === 'all') tabAll.classList.add('active');
  if (tab === 'liked') tabLiked.classList.add('active');
  if (tab === 'playlists') tabPlaylists.classList.add('active');
  renderView();
}

tabRandom.onclick = () => switchTab('random');
tabAll.onclick = () => switchTab('all');
tabLiked.onclick = () => switchTab('liked');
tabPlaylists.onclick = () => switchTab('playlists');
document.getElementById('backToPlBtn').onclick = () => { openedPlaylistId = null; renderView(); };

searchInput.oninput = () => {
  searchQuery = searchInput.value.trim().toLowerCase();
  clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
  renderView();
};

clearSearchBtn.onclick = () => {
  searchInput.value = '';
  searchQuery = '';
  clearSearchBtn.style.display = 'none';
  renderView();
};

function getActiveList() {
  if (currentTab === 'all') {
    if (!searchQuery) return allTracks;
    return allTracks.filter(t => t.title.toLowerCase().includes(searchQuery) || t.artist.toLowerCase().includes(searchQuery));
  }
  if (currentTab === 'liked') return allTracks.filter(t => t.liked);
  if (currentTab === 'playlists' && openedPlaylistId !== null) {
    const pl = allPlaylists.find(p => p.id === openedPlaylistId);
    if (!pl) return [];
    const map = new Map(allTracks.map(t => [t.id, t]));
    return pl.trackIds.map(id => map.get(id)).filter(Boolean);
  }
  return allTracks;
}

function renderView() {
  waveView.style.display = 'none';
  searchBar.style.display = 'none';
  playlistBar.style.display = 'none';
  playlistGrid.style.display = 'none';
  plViewHeader.style.display = 'none';
  trackList.style.display = 'none';

  if (currentTab === 'random') {
    waveView.style.display = 'flex';
    renderWaveCard();
    return;
  }

  if (currentTab === 'playlists' && openedPlaylistId === null) {
    playlistBar.style.display = 'flex';
    playlistGrid.style.display = allPlaylists.length ? 'grid' : 'block';
    playlistGrid.innerHTML = allPlaylists.length ? '' : '<div class="empty">Пока нет плейлистов. Нажми «+ Создать плейлист».</div>';

    allPlaylists.forEach(pl => {
      const card = document.createElement('div');
      card.className = 'pl-card';
      card.innerHTML = `<img src="${pl.coverUrl}"><div class="pl-card-title">${pl.name}</div><div class="pl-card-count">Треков: ${pl.trackIds.length}</div>`;
      card.onclick = () => { openedPlaylistId = pl.id; renderView(); };
      playlistGrid.appendChild(card);
    });
    return;
  }

  if (currentTab === 'playlists' && openedPlaylistId !== null) {
    const pl = allPlaylists.find(p => p.id === openedPlaylistId);
    if (pl) {
      plViewHeader.style.display = 'flex';
      document.getElementById('plViewCover').src = pl.coverUrl;
      document.getElementById('plViewTitle').textContent = pl.name;
      document.getElementById('plViewCount').textContent = `Треков: ${pl.trackIds.length}`;
    }
  } else if (currentTab === 'all') {
    searchBar.style.display = 'flex';
  }

  trackList.style.display = 'flex';
  const list = getActiveList();
  trackList.innerHTML = '';

  if (!list.length) {
    trackList.innerHTML = `<div class="empty">${
      currentTab === 'all' && searchQuery ? 'Ничего не найдено.' :
      currentTab === 'liked' ? 'Нет лайкнутых треков.' :
      currentTab === 'playlists' ? 'В плейлисте пусто. Нажми ➕ рядом с треком во «Всей музыке».' :
      'Список пуст. Нажми жёлтый «+» сверху.'
    }</div>`;
    return;
  }

  list.forEach(t => {
    const div = document.createElement('div');
    div.className = `track ${t.id === currentTrackId ? 'active' : ''}`;
    div.innerHTML = `
      <img src="${t.coverUrl}">
      <div class="t-info"><div class="t-title">${t.title}</div><div class="t-artist">${t.artist}</div></div>
      <div class="t-actions">
        <button class="icon-btn add-pl" title="В плейлист">➕</button>
        <button class="like-btn" title="Нравится">${t.liked ? '❤️' : '🤍'}</button>
        <button class="icon-btn del-btn" title="Удалить">✕</button>
      </div>`;
    div.onclick = () => playTrack(t.id);
    div.querySelector('.add-pl').onclick = (e) => openPickPlaylist(t.id, e);
    div.querySelector('.like-btn').onclick = (e) => { e.stopPropagation(); dbToggleLike(t.id, () => { renderView(); updateBottomLike(); }); };
    div.querySelector('.del-btn').onclick = (e) => {
      e.stopPropagation();
      dbDeleteTrack(t.id, () => {
        if (currentTrackId === t.id) {
          audio.pause(); audio.src = ''; currentTrackId = null;
          curTitle.textContent = 'Ничего не играет'; curArtist.textContent = 'Выбери трек';
          curCover.src = defaultCover; playPauseBtn.textContent = '▶';
        }
        renderView(); updateBottomLike();
      });
    };
    trackList.appendChild(div);
  });
}

// Модальное окно добавления трека (+) с превью обложки
const addModal = document.getElementById('addModal');
const artistInput = document.getElementById('artistInput');
const titleInput = document.getElementById('titleInput');
const audioFile = document.getElementById('audioFile');
const coverFile = document.getElementById('coverFile');
const audioLabel = document.getElementById('audioLabel');
const coverLabel = document.getElementById('coverLabel');
const coverPreview = document.getElementById('coverPreview');

coverPreview.src = defaultCover;

function resetAddForm() {
  artistInput.value = '';
  titleInput.value = '';
  audioFile.value = '';
  coverFile.value = '';
  coverPreview.src = defaultCover;
  audioLabel.classList.remove('ready');
  coverLabel.classList.remove('ready');
  audioLabel.childNodes[0].textContent = '🎵 Аудио ';
  coverLabel.childNodes[0].textContent = '🖼️ Обложка ';
}

document.getElementById('openModalBtn').onclick = () => { resetAddForm(); addModal.classList.add('open'); };
document.getElementById('closeModalBtn').onclick = () => addModal.classList.remove('open');
addModal.onclick = (e) => { if (e.target === addModal) addModal.classList.remove('open'); };

audioFile.onchange = () => {
  if (audioFile.files[0]) {
    audioLabel.classList.add('ready');
    audioLabel.childNodes[0].textContent = '✅ Аудио ';
    if (!titleInput.value) titleInput.value = audioFile.files[0].name.replace(/\.[^/.]+$/, "");
  }
};

coverFile.onchange = () => {
  const file = coverFile.files[0];
  if (file) {
    coverLabel.classList.add('ready');
    coverLabel.childNodes[0].textContent = '✅ Обложка ';
    coverPreview.src = URL.createObjectURL(file);
  } else {
    coverPreview.src = defaultCover;
  }
};

document.getElementById('addBtn').onclick = () => {
  const file = audioFile.files[0];
  if (!file) return alert('Выбери аудиофайл!');
  dbAddTrack(titleInput.value.trim() || file.name, artistInput.value.trim() || 'Неизвестный исполнитель', file, coverFile.files[0] || null, () => {
    resetAddForm();
    addModal.classList.remove('open');
    renderView();
  });
};

// Окна плейлистов
const plModal = document.getElementById('plModal');
const plNameInput = document.getElementById('plNameInput');
const plCoverFile = document.getElementById('plCoverFile');
const plCoverLabel = document.getElementById('plCoverLabel');

document.getElementById('createPlBtn').onclick = () => plModal.classList.add('open');
document.getElementById('closePlModalBtn').onclick = () => plModal.classList.remove('open');
plModal.onclick = (e) => { if (e.target === plModal) plModal.classList.remove('open'); };

plCoverFile.onchange = () => {
  if (plCoverFile.files[0]) {
    plCoverLabel.classList.add('ready');
    plCoverLabel.childNodes[0].textContent = '✅ Обложка ';
  }
};

document.getElementById('savePlBtn').onclick = () => {
  const name = plNameInput.value.trim();
  if (!name) return alert('Введи название плейлиста!');
  dbCreatePlaylist(name, plCoverFile.files[0] || null, () => {
    plNameInput.value = ''; plCoverFile.value = '';
    plCoverLabel.classList.remove('ready');
    plCoverLabel.childNodes[0].textContent = '🖼️ Обложка ';
    plModal.classList.remove('open');
    renderView();
  });
};

document.getElementById('deletePlBtn').onclick = () => {
  if (openedPlaylistId === null) return;
  dbDeletePlaylist(openedPlaylistId, () => { openedPlaylistId = null; renderView(); });
};

const pickPlModal = document.getElementById('pickPlModal');
const pickPlList = document.getElementById('pickPlList');
document.getElementById('closePickModalBtn').onclick = () => pickPlModal.classList.remove('open');
pickPlModal.onclick = (e) => { if (e.target === pickPlModal) pickPlModal.classList.remove('open'); };

function openPickPlaylist(trackId, e) {
  e.stopPropagation();
  if (!allPlaylists.length) return alert('Сначала создай плейлист во вкладке «📁 Плейлисты»!');
  pickPlList.innerHTML = '';
  allPlaylists.forEach(pl => {
    const has = pl.trackIds.includes(trackId);
    const item = document.createElement('div');
    item.className = 'pick-pl-item';
    item.innerHTML = `<img src="${pl.coverUrl}"><div style="flex:1;font-weight:600;font-size:14px;">${pl.name}</div><span style="font-size:12px;color:${has ? '#ffcc00' : '#888'};">${has ? '✓ Добавлен' : '+ Добавить'}</span>`;
    item.onclick = () => {
      dbToggleTrackInPlaylist(pl.id, trackId, () => { pickPlModal.classList.remove('open'); renderView(); });
    };
    pickPlList.appendChild(item);
  });
  pickPlModal.classList.add('open');
}

// Управление плеером, повтор и громкость
curLikeBtn.onclick = () => {
  if (currentTrackId !== null) dbToggleLike(currentTrackId, () => { renderView(); updateBottomLike(); });
};

function updateBottomLike() {
  const cur = allTracks.find(t => t.id === currentTrackId);
  curLikeBtn.textContent = cur && cur.liked ? '❤️' : '🤍';
}

function playTrack(id) {
  const t = allTracks.find(x => x.id === id);
  if (!t) return;
  currentTrackId = id;
  audio.src = t.audioUrl;
  curCover.src = t.coverUrl;
  curTitle.textContent = t.title;
  curArtist.textContent = t.artist;
  audio.play();
  playPauseBtn.textContent = '⏸';
  renderView();
  updateBottomLike();
}

playPauseBtn.onclick = () => {
  if (!audio.src) return;
  if (audio.paused) { audio.play(); playPauseBtn.textContent = '⏸'; }
  else { audio.pause(); playPauseBtn.textContent = '▶'; }
  if (currentTab === 'random') renderWaveCard();
};

repeatBtn.onclick = () => {
  isRepeat = !isRepeat;
  repeatBtn.classList.toggle('active', isRepeat);
};

document.getElementById('prevBtn').onclick = () => {
  if (currentTab === 'random') { const n = pickRandomWaveTrack(); if (n) playTrack(n.id); return; }
  const list = getActiveList();
  const idx = list.findIndex(t => t.id === currentTrackId);
  if (idx !== -1 && list.length) playTrack(list[(idx - 1 + list.length) % list.length].id);
};

document.getElementById('nextBtn').onclick = () => {
  if (currentTab === 'random') { const n = pickRandomWaveTrack(); if (n) playTrack(n.id); return; }
  const list = getActiveList();
  const idx = list.findIndex(t => t.id === currentTrackId);
  if (idx !== -1 && list.length) playTrack(list[(idx + 1) % list.length].id);
};

audio.onended = () => {
  if (isRepeat && audio.src) { audio.currentTime = 0; audio.play(); return; }
  document.getElementById('nextBtn').click();
};

audio.ontimeupdate = () => {
  if (!audio.duration) return;
  progressFill.style.width = `${(audio.currentTime / audio.duration) * 100}%`;
  timeText.textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
};

progressWrap.onclick = (e) => {
  if (!audio.duration) return;
  const r = progressWrap.getBoundingClientRect();
  audio.currentTime = ((e.clientX - r.left) / r.width) * audio.duration;
};

function updateVolumeUI(val) {
  const pct = Math.round(val * 100);
  volSlider.value = val;
  volSlider.style.background = `linear-gradient(90deg, #ffcc00 ${pct}%, rgba(255, 255, 255, 0.18) ${pct}%)`;
  muteBtn.textContent = val === 0 ? '🔇' : '🔊';
}

volSlider.oninput = (e) => {
  const val = parseFloat(e.target.value);
  audio.volume = val;
  if (val > 0) savedVolume = val;
  updateVolumeUI(val);
};

muteBtn.onclick = () => {
  if (audio.volume > 0) { savedVolume = audio.volume; audio.volume = 0; updateVolumeUI(0); }
  else { audio.volume = savedVolume || 0.8; updateVolumeUI(audio.volume); }
};

function fmt(s) {
  if (isNaN(s)) return '0:00';
  return `${Math.floor(s / 60)}:${Math.floor(s % 60) < 10 ? '0' : ''}${Math.floor(s % 60)}`;
}
