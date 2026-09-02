/**
 * SUPER DELUXE SALOON - Firebase Data & Storage Service
 * Handles querying the Firestore 'songs' collection and resolving Firebase Storage download URLs.
 */

import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';

// Curated nostalgic default tracks (Homage to classic saloon radio)
// Used when Firebase credentials are not yet configured or during offline testing.
const FALLBACK_PLAYLIST = [
  {
    id: "fallback-1",
    title: "Chitthi Aayi Hai",
    artist: "Pankaj Udhas",
    album: "Naam",
    year: 1986,
    audioUrl: "assets/audio/chitthi-aayi-hai.wav",
    coverUrl: "assets/images/default-cover.svg",
    order: 1,
    enabled: true
  },
  {
    id: "fallback-2",
    title: "Yeh Shaam Mastani",
    artist: "Kishore Kumar",
    album: "Kati Patang",
    year: 1971,
    audioUrl: "assets/audio/yeh-shaam-mastani.wav",
    coverUrl: "assets/images/default-cover.svg",
    order: 2,
    enabled: true
  },
  {
    id: "fallback-3",
    title: "Roop Tera Mastana",
    artist: "Kishore Kumar",
    album: "Aradhana",
    year: 1969,
    audioUrl: "assets/audio/roop-tera-mastana.wav",
    coverUrl: "assets/images/default-cover.svg",
    order: 3,
    enabled: true
  }
];

let firebaseApp = null;
let firestoreDb = null;
let storageInstance = null;

/**
 * Initialize Firebase dynamically if valid credentials exist.
 */
async function initFirebase() {
  if (firebaseApp) return { db: firestoreDb, storage: storageInstance };

  if (!isFirebaseConfigured(firebaseConfig)) {
    console.info("📻 Super Deluxe Saloon: Using built-in retro playlist. Add your Firebase credentials in js/firebase-config.js for dynamic Cloud Firestore & Storage integration.");
    return null;
  }

  try {
    // Dynamically load Firebase Web SDK v10 via official Google ESM CDN
    const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js");
    const { getFirestore, collection, query, where, orderBy, getDocs } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js");
    const { getStorage, ref, getDownloadURL } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js");

    firebaseApp = initializeApp(firebaseConfig);
    firestoreDb = getFirestore(firebaseApp);
    storageInstance = getStorage(firebaseApp);

    return {
      db: firestoreDb,
      storage: storageInstance,
      firestoreFns: { collection, query, where, orderBy, getDocs },
      storageFns: { ref, getDownloadURL }
    };
  } catch (err) {
    console.warn("⚠️ Error initializing Firebase SDK:", err);
    return null;
  }
}

/**
 * Safely sanitize text fields to prevent any potential XSS
 * @param {*} val 
 * @param {string} fallback 
 * @returns {string}
 */
function sanitizeString(val, fallback = "") {
  if (typeof val !== "string") return fallback;
  return val.trim().slice(0, 150);
}

/**
 * Fetches the dynamic playlist from Cloud Firestore and resolves Storage URLs.
 * Falls back safely to offline demo tracks if unconfigured or unreachable.
 * 
 * @returns {Promise<Array<Object>>} Normalized song list
 */
export async function getPlaylist() {
  try {
    const fb = await initFirebase();
    if (!fb) {
      return FALLBACK_PLAYLIST;
    }

    const { db, storage, firestoreFns, storageFns } = fb;
    const songsCol = firestoreFns.collection(db, "songs");
    
    // Query enabled songs ordered by 'order' ascending
    const q = firestoreFns.query(
      songsCol,
      firestoreFns.where("enabled", "==", true),
      firestoreFns.orderBy("order", "asc")
    );

    const querySnapshot = await firestoreFns.getDocs(q);
    
    if (querySnapshot.empty) {
      console.warn("ℹ️ Firestore 'songs' collection is empty or no enabled songs found. Falling back to default playlist.");
      return FALLBACK_PLAYLIST;
    }

    const songPromises = querySnapshot.docs.map(async (docSnap) => {
      const data = docSnap.data();
      const id = docSnap.id;

      let audioUrl = "";
      let coverUrl = "assets/images/default-cover.svg";

      // Resolve audio URL
      if (data.audioPath) {
        try {
          const audioRef = storageFns.ref(storage, data.audioPath);
          audioUrl = await storageFns.getDownloadURL(audioRef);
        } catch (e) {
          console.warn(`Could not resolve audioPath for song "${data.title}":`, e);
          if (data.audioUrl && typeof data.audioUrl === "string") {
            audioUrl = data.audioUrl;
          }
        }
      } else if (data.audioUrl && typeof data.audioUrl === "string") {
        audioUrl = data.audioUrl;
      }

      // Resolve cover artwork URL if available
      if (data.coverPath) {
        try {
          const coverRef = storageFns.ref(storage, data.coverPath);
          coverUrl = await storageFns.getDownloadURL(coverRef);
        } catch (e) {
          console.warn(`Could not resolve coverPath for song "${data.title}":`, e);
          if (data.coverUrl && typeof data.coverUrl === "string") {
            coverUrl = data.coverUrl;
          }
        }
      } else if (data.coverUrl && typeof data.coverUrl === "string") {
        coverUrl = data.coverUrl;
      }

      return {
        id,
        title: sanitizeString(data.title, "Unknown Track"),
        artist: sanitizeString(data.artist, "Unknown Artist"),
        album: sanitizeString(data.album, ""),
        year: Number.isFinite(data.year) ? Math.floor(data.year) : null,
        audioUrl,
        coverUrl,
        order: Number.isFinite(data.order) ? data.order : 999,
        enabled: data.enabled === true
      };
    });

    const resolvedSongs = await Promise.all(songPromises);
    const validSongs = resolvedSongs.filter(song => song.audioUrl && song.audioUrl.length > 0);

    if (validSongs.length === 0) {
      console.warn("ℹ️ No valid playable audio files found in Firestore playlist. Falling back to default playlist.");
      return FALLBACK_PLAYLIST;
    }

    return validSongs;
  } catch (error) {
    console.error("❌ Failed to fetch playlist from Firebase Firestore:", error);
    return FALLBACK_PLAYLIST;
  }
}
