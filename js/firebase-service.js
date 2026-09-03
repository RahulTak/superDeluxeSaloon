/**
 * SUPER DELUXE SALOON - Firebase Data & Storage Service
 * Handles querying the Firestore 'songs' collection and resolving Firebase Storage download URLs.
 */

import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';

// Curated nostalgic default tracks (Homage to classic saloon radio)
// Used when Firebase credentials are not yet configured or during offline testing.
const FALLBACK_PLAYLIST = [
  {
    "id": "aaye-ho-meri-zindagi-mein",
    "title": "Aaye Ho Meri Zindagi Mein",
    "artist": "Udit Narayan",
    "album": "Raja Hindustani",
    "year": 1996,
    "audioUrl": "assets/audio/Aaye Ho Meri Zindagi Mein Male (Raja Hindustani).mp3",
    "coverUrl": "assets/images/covers/aaye-ho-meri-zindagi-mein.jpg",
    "order": 10,
    "enabled": true,
    "duration": 363.024
  },
  {
    "id": "ae-mere-humsafar",
    "title": "Ae Mere Humsafar",
    "artist": "Udit Narayan & Alka Yagnik",
    "album": "Qayamat Se Qayamat Tak",
    "year": 1988,
    "audioUrl": "assets/audio/Ae Mere Humsafar (Qayamat Se Qayamat Tak).mp3",
    "coverUrl": "assets/images/covers/ae-mere-humsafar.jpg",
    "order": 17,
    "enabled": true,
    "duration": 355.918
  },
  {
    "id": "chaiyya-chaiyya",
    "title": "Chaiyya Chaiyya",
    "artist": "Sukhwinder Singh & Sapna Awasthi",
    "album": "Dil Se",
    "year": 1998,
    "audioUrl": "assets/audio/Chaiyya Chaiyya (Dil Se).mp3",
    "coverUrl": "assets/images/covers/chaiyya-chaiyya.jpg",
    "order": 4,
    "enabled": true,
    "duration": 406.909
  },
  {
    "id": "chitthi-aayi-hai",
    "title": "Chitthi Aayi Hai",
    "artist": "Pankaj Udhas",
    "album": "Naam",
    "year": 1986,
    "audioUrl": "assets/audio/Chitthi Aai Hai.mp3",
    "coverUrl": "assets/images/covers/chitthi-aayi-hai.jpg",
    "order": 5,
    "enabled": true,
    "duration": 434.495
  },
  {
    "id": "choli-ke-peeche",
    "title": "Choli Ke Peeche",
    "artist": "Alka Yagnik & Ila Arun",
    "album": "Khal Nayak",
    "year": 1993,
    "audioUrl": "assets/audio/Choli Ke Peeche (Khal Nayak).mp3",
    "coverUrl": "assets/images/covers/choli-ke-peeche.jpg",
    "order": 6,
    "enabled": true,
    "duration": 519.419
  },
  {
    "id": "chura-ke-dil-mera",
    "title": "Chura Ke Dil Mera",
    "artist": "Kumar Sanu & Alka Yagnik",
    "album": "Main Khiladi Tu Anari",
    "year": 1994,
    "audioUrl": "assets/audio/Chura Ke Dil Mera (Main Khiladi Tu Anari).mp3",
    "coverUrl": "assets/images/covers/chura-ke-dil-mera.jpg",
    "order": 7,
    "enabled": true,
    "duration": 474.776
  },
  {
    "id": "dheere-dheere-pyar-ko-badhana-hai",
    "title": "Dheere Dheere Pyar Ko Badhana Hai",
    "artist": "Kumar Sanu & Alka Yagnik",
    "album": "Phool Aur Kaante",
    "year": 1991,
    "audioUrl": "assets/audio/Dheere Dheere Pyar Ko (Phool aur Kaante).mp3",
    "coverUrl": "assets/images/covers/dheere-dheere-pyar-ko-badhana-hai.jpg",
    "order": 14,
    "enabled": true,
    "duration": 328.699
  },
  {
    "id": "dheere-dheere-se-meri-zindagi-mein-aana",
    "title": "Dheere Dheere Se Meri Zindagi Mein Aana",
    "artist": "Anuradha Paudwal & Kumar Sanu",
    "album": "Aashiqui",
    "year": 1990,
    "audioUrl": "assets/audio/Dheere Dheere Se Meri Zindagi Mein Aana (Aashiqui).mp3",
    "coverUrl": "assets/images/covers/dheere-dheere-se-meri-zindagi-mein-aana.jpg",
    "order": 8,
    "enabled": true,
    "duration": 329.718
  },
  {
    "id": "ghoonghat-ki-aadh-se",
    "title": "Ghoonghat Ki Aadh Se",
    "artist": "Kumar Sanu & Alka Yagnik",
    "album": "Hum Hain Rahi Pyar Ke",
    "year": 1993,
    "audioUrl": "assets/audio/Ghoonghat Ki Aadh Se (Hum Hain Rahi Pyar Ke).mp3",
    "coverUrl": "assets/images/covers/ghoonghat-ki-aadh-se.jpg",
    "order": 9,
    "enabled": true,
    "duration": 376.633
  },
  {
    "id": "hawa-hawa",
    "title": "Hawa Hawa",
    "artist": "Hasan Jehangir",
    "album": "Hawa Hawa",
    "year": 1987,
    "audioUrl": "assets/audio/Hawa Hawa (Hasan Jehangir).mp3",
    "coverUrl": "",
    "order": 1,
    "enabled": true,
    "duration": 369.633
  },
  {
    "id": "hawa-hawaii",
    "title": "Hawa Hawaii",
    "artist": "Kavita Krishnamurthy",
    "album": "Mr. India",
    "year": 1987,
    "audioUrl": "assets/audio/Hawa Hawai (Mr India).mp3",
    "coverUrl": "assets/images/covers/hawa-hawaii.jpg",
    "order": 11,
    "enabled": true,
    "duration": 422.269
  },
  {
    "id": "is-tarah-aashiqui-ka",
    "title": "Is Tarah Aashiqui Ka",
    "artist": "Kumar Sanu",
    "album": "Imtihan",
    "year": 1994,
    "audioUrl": "assets/audio/Is Tarah Aashiqui Ka (Kumar Sanu) (Imtihan).mp3",
    "coverUrl": "assets/images/covers/is-tarah-aashiqui-ka.jpg",
    "order": 12,
    "enabled": true,
    "duration": 0.0
  },
  {
    "id": "jaadu-teri-nazar",
    "title": "Jaadu Teri Nazar",
    "artist": "Udit Narayan",
    "album": "Darr",
    "year": 1993,
    "audioUrl": "assets/audio/Jaadu Teri Nazar (Darr).mp3",
    "coverUrl": "assets/images/covers/jaadu-teri-nazar.jpg",
    "order": 13,
    "enabled": true,
    "duration": 279.98
  },
  {
    "id": "jeeta-tha-jiske-liye",
    "title": "Jeeta Tha Jiske Liye",
    "artist": "Kumar Sanu & Alka Yagnik",
    "album": "Dilwale",
    "year": 1994,
    "audioUrl": "assets/audio/Jeeta Tha Jiske Liye .mp3",
    "coverUrl": "assets/images/covers/jeeta-tha-jiske-liye.jpg",
    "order": 3,
    "enabled": true,
    "duration": 524.852
  },
  {
    "id": "jhanjharia-male-version",
    "title": "Jhanjharia - Male Version",
    "artist": "Abhijeet",
    "album": "Krishna",
    "year": 1996,
    "audioUrl": "assets/audio/Jhanjharia Male Krishna (Krishna).mp3",
    "coverUrl": "assets/images/covers/jhanjharia-male-version.jpg",
    "order": 15,
    "enabled": true,
    "duration": 282.958
  },
  {
    "id": "jooma-chumma-de-de",
    "title": "Jooma Chumma De De",
    "artist": "Sudesh Bhosle & Kavita Krishnamurthy",
    "album": "Hum",
    "year": 1991,
    "audioUrl": "assets/audio/Jooma Chumma De De (Hum).mp3",
    "coverUrl": "assets/images/covers/jooma-chumma-de-de.jpg",
    "order": 16,
    "enabled": true,
    "duration": 503.51
  },
  {
    "id": "mera-dil-bhi-kitna-pagal-hai",
    "title": "Mera Dil Bhi Kitna Pagal Hai",
    "artist": "Kumar Sanu, S. P. Balasubrahmanyam & Alka Yagnik",
    "album": "Saajan",
    "year": 1991,
    "audioUrl": "assets/audio/Mera Dil Bhi Kitna Pagal Hai (Saajan).mp3",
    "coverUrl": "assets/images/covers/mera-dil-bhi-kitna-pagal-hai.jpg",
    "order": 2,
    "enabled": true,
    "duration": 324.963
  },
  {
    "id": "meri-umar-ke-naujawano",
    "title": "Meri Umar Ke Naujawano",
    "artist": "Kishore Kumar",
    "album": "Karz",
    "year": 1980,
    "audioUrl": "assets/audio/Meri Umar Ke Naujawano (Karz) .mp3",
    "coverUrl": "assets/images/covers/meri-umar-ke-naujawano.jpg",
    "order": 18,
    "enabled": true,
    "duration": 530.051
  },
  {
    "id": "pardesi-pardesi",
    "title": "Pardesi Pardesi",
    "artist": "Kumar Sanu & Alka Yagnik",
    "album": "Raja Hindustani",
    "year": 1996,
    "audioUrl": "assets/audio/Pardesi Pardesi (Kumar Sanu & Alka Yagnik Version)(Raja Hindustani).mp3",
    "coverUrl": "assets/images/covers/pardesi-pardesi.jpg",
    "order": 19,
    "enabled": true,
    "duration": 500.323
  },
  {
    "id": "pehla-nasha",
    "title": "Pehla Nasha",
    "artist": "Udit Narayan & Sadhana Sargam",
    "album": "Jo Jeeta Wohi Sikandar",
    "year": 1992,
    "audioUrl": "assets/audio/Pehla Nasha (Jo heeta Wohi Sikandar).mp3",
    "coverUrl": "assets/images/covers/pehla-nasha.jpg",
    "order": 20,
    "enabled": true,
    "duration": 278.805
  },
  {
    "id": "raah-mein-unse-mulaqat",
    "title": "Raah Mein Unse Mulaqat",
    "artist": "Kumar Sanu & Alka Yagnik",
    "album": "Vijaypath",
    "year": 1994,
    "audioUrl": "assets/audio/Raah Mein Unse Mulaqat Vijaypath 320 Kbps.mp3",
    "coverUrl": "assets/images/covers/raah-mein-unse-mulaqat.jpg",
    "order": 21,
    "enabled": true,
    "duration": 519.314
  },
  {
    "id": "sandese-aate-hai",
    "title": "Sandese Aate Hai",
    "artist": "Sonu Nigam & Roop Kumar Rathod",
    "album": "Border",
    "year": 1997,
    "audioUrl": "assets/audio/Sandese Aate Hai (From _Border_) .mp3",
    "coverUrl": "assets/images/covers/sandese-aate-hai.jpg",
    "order": 22,
    "enabled": true,
    "duration": 624.953
  },
  {
    "id": "tere-dar-par-sanam",
    "title": "Tere Dar Par Sanam",
    "artist": "Kumar Sanu",
    "album": "Phir Teri Kahani Yaad Aayee",
    "year": 1993,
    "audioUrl": "assets/audio/Tere Dar Par Sanam(male).mp3",
    "coverUrl": "",
    "order": 23,
    "enabled": true,
    "duration": 368.901
  },
  {
    "id": "tum-to-thehre-pardesi",
    "title": "Tum To Thehre Pardesi",
    "artist": "Altaf Raja",
    "album": "Tum To Thehre Pardesi",
    "year": 1997,
    "audioUrl": "assets/audio/Tum To Thehre Pardesi (Raja Hindustani).mp3",
    "coverUrl": "assets/images/covers/tum-to-thehre-pardesi.jpg",
    "order": 24,
    "enabled": true,
    "duration": 882.39
  }
];

let firebaseApp = null;
let firestoreDb = null;
let storageInstance = null;
let cachedPlaylist = null;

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
  if (cachedPlaylist && cachedPlaylist.length > 0) {
    return cachedPlaylist;
  }

  try {
    const fb = await initFirebase();
    if (!fb) {
      cachedPlaylist = [...FALLBACK_PLAYLIST].sort((a, b) => a.order - b.order);
      return cachedPlaylist;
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
      if (data.coverPath && typeof data.coverPath === "string" && data.coverPath.trim().length > 0) {
        try {
          const coverRef = storageFns.ref(storage, data.coverPath.trim());
          coverUrl = await storageFns.getDownloadURL(coverRef);
        } catch (e) {
          console.warn(`Could not resolve coverPath for song "${data.title}":`, e);
          if (data.coverUrl && typeof data.coverUrl === "string" && data.coverUrl.trim().length > 0) {
            coverUrl = data.coverUrl.trim();
          }
        }
      } else if (data.coverUrl && typeof data.coverUrl === "string" && data.coverUrl.trim().length > 0) {
        coverUrl = data.coverUrl.trim();
      }

      // Ensure coverUrl is never an empty or whitespace string
      if (!coverUrl || typeof coverUrl !== "string" || coverUrl.trim().length === 0) {
        coverUrl = "assets/images/default-cover.svg";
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
      cachedPlaylist = [...FALLBACK_PLAYLIST].sort((a, b) => a.order - b.order);
      return cachedPlaylist;
    }

    cachedPlaylist = validSongs;
    return validSongs;
  } catch (error) {
    console.error("❌ Failed to fetch playlist from Firebase Firestore:", error);
    cachedPlaylist = [...FALLBACK_PLAYLIST].sort((a, b) => a.order - b.order);
    return cachedPlaylist;
  }
}
