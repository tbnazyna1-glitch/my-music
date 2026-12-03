const waveView = document.getElementById('waveView');
const waveCover = document.getElementById('waveCover');
const waveTitle = document.getElementById('waveTitle');
const waveArtist = document.getElementById('waveArtist');
const waveLikeBtn = document.getElementById('waveLikeBtn');
const waveNextBtn = document.getElementById('waveNextBtn');
const waveAddPlBtn = document.getElementById('waveAddPlBtn');

let waveTrackId = null;

function pickRandomWaveTrack() {
  if (!allTracks.length) {
    waveTrackId = null;
    return null;
  }
  if (allTracks.length === 1) {
    waveTrackId = allTracks[0].id;
    return allTracks[0];
  }
  const pool = allTracks.filter(t => t.id !== waveTrackId);
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  waveTrackId = chosen.id;
  return chosen;
}

function renderWaveCard() {
  if (!allTracks.length) {
    waveCover.src = defaultCover;
    waveTitle.textContent = 'Нет треков';
    waveArtist.textContent = 'Нажми +, чтобы добавить музыку';
    waveLikeBtn.textContent = '🤍';
    waveNextBtn.textContent = '▶ Включить рандом';
    return;
  }

  let track = allTracks.find(t => t.id === currentTrackId) || allTracks.find(t => t.id === waveTrackId);
  if (!track) track = pickRandomWaveTrack();

  waveTrackId = track.id;
  waveCover.src = track.coverUrl;
  waveTitle.textContent = track.title;
  waveArtist.textContent = track.artist;
  waveLikeBtn.textContent = track.liked ? '❤️' : '🤍';
  waveNextBtn.textContent = currentTrackId === track.id && !audio.paused
    ? '🎲 Следующий рандом'
    : '▶ Слушать трек';
}

waveNextBtn.onclick = () => {
  if (!allTracks.length) return alert('Сначала добавь хотя бы одну песню через «+»!');
  if (waveTrackId !== null && currentTrackId !== waveTrackId) {
    playTrack(waveTrackId);
  } else {
    const next = pickRandomWaveTrack();
    if (next) playTrack(next.id);
  }
};

waveLikeBtn.onclick = () => {
  if (waveTrackId !== null) {
    dbToggleLike(waveTrackId, () => {
      renderView();
      updateBottomLike();
    });
  }
};

waveAddPlBtn.onclick = (e) => {
  if (waveTrackId !== null) openPickPlaylist(waveTrackId, e);
};
