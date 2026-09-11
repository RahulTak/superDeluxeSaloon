/**
 * SUPER DELUXE SALOON - Main UI & Interaction Controller
 * 
 * Coordinates the vintage saloon atmosphere with the interactive music player,
 * vinyl turntable, tonearm needle, cassette deck, brass rotary knob, and keyboard shortcuts.
 */

import { SaloonAudioPlayer, PlayerState } from './player.js';
import { getPlaylist } from './firebase-service.js';
import { initAdSense } from './adsense-service.js';
import {
  initAnalytics,
  trackPlayMusic,
  trackPauseMusic,
  trackNextTrack,
  trackPreviousTrack,
  attachPlayerAnalytics
} from './analytics-service.js';

document.addEventListener("DOMContentLoaded", async () => {
  // DOM Elements
  const player = new SaloonAudioPlayer();

  // Attach GA4 player observers (track_started, track_completed, auto-next)
  attachPlayerAnalytics(player);

  const playPauseBtn = document.getElementById("playPauseBtn");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const favoriteBtn = document.getElementById("favoriteBtn");
  
  const vinylDisc = document.getElementById("vinylDisc");
  const tonearm = document.getElementById("tonearm");
  const cassetteLeft = document.getElementById("cassetteLeft");
  const cassetteRight = document.getElementById("cassetteRight");
  
  const trackTitle = document.getElementById("trackTitle");
  const trackArtist = document.getElementById("trackArtist");
  const trackAlbumYear = document.getElementById("trackAlbumYear");
  const trackCover = document.getElementById("trackCover");
  const tunerStatus = document.getElementById("tunerStatus");
  
  const progressBar = document.getElementById("progressBar");
  const progressFilled = document.getElementById("progressFilled");
  const currentTimeEl = document.getElementById("currentTime");
  const durationTimeEl = document.getElementById("durationTime");

  const volumeKnob = document.getElementById("volumeKnob");
  const volumeSlider = document.getElementById("volumeSlider");

  let isSeeking = false;
  let isDraggingKnob = false;

  // Format seconds to MM:SS
  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }

  const DEFAULT_COVER = "assets/images/default-cover.svg";

  // Ensure graceful fallback to default cover on image load failure
  if (trackCover) {
    trackCover.onerror = () => {
      if (!trackCover.src.endsWith(DEFAULT_COVER)) {
        trackCover.src = DEFAULT_COVER;
      }
    };
  }

  // Update UI with Track Metadata safely
  function updateTrackInfo(track) {
    if (!track) {
      trackTitle.textContent = "Vintage Saloon Radio";
      trackArtist.textContent = "Super Deluxe Master Tape";
      if (trackAlbumYear) trackAlbumYear.textContent = "Est. 1997";
      if (trackCover) {
        trackCover.src = DEFAULT_COVER;
        trackCover.alt = "Super Deluxe Saloon - Vintage Album Artwork";
      }
      return;
    }

    trackTitle.textContent = track.title || "Unknown Track";
    trackArtist.textContent = track.artist || "Super Deluxe Saloon";

    const extra = [];
    if (track.album) extra.push(track.album);
    if (track.year) extra.push(track.year);
    if (trackAlbumYear) {
      trackAlbumYear.textContent = extra.length > 0 ? extra.join(" • ") : "Deluxe Stereo Mix";
    }

    // Determine cover URL: if null, undefined, empty string, or whitespace, strictly fallback to DEFAULT_COVER
    let coverSrc = DEFAULT_COVER;
    if (track.coverUrl && typeof track.coverUrl === "string" && track.coverUrl.trim().length > 0) {
      coverSrc = track.coverUrl.trim();
    }

    if (trackCover) {
      trackCover.src = coverSrc;
      const title = track.title || "Vintage Track";
      const artist = track.artist ? ` by ${track.artist}` : "";
      trackCover.alt = `${title}${artist} - Album Artwork`;
    }
  }

  // Sync Player States with Animations and Controls
  function handleStateChange(state) {
    const isPlaying = state === PlayerState.PLAYING;
    const isBuffering = state === PlayerState.BUFFERING || state === PlayerState.LOADING;
    const isError = state === PlayerState.ERROR;

    // Toggle Play/Pause Button Visuals
    playPauseBtn.setAttribute("aria-label", isPlaying ? "Pause music" : "Play music");
    playPauseBtn.classList.toggle("is-playing", isPlaying);

    const playIcon = playPauseBtn.querySelector(".icon-play");
    const pauseIcon = playPauseBtn.querySelector(".icon-pause");
    if (playIcon && pauseIcon) {
      playIcon.style.display = isPlaying ? "none" : "block";
      pauseIcon.style.display = isPlaying ? "block" : "none";
    }

    // Vinyl Disc & Cassette Reels Animation States
    if (vinylDisc) {
      vinylDisc.classList.toggle("spinning", isPlaying);
    }

    if (tonearm) {
      tonearm.classList.toggle("needle-down", isPlaying);
    }

    if (cassetteLeft && cassetteRight) {
      cassetteLeft.classList.toggle("spinning", isPlaying);
      cassetteRight.classList.toggle("spinning", isPlaying);
    }

    // Status Message / Tuner Display
    if (tunerStatus) {
      if (isBuffering) {
        tunerStatus.textContent = "TUNING...";
        tunerStatus.classList.add("visible");
      } else if (isError) {
        tunerStatus.textContent = "RETUNING FREQUENCY...";
        tunerStatus.classList.add("visible");
      } else {
        tunerStatus.classList.remove("visible");
      }
    }
  }

  // Sync Progress Bar and Time Displays
  function handleTimeUpdate({ currentTime, duration, progress }) {
    if (!isSeeking) {
      if (progressFilled) progressFilled.style.width = `${progress}%`;
      if (progressBar) progressBar.setAttribute("aria-valuenow", Math.round(progress));
    }
    if (currentTimeEl) currentTimeEl.textContent = formatTime(currentTime);
    if (durationTimeEl && duration > 0) durationTimeEl.textContent = formatTime(duration);
  }

  // Rotary Knob Visual Angle Calculation (-135deg to +135deg)
  function updateVolumeUI(volume) {
    const minAngle = -135;
    const maxAngle = 135;
    const angle = minAngle + (volume * (maxAngle - minAngle));
    
    if (volumeKnob) {
      volumeKnob.style.transform = `rotate(${angle}deg)`;
      volumeKnob.setAttribute("aria-valuenow", Math.round(volume * 100));
    }
    if (volumeSlider && volumeSlider.value != volume) {
      volumeSlider.value = volume;
    }
  }

  // Setup Player Subscriptions
  player.subscribe((event, data) => {
    switch (event) {
      case "trackchange":
        updateTrackInfo(data.track);
        break;
      case "statechange":
        handleStateChange(data.state);
        break;
      case "timeupdate":
        handleTimeUpdate(data);
        break;
      case "durationchange":
        if (durationTimeEl && data.duration > 0) {
          durationTimeEl.textContent = formatTime(data.duration);
        }
        break;
      case "volumechange":
        updateVolumeUI(data.volume);
        break;
      case "allFailed":
        if (tunerStatus) {
          tunerStatus.textContent = "RADIO OFFLINE";
          tunerStatus.classList.add("visible");
        }
        break;
    }
  });

  // Controls Event Listeners
  playPauseBtn.addEventListener("click", () => {
    const isPlaying = player.isPlaying();
    const track = player.getCurrentTrack();
    player.togglePlay();
    if (isPlaying) {
      trackPauseMusic(track);
    } else {
      trackPlayMusic(track);
    }
  });

  prevBtn.addEventListener("click", () => {
    player.previous(player.userHasInteracted);
    trackPreviousTrack(player.getCurrentTrack());
  });

  nextBtn.addEventListener("click", () => {
    player.next(player.userHasInteracted);
    trackNextTrack(player.getCurrentTrack(), "user");
  });

  if (favoriteBtn) {
    favoriteBtn.addEventListener("click", () => {
      favoriteBtn.classList.toggle("favorited");
      const isFav = favoriteBtn.classList.contains("favorited");
      favoriteBtn.setAttribute("aria-pressed", isFav.toString());
    });
  }

  // Progress Bar Scrubber
  function handleSeekEvent(e) {
    if (!progressBar) return;
    const rect = progressBar.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const offsetX = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percentage = offsetX / rect.width;
    
    if (progressFilled) {
      progressFilled.style.width = `${percentage * 100}%`;
    }
    return percentage;
  }

  if (progressBar) {
    progressBar.addEventListener("mousedown", (e) => {
      isSeeking = true;
      const pct = handleSeekEvent(e);
      player.seek(pct);

      const onMouseMove = (moveEvent) => {
        if (isSeeking) {
          const pctMove = handleSeekEvent(moveEvent);
          player.seek(pctMove);
        }
      };

      const onMouseUp = () => {
        isSeeking = false;
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    });

    progressBar.addEventListener("touchstart", (e) => {
      isSeeking = true;
      const pct = handleSeekEvent(e);
      player.seek(pct);
    }, { passive: true });

    progressBar.addEventListener("touchmove", (e) => {
      if (isSeeking) {
        const pct = handleSeekEvent(e);
        player.seek(pct);
      }
    }, { passive: true });

    progressBar.addEventListener("touchend", () => {
      isSeeking = false;
    });
  }

  // Rotary Knob Controller (Drag / Wheel / Click / Touch)
  function handleKnobPointer(e) {
    if (!volumeKnob) return;
    const rect = volumeKnob.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const deltaX = clientX - centerX;
    const deltaY = clientY - centerY;

    // Calculate angle in degrees from top (12 o'clock = 0deg)
    let deg = Math.atan2(deltaY, deltaX) * (180 / Math.PI) + 90;
    if (deg > 180) deg -= 360;

    // Map -135deg to +135deg -> 0.0 to 1.0
    const clampedDeg = Math.max(-135, Math.min(135, deg));
    const volume = (clampedDeg + 135) / 270;
    player.setVolume(volume);
  }

  if (volumeKnob) {
    volumeKnob.addEventListener("mousedown", (e) => {
      isDraggingKnob = true;
      handleKnobPointer(e);

      const onMouseMove = (moveEvent) => {
        if (isDraggingKnob) {
          handleKnobPointer(moveEvent);
        }
      };

      const onMouseUp = () => {
        isDraggingKnob = false;
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    });

    volumeKnob.addEventListener("touchstart", (e) => {
      isDraggingKnob = true;
      handleKnobPointer(e);
    }, { passive: true });

    volumeKnob.addEventListener("touchmove", (e) => {
      if (isDraggingKnob) {
        handleKnobPointer(e);
      }
    }, { passive: true });

    volumeKnob.addEventListener("touchend", () => {
      isDraggingKnob = false;
    });

    // Mouse wheel volume adjustment
    volumeKnob.addEventListener("wheel", (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      player.setVolume(player.getVolume() + delta);
    }, { passive: false });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener("input", (e) => {
      player.setVolume(parseFloat(e.target.value));
    });
  }

  // Keyboard Shortcuts for Accessibility
  window.addEventListener("keydown", (e) => {
    // Avoid interfering if user is focused on an input element
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;

    switch (e.code) {
      case "Space":
      case "KeyK":
        e.preventDefault();
        const wasPlaying = player.isPlaying();
        const activeTrack = player.getCurrentTrack();
        player.togglePlay();
        if (wasPlaying) {
          trackPauseMusic(activeTrack);
        } else {
          trackPlayMusic(activeTrack);
        }
        break;
      case "ArrowLeft":
      case "KeyJ":
        e.preventDefault();
        if (e.shiftKey) {
          player.previous(player.userHasInteracted);
          trackPreviousTrack(player.getCurrentTrack());
        } else {
          player.seek((player.audio.currentTime - 5) / (player.audio.duration || 1));
        }
        break;
      case "ArrowRight":
      case "KeyL":
        e.preventDefault();
        if (e.shiftKey) {
          player.next(player.userHasInteracted);
          trackNextTrack(player.getCurrentTrack(), "user");
        } else {
          player.seek((player.audio.currentTime + 5) / (player.audio.duration || 1));
        }
        break;
      case "ArrowUp":
        e.preventDefault();
        player.setVolume(player.getVolume() + 0.05);
        break;
      case "ArrowDown":
        e.preventDefault();
        player.setVolume(player.getVolume() - 0.05);
        break;
      case "KeyM":
        e.preventDefault();
        player.setVolume(player.getVolume() > 0 ? 0 : 0.75);
        break;
    }
  });

  // Initialize Volume UI
  updateVolumeUI(player.getVolume());

  // Load Playlist from Firebase Firestore (or fallback)
  try {
    const songs = await getPlaylist();
    player.setPlaylist(songs);
  } catch (err) {
    console.error("Initialization error loading playlist:", err);
  }

  // Initialize Controlled Google AdSense (Strict 2-ad limit, dormant if unconfigured)
  initAdSense();

  // Initialize Google Analytics 4 (gtag.js)
  initAnalytics();
});
