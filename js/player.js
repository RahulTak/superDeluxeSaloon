/**
 * SUPER DELUXE SALOON - Dedicated Audio Player Controller
 * 
 * Manages native HTML5 audio progressive streaming, playlist tracking,
 * continuous radio looping, seeking, volume persistence, and state transitions.
 */

export const PlayerState = {
  IDLE: "IDLE",
  LOADING: "LOADING",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  BUFFERING: "BUFFERING",
  ERROR: "ERROR"
};

const STORAGE_KEY_VOLUME = "superDeluxeVolume";

export class SaloonAudioPlayer {
  constructor() {
    this.audio = new Audio();
    this.audio.preload = "none";
    
    this.playlist = [];
    this.currentIndex = 0;
    this.state = PlayerState.IDLE;
    this.userHasInteracted = false;
    this.failedTrackIds = new Set();
    this.listeners = new Set();

    // Load persisted volume safely
    this.volume = this.loadPersistedVolume();
    this.audio.volume = this.volume;

    this.initAudioEvents();
    this.initMediaSession();
  }

  /**
   * Safe retrieval and validation of volume from localStorage.
   */
  loadPersistedVolume() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_VOLUME);
      if (stored !== null) {
        const val = parseFloat(stored);
        if (Number.isFinite(val) && val >= 0 && val <= 1) {
          return val;
        }
      }
    } catch (e) {
      // Ignore storage access errors in strict environments
    }
    return 0.75; // Default warm saloon volume level
  }

  /**
   * Safe persistence of volume in localStorage.
   */
  savePersistedVolume(val) {
    try {
      localStorage.setItem(STORAGE_KEY_VOLUME, val.toString());
    } catch (e) {
      // Silently fail if localStorage is restricted
    }
  }

  /**
   * Set up native HTML5 Audio listeners.
   */
  initAudioEvents() {
    this.audio.addEventListener("loadstart", () => {
      this.setState(PlayerState.LOADING);
    });

    this.audio.addEventListener("canplay", () => {
      if (this.state === PlayerState.LOADING) {
        if (!this.audio.paused) {
          this.setState(PlayerState.PLAYING);
        }
      }
    });

    this.audio.addEventListener("play", () => {
      this.setState(PlayerState.PLAYING);
      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "playing";
      }
      this.updateMediaSessionPosition();
    });

    this.audio.addEventListener("playing", () => {
      this.setState(PlayerState.PLAYING);
      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "playing";
      }
      this.updateMediaSessionPosition();
    });

    this.audio.addEventListener("pause", () => {
      if (this.state !== PlayerState.LOADING && this.state !== PlayerState.ERROR) {
        this.setState(PlayerState.PAUSED);
      }
      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "paused";
      }
      this.updateMediaSessionPosition();
    });

    this.audio.addEventListener("waiting", () => {
      this.setState(PlayerState.BUFFERING);
    });

    this.audio.addEventListener("timeupdate", () => {
      this.notify("timeupdate", {
        currentTime: this.audio.currentTime,
        duration: this.audio.duration || 0,
        progress: this.audio.duration ? (this.audio.currentTime / this.audio.duration) * 100 : 0
      });
    });

    this.audio.addEventListener("durationchange", () => {
      this.notify("durationchange", {
        duration: this.audio.duration || 0
      });
      this.updateMediaSessionPosition();
    });

    // Continuous Radio Mode: Loop to next track upon track completion
    this.audio.addEventListener("ended", () => {
      const completedTrack = this.getCurrentTrack();
      console.log("📻 Track ended. Moving to next record in radio loop...");
      this.notify("trackended", { track: completedTrack });
      this.next(true);
    });

    this.audio.addEventListener("error", (e) => {
      const currentTrack = this.getCurrentTrack();
      console.warn("⚠️ Audio playback error encountered for track:", currentTrack?.title, e);
      
      if (currentTrack) {
        this.failedTrackIds.add(currentTrack.id);
      }

      this.setState(PlayerState.ERROR);

      // Gracefully advance to next track if available
      if (this.playlist.length > 1 && this.failedTrackIds.size < this.playlist.length) {
        setTimeout(() => {
          this.next(this.userHasInteracted);
        }, 1200);
      } else {
        this.notify("allFailed", {});
      }
    });
  }

  /**
   * Set new playlist and load initial track metadata.
   */
  setPlaylist(songs) {
    if (!Array.isArray(songs) || songs.length === 0) return;
    console.log("🎵 Songs received:", songs);
  console.table(songs);
    this.playlist = songs;
    this.currentIndex = 0;
    this.failedTrackIds.clear();
    this.loadCurrentTrack(false);
  }

  /**
   * Get the current active song object.
   */
  getCurrentTrack() {
    if (!this.playlist || this.playlist.length === 0) return null;
    return this.playlist[this.currentIndex] || null;
  }

  /**
   * Set up Media Session API for mobile lock screen & background audio.
   */
  initMediaSession() {
    if (!("mediaSession" in navigator)) return;

    const actionHandlers = [
      ["play", () => {
        this.play().catch(() => {});
      }],
      ["pause", () => {
        this.pause();
      }],
      ["previoustrack", () => {
        this.previous(true);
      }],
      ["nexttrack", () => {
        this.next(true);
      }],
      ["seekto", (details) => {
        if (details && typeof details.seekTime === "number" && Number.isFinite(details.seekTime)) {
          if (details.fastSeek && typeof this.audio.fastSeek === "function") {
            this.audio.fastSeek(details.seekTime);
          } else {
            this.audio.currentTime = details.seekTime;
          }
          this.updateMediaSessionPosition();
        }
      }],
      ["seekbackward", (details) => {
        const skip = (details && details.seekOffset) || 10;
        this.audio.currentTime = Math.max(0, this.audio.currentTime - skip);
        this.updateMediaSessionPosition();
      }],
      ["seekforward", (details) => {
        const skip = (details && details.seekOffset) || 10;
        const dur = this.audio.duration || 0;
        this.audio.currentTime = dur > 0 ? Math.min(dur, this.audio.currentTime + skip) : this.audio.currentTime + skip;
        this.updateMediaSessionPosition();
      }],
      ["stop", () => {
        this.pause();
      }]
    ];

    for (const [action, handler] of actionHandlers) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch (e) {
        // Safe skip if an action is unsupported by the platform
      }
    }
  }

  /**
   * Update navigator.mediaSession.metadata using existing track properties.
   * Uses existing album artwork URL where available; safely omits it if not available.
   * @param {Object} track
   */
  updateMediaSessionMetadata(track) {
    if (!("mediaSession" in navigator)) return;

    if (!track) {
      try {
        navigator.mediaSession.metadata = null;
      } catch (e) {}
      return;
    }

    const title = track.title || "Vintage Saloon Radio";
    const artist = track.artist || "Super Deluxe Saloon";
    const album = track.album || "Super Deluxe Mix";

    // Use existing artwork URL if present, safely omit if not available
    const artwork = [];
    if (track.coverUrl && typeof track.coverUrl === "string" && track.coverUrl.trim().length > 0) {
      try {
        const absoluteCoverUrl = new URL(track.coverUrl.trim(), window.location.href).href;
        artwork.push(
          { src: absoluteCoverUrl, sizes: "96x96" },
          { src: absoluteCoverUrl, sizes: "128x128" },
          { src: absoluteCoverUrl, sizes: "192x192" },
          { src: absoluteCoverUrl, sizes: "256x256" },
          { src: absoluteCoverUrl, sizes: "384x384" },
          { src: absoluteCoverUrl, sizes: "512x512" }
        );
      } catch (e) {
        // If URL parsing fails, safely omit artwork
      }
    }

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist,
        album,
        artwork
      });
    } catch (e) {
      console.warn("Could not assign MediaSession metadata:", e);
    }
  }

  /**
   * Sync current playback position and duration to the lock screen.
   */
  updateMediaSessionPosition() {
    if (!("mediaSession" in navigator) || !("setPositionState" in navigator.mediaSession)) return;

    try {
      const duration = this.audio.duration;
      if (duration && Number.isFinite(duration) && duration > 0) {
        const position = Math.max(0, Math.min(this.audio.currentTime, duration));
        navigator.mediaSession.setPositionState({
          duration: duration,
          playbackRate: this.audio.playbackRate || 1,
          position: position
        });
      }
    } catch (e) {
      // Ignore non-fatal position sync errors
    }
  }

  /**
   * Internal helper to load current track into audio element.
   * @param {boolean} autoPlay - Whether to trigger play immediately
   */
  loadCurrentTrack(autoPlay = false) {
    const track = this.getCurrentTrack();
    if (!track) return;

    this.audio.preload = autoPlay ? "auto" : "none";
    this.audio.src = track.audioUrl;

    this.updateMediaSessionMetadata(track);
    this.notify("trackchange", { track, index: this.currentIndex });

    if (autoPlay) {
      this.play().catch((err) => {
        console.warn("Autoplay was prevented by browser policy:", err);
        this.setState(PlayerState.PAUSED);
      });
    } else {
      this.setState(PlayerState.IDLE);
    }
  }

  /**
   * Toggle between play and pause.
   */
  togglePlay() {
    if (this.isPlaying()) {
      this.pause();
    } else {
      this.play();
    }
  }

  /**
   * Start playback.
   */
  async play() {
    this.userHasInteracted = true;
    const track = this.getCurrentTrack();
    if (!track) return;

    if (!this.audio.src || this.audio.src === "" || this.audio.src === window.location.href) {
      this.audio.src = track.audioUrl;
    }
    this.audio.preload = "auto";
    this.setState(PlayerState.LOADING);
    try {
      await this.audio.play();
      this.setState(PlayerState.PLAYING);
    } catch (err) {
      console.warn("Playback error or user gesture required:", err);
      this.setState(PlayerState.PAUSED);
      throw err;
    }
  }

  /**
   * Pause playback.
   */
  pause() {
    this.audio.pause();
    this.setState(PlayerState.PAUSED);
  }

  /**
   * Advance to the next track (Infinite continuous radio loop).
   * @param {boolean} autoPlay 
   */
  next(autoPlay = true) {
    if (this.playlist.length === 0) return;
    
    // Increment and wrap around
    this.currentIndex = (this.currentIndex + 1) % this.playlist.length;
    this.loadCurrentTrack(autoPlay || this.userHasInteracted);
  }

  /**
   * Go to previous track or restart current track if played > 3 seconds.
   * @param {boolean} autoPlay 
   */
  previous(autoPlay = true) {
    if (this.playlist.length === 0) return;

    if (this.audio.currentTime > 3.0) {
      this.audio.currentTime = 0;
      if (autoPlay || this.isPlaying()) {
        this.play();
      }
    } else {
      this.currentIndex = (this.currentIndex - 1 + this.playlist.length) % this.playlist.length;
      this.loadCurrentTrack(autoPlay || this.userHasInteracted);
    }
  }

  /**
   * Seek to a percentage (0.0 to 1.0) of track duration.
   */
  seek(percentage) {
    if (!this.audio.duration || !Number.isFinite(this.audio.duration)) return;
    const clamped = Math.max(0, Math.min(1, percentage));
    this.audio.currentTime = clamped * this.audio.duration;
    this.updateMediaSessionPosition();
  }

  /**
   * Set playback volume (0.0 to 1.0).
   */
  setVolume(val) {
    const clamped = Math.max(0, Math.min(1, val));
    this.volume = clamped;
    this.audio.volume = clamped;
    this.savePersistedVolume(clamped);
    this.notify("volumechange", { volume: clamped });
  }

  /**
   * Get current volume.
   */
  getVolume() {
    return this.volume;
  }

  /**
   * Check if audio is currently actively playing.
   */
  isPlaying() {
    return this.state === PlayerState.PLAYING && !this.audio.paused;
  }

  /**
   * Update state and notify listeners.
   */
  setState(newState) {
    if (this.state === newState) return;
    this.state = newState;
    this.notify("statechange", { state: newState });
  }

  /**
   * Subscribe to player events.
   */
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Internal event emitter.
   */
  notify(event, data) {
    this.listeners.forEach((cb) => {
      try {
        cb(event, data, this);
      } catch (e) {
        console.error("Error in player listener:", e);
      }
    });
  }
}
