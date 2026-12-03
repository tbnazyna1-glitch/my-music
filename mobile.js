const fullPlayer = document.getElementById('fullPlayer');
const fpCover = document.getElementById('fpCover');
const fpTitle = document.getElementById('fpTitle');
const fpArtist = document.getElementById('fpArtist');
const fpLikeBtn = document.getElementById('fpLikeBtn');
const fpSeek = document.getElementById('fpSeek');
const fpCurTime = document.getElementById('fpCurTime');
const fpDurTime = document.getElementById('fpDurTime');
const fpPlayBtn = document.getElementById('fpPlayBtn');
const fpRepeatBtn = document.getElementById('fpRepeatBtn');

fpCover.src = defaultCover;

// Открытие полноэкранного плеера по нажатию на левую часть нижнего мини-плеера
document.querySelector('.player-left').onclick = () => {
  if (currentTrackId !== null) {
    syncFullPlayer();
    fullPlayer.classList.add('open');
  }
};

document.getElementById('closeFpBtn').onclick = () => fullPlayer.classList.remove('open');

// Закрытие полноэкранного плеера свайпом пальца вниз
let touchStartY = 0;
fullPlayer.addEventListener('touchstart', (e) => {
  touchStartY = e.touches[0].clientY;
}, { passive: true });

fullPlayer.addEventListener('touchend', (e) => {
  const deltaY = e.changedTouches[0].clientY - touchStartY;
  if (deltaY > 90) fullPlayer.classList.remove('open');
}, { passive: true });

// Синхронизация данных и кнопок полноэкранного плеера
function syncFullPlayer() {
  const t = allTracks.find(x => x.id === currentTrackId);
  if (!t) return;
  fpCover.src = t.coverUrl;
  fpTitle.textContent = t.title;
  fpArtist.textContent = t.artist;
  fpLikeBtn.textContent = t.liked ? '❤️' : '🤍';
  fpPlayBtn.textContent = audio.paused ? '▶' : '⏸';
  fpRepeatBtn.classList.toggle('active', isRepeat);
  updateMediaSession(t);
}

// Управление с экрана блокировки Android / Infinix и кнопок гарнитуры
function updateMediaSession(track) {
  if (!('mediaSession' in navigator) || !track) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: track.artist,
    artwork: [{ src: track.coverUrl, sizes: '512x512', type: 'image/png' }]
  });
  navigator.mediaSession.setActionHandler('play', () => {
    audio.play();
    playPauseBtn.textContent = '⏸';
    fpPlayBtn.textContent = '⏸';
  });
  navigator.mediaSession.setActionHandler('pause', () => {
    audio.pause();
    playPauseBtn.textContent = '▶';
    fpPlayBtn.textContent = '▶';
  });
  navigator.mediaSession.setActionHandler('previoustrack', () => document.getElementById('prevBtn').click());
  navigator.mediaSession.setActionHandler('nexttrack', () => document.getElementById('nextBtn').click());
}

// Перехватываем запуск трека, чтобы обновлять полноэкранный плеер и шторку
const originalPlayTrack = playTrack;
playTrack = function(id) {
  originalPlayTrack(id);
  syncFullPlayer();
};

// Кнопки внутри полноэкранного плеера
fpPlayBtn.onclick = () => playPauseBtn.click();
document.getElementById('fpPrevBtn').onclick = () => document.getElementById('prevBtn').click();
document.getElementById('fpNextBtn').onclick = () => document.getElementById('nextBtn').click();

fpRepeatBtn.onclick = () => {
  repeatBtn.click();
  fpRepeatBtn.classList.toggle('active', isRepeat);
};

fpLikeBtn.onclick = () => {
  if (currentTrackId !== null) {
    dbToggleLike(currentTrackId, () => {
      renderView();
      updateBottomLike();
      syncFullPlayer();
    });
  }
};

// Обновление ползунка перемотки в полноэкранном режиме
audio.addEventListener('timeupdate', () => {
  if (!audio.duration) return;
  const pct = (audio.currentTime / audio.duration) * 100;
  fpSeek.value = pct;
  fpSeek.style.background = `linear-gradient(90deg, #ffcc00 ${pct}%, rgba(255, 255, 255, 0.16) ${pct}%)`;
  fpCurTime.textContent = fmt(audio.currentTime);
  fpDurTime.textContent = fmt(audio.duration);
});

audio.addEventListener('play', () => { fpPlayBtn.textContent = '⏸'; });
audio.addEventListener('pause', () => { fpPlayBtn.textContent = '▶'; });

fpSeek.oninput = () => {
  if (audio.duration) {
    audio.currentTime = (fpSeek.value / 100) * audio.duration;
  }
};
