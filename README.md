# Super Deluxe Saloon (Est. 1997) 💈📻

A production-grade, lightweight, single-page interactive website bringing to life the nostalgic atmosphere of an authentic 1990s/early-2000s Indian neighbourhood saloon paired with a vintage wooden music console (vinyl turntable + cassette deck) powered dynamically by Firebase Cloud Firestore & Cloud Storage.

---

## 🌟 Key Features

1. **Authentic Vintage Indian Saloon Scene**:
   - Barber actively shaving a customer with a straight razor.
   - Customers waiting, reading the Hindi newspaper (*Dainik Jagran*), and conversing.
   - Warm sepia/amber lighting, vintage mirrors, rate board, and period-accurate decor.
2. **Tactile Vintage Music Console**:
   - **Vinyl Turntable**: High-groove vinyl disc with 360° rotation and animated tonearm needle.
   - **Cassette Deck**: Dual-spool rotating reels with "SUPER DELUXE MIX" window.
   - **Mechanical Controls**: Brass rotary volume knob (supporting drag, wheel, touch & click), glowing illuminated Play/Pause master switch, seek/progress scrubber, and previous/next track buttons.
3. **Continuous Radio Audio Flow**:
   - Native progressive HTML5 Audio streaming (HTTP range requests, zero full-file pre-buffering).
   - Seamless auto-loop: when a song finishes, the next track starts automatically in an infinite loop without requiring user interaction.
   - Resilient playback: broken or inaccessible tracks are gracefully skipped without interrupting the experience.
4. **Dynamic Playlist via Firebase**:
   - Updates to tracks, covers, or sequence in Firestore instantly reflect on the website without redeploying frontend code.
   - Built-in nostalgic offline fallback playlist ensures immediate functionality during local development.
5. **Security & Performance**:
   - Production-grade read-only Firestore and Storage security rules.
   - Strict Content Security Policy (CSP).
   - XSS-safe DOM manipulation (`textContent` & attribute binding).
   - Zero heavyweight UI frameworks; 100% lightweight vanilla HTML5, CSS3, and JavaScript.

---

## 📁 Project Structure

```
superDeluxeSaloon/
├── index.html                  # Single-page semantic HTML5 entry point
├── css/
│   └── style.css               # Skeuomorphic vintage styling & GPU-accelerated animations
├── js/
│   ├── firebase-config.js      # Firebase Web SDK client configuration & validator
│   ├── firebase-service.js     # Firestore dynamic playlist fetcher & Storage URL resolver
│   ├── player.js               # Audio controller (state engine, radio loop, error handling)
│   └── app.js                  # UI binding, vinyl/cassette animations & rotary knob
├── assets/
│   ├── images/
│   │   ├── saloon-interior.jpg # Saloon environment backdrop
│   │   ├── vinyl-label.svg     # Super Deluxe Saloon vintage record center badge
│   │   └── default-cover.svg   # Vintage tape & LP artwork placeholder
│   └── audio/
│       ├── chitthi-aayi-hai.wav
│       ├── yeh-shaam-mastani.wav
│       └── roop-tera-mastana.wav
├── firestore.rules             # Production read-only Firestore security rules
├── storage.rules               # Production read-only Cloud Storage security rules
└── README.md                   # Setup documentation
```

---

## 🚀 Firebase Setup & Configuration

### 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** and name it (e.g. `super-deluxe-saloon`).
3. Complete the project creation steps.

### 2. Enable Cloud Firestore
1. In the left sidebar, navigate to **Build > Firestore Database**.
2. Click **Create database**.
3. Choose your database location and start in **Production mode**.

### 3. Enable Cloud Storage
1. In the left sidebar, navigate to **Build > Storage**.
2. Click **Get started** and accept the default bucket creation.

### 4. Register Web Application
1. In Project Settings (**Gear icon > Project settings > General**), scroll to **Your apps**.
2. Click the **Web** (`</>`) icon.
3. Register the app (e.g. `SuperDeluxeSaloonWeb`).
4. Copy the `firebaseConfig` object values into [`js/firebase-config.js`](js/firebase-config.js):

```javascript
export const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
```

### 5. Upload MP3 Audio & Artwork to Firebase Storage
Create the following folders in **Firebase Storage**:
- `music/`: Upload your MP3 audio files (e.g. `song-01.mp3`, `song-02.mp3`).
- `covers/`: (Optional) Upload WebP/JPG/PNG album artworks (e.g. `cover-01.webp`).

### 6. Populate Firestore `songs` Collection
In **Firestore Database**, create a collection named `songs`. Add documents with the following schema:

| Field | Type | Description | Example |
|---|---|---|---|
| `title` | `string` | Song title | `"Chitthi Aayi Hai"` |
| `artist` | `string` | Artist / Singer name | `"Pankaj Udhas"` |
| `album` | `string` | Album or Film name (optional) | `"Naam"` |
| `year` | `number` | Release year (optional) | `1986` |
| `audioPath` | `string` | Relative path in Firebase Storage | `"music/song-01.mp3"` |
| `coverPath` | `string` | Relative path in Firebase Storage (optional) | `"covers/song-01.webp"` |
| `order` | `number` | Playback sequence order (ascending) | `1` |
| `enabled` | `boolean` | Must be `true` for public playback | `true` |

> 💡 **Tip**: To add or reorder songs in the future, simply update Firestore documents. The website will automatically play the new playlist without requiring any code changes or redeployments!

### 7. Deploy Security Rules

#### Firestore Rules
Deploy [`firestore.rules`](firestore.rules) using the Firebase CLI (`firebase deploy --only firestore:rules`) or by pasting into the Firebase Console **Firestore > Rules** tab:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /songs/{songId} {
      allow read: if resource.data.enabled == true;
      allow write: if false;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

#### Storage Rules
Deploy [`storage.rules`](storage.rules) using the Firebase CLI (`firebase deploy --only storage`) or by pasting into the Firebase Console **Storage > Rules** tab:
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /music/{allPaths=**} {
      allow read: if true;
      allow write: if false;
    }
    match /covers/{allPaths=**} {
      allow read: if true;
      allow write: if false;
    }
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

---

## 💻 Running Locally

Because ES Modules and audio streaming require an HTTP origin, run a lightweight local web server:

```bash
# Using Python
python3 -m http.server 8000

# Or using Node.js / npx
npx serve .
```

Open `http://localhost:8000` in your browser.

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` or `K` | Toggle Play / Pause |
| `Left Arrow` / `J` | Seek backward 5 seconds (`Shift + Left Arrow` for previous track) |
| `Right Arrow` / `L` | Seek forward 5 seconds (`Shift + Right Arrow` for next track) |
| `Up Arrow` | Increase volume (+5%) |
| `Down Arrow` | Decrease volume (-5%) |
| `M` | Mute / Unmute audio |

---

## 🔒 Security Audit Checklist

- [x] **No Exposed Backend Secrets**: Admin SDK keys and Service Account JSON are completely excluded from frontend code.
- [x] **Strict Read-Only Rules**: Public client writes and deletes are rejected at both Firestore and Storage levels.
- [x] **XSS Prevention**: Metadata rendered via `textContent` and sanitization routines; no dynamic `eval` or unsafe code evaluation.
- [x] **Content Security Policy (CSP)**: Strict CSP meta configuration protecting against unauthorized script origins.
- [x] **Accessible & Lightweight**: Native HTML5 audio progressive buffering with responsive layouts and `prefers-reduced-motion` compliance.