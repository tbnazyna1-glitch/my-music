const defaultCover = "data:image/svg+xml,%3Csvg xmlns='http://w3.org' width='100' height='100'%3E%3Crect width='100' height='100' fill='%23222'/%3E%3Ctext x='50' y='58' font-size='35' text-anchor='middle' fill='%23666'%3E🎵%3C/text%3E%3C/svg%3E";
const defaultPlCover = "data:image/svg+xml,%3Csvg xmlns='http://w3.org' width='100' height='100'%3E%3Crect width='100' height='100' fill='%23252333'/%3E%3Ctext x='50' y='58' font-size='35' text-anchor='middle' fill='%23ffcc00'%3E📁%3C/text%3E%3C/svg%3E";

let db;
let allTracks = [];
let allPlaylists = [];

function initDB(callback) {
  const req = indexedDB.open('MusicApp_v1', 1);
  req.onupgradeneeded = (e) => {
    const d = e.target.result;
    d.createObjectStore('tracks', { keyPath: 'id', autoIncrement: true });
    d.createObjectStore('playlists', { keyPath: 'id', autoIncrement: true });
  };
  req.onsuccess = (e) => {
    db = e.target.result;
    loadAllData(callback);
  };
}

function loadAllData(callback) {
  const tx = db.transaction(['tracks', 'playlists'], 'readonly');
  const tReq = tx.objectStore('tracks').getAll();
  const pReq = tx.objectStore('playlists').getAll();

  tx.oncomplete = () => {
    allTracks = tReq.result.map(x => ({
      id: x.id,
      title: x.title,
      artist: x.artist,
      liked: !!x.liked,
      audioUrl: URL.createObjectURL(x.audioBlob),
      coverUrl: x.coverBlob ? URL.createObjectURL(x.coverBlob) : defaultCover
    }));

    allPlaylists = pReq.result.map(p => ({
      id: p.id,
      name: p.name,
      trackIds: p.trackIds || [],
      coverUrl: p.coverBlob ? URL.createObjectURL(p.coverBlob) : defaultPlCover
    }));

    if (callback) callback();
  };
}

function dbAddTrack(title, artist, audioBlob, coverBlob, onDone) {
  const tx = db.transaction('tracks', 'readwrite');
  tx.objectStore('tracks').add({ title, artist, liked: false, audioBlob, coverBlob });
  tx.oncomplete = () => loadAllData(onDone);
}

function dbDeleteTrack(id, onDone) {
  const tx = db.transaction('tracks', 'readwrite');
  tx.objectStore('tracks').delete(id);
  tx.oncomplete = () => loadAllData(onDone);
}

function dbToggleLike(id, onDone) {
  const tx = db.transaction('tracks', 'readwrite');
  const store = tx.objectStore('tracks');
  store.get(id).onsuccess = (e) => {
    const d = e.target.result;
    if (d) {
      d.liked = !d.liked;
      store.put(d);
    }
  };
  tx.oncomplete = () => loadAllData(onDone);
}

function dbCreatePlaylist(name, coverBlob, onDone) {
  const tx = db.transaction('playlists', 'readwrite');
  tx.objectStore('playlists').add({ name, trackIds: [], coverBlob });
  tx.oncomplete = () => loadAllData(onDone);
}

function dbDeletePlaylist(id, onDone) {
  const tx = db.transaction('playlists', 'readwrite');
  tx.objectStore('playlists').delete(id);
  tx.oncomplete = () => loadAllData(onDone);
}

function dbToggleTrackInPlaylist(plId, trackId, onDone) {
  const tx = db.transaction('playlists', 'readwrite');
  const store = tx.objectStore('playlists');
  store.get(plId).onsuccess = (e) => {
    const p = e.target.result;
    if (!p) return;
    const idx = p.trackIds.indexOf(trackId);
    if (idx === -1) p.trackIds.push(trackId);
    else p.trackIds.splice(idx, 1);
    store.put(p);
  };
  tx.oncomplete = () => loadAllData(onDone);
}
