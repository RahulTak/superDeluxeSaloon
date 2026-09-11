/**
 * SUPER DELUXE SALOON - Google Analytics 4 Service
 * 
 * Handles asynchronous Google tag (gtag.js) loading, initial page view,
 * and safe custom event dispatching for player interactions.
 * 
 * Fails completely silently if blocked or unavailable - never affects audio or UI.
 */

import { analyticsConfig, GA_MEASUREMENT_ID } from './analytics-config.js';

let analyticsInitialized = false;

/**
 * Initialize Google Analytics 4 via official gtag.js.
 * Loads the script asynchronously exactly once.
 * Default config automatically sends the initial single-page page_view.
 */
export function initAnalytics() {
  if (analyticsInitialized) return;

  const measurementId = analyticsConfig.measurementId || GA_MEASUREMENT_ID;
  if (!measurementId || typeof measurementId !== "string") return;

  // Initialize dataLayer and gtag queue function
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  try {
    loadGtagScript(measurementId);
    window.gtag("js", new Date());
    window.gtag("config", measurementId);
    analyticsInitialized = true;
  } catch (err) {
    // Non-critical error - fail silently
  }
}

/**
 * Asynchronously loads the official Google tag script once.
 * @param {string} measurementId 
 */
function loadGtagScript(measurementId) {
  const SCRIPT_ID = "google-tag-manager-gtag";
  if (document.getElementById(SCRIPT_ID)) return;

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  script.crossOrigin = "anonymous";
  document.head.appendChild(script);
}

/**
 * Safe generic event tracker.
 * Catches all errors so analytics can never impact playback or UI.
 * @param {string} eventName 
 * @param {Object} params 
 */
export function trackEvent(eventName, params = {}) {
  try {
    if (typeof window !== "undefined" && typeof window.gtag === "function") {
      window.gtag("event", eventName, params);
    }
  } catch (e) {
    // Fail silently
  }
}

/**
 * Extract clean, public track metadata (strictly without PII or URLs).
 * @param {Object} track 
 * @returns {Object}
 */
function extractTrackInfo(track) {
  if (!track || typeof track !== "object") {
    return {
      track_title: "Unknown Track",
      artist: "Super Deluxe Saloon",
      album: "Vintage Saloon Radio",
      year: ""
    };
  }
  return {
    track_title: track.title || "Unknown Track",
    artist: track.artist || "Super Deluxe Saloon",
    album: track.album || "Vintage Saloon Radio",
    year: track.year ? String(track.year) : ""
  };
}

/**
 * Event A: play_music
 * Parameters: track_title, artist, album, year
 */
export function trackPlayMusic(track) {
  const info = extractTrackInfo(track);
  trackEvent("play_music", {
    track_title: info.track_title,
    artist: info.artist,
    album: info.album,
    year: info.year
  });
}

/**
 * Event B: pause_music
 * Parameters: track_title, artist
 */
export function trackPauseMusic(track) {
  const info = extractTrackInfo(track);
  trackEvent("pause_music", {
    track_title: info.track_title,
    artist: info.artist
  });
}

/**
 * Event C: next_track
 * Parameters: track_title, artist, source ("user" | "automatic")
 */
export function trackNextTrack(track, source = "user") {
  const info = extractTrackInfo(track);
  trackEvent("next_track", {
    track_title: info.track_title,
    artist: info.artist,
    source: source === "automatic" ? "automatic" : "user"
  });
}

/**
 * Event D: previous_track
 * Parameters: track_title, artist
 */
export function trackPreviousTrack(track) {
  const info = extractTrackInfo(track);
  trackEvent("previous_track", {
    track_title: info.track_title,
    artist: info.artist
  });
}

/**
 * Event E: track_started
 * Parameters: track_title, artist, album, year
 */
export function trackTrackStarted(track) {
  const info = extractTrackInfo(track);
  trackEvent("track_started", {
    track_title: info.track_title,
    artist: info.artist,
    album: info.album,
    year: info.year
  });
}

/**
 * Event F: track_completed
 * Parameters: track_title, artist, album, year
 */
export function trackTrackCompleted(track) {
  const info = extractTrackInfo(track);
  trackEvent("track_completed", {
    track_title: info.track_title,
    artist: info.artist,
    album: info.album,
    year: info.year
  });
}

/**
 * Setup observer listeners on the player instance to track:
 * - track_started (when audio actually starts playing, without duplicates on UI update/pause-resume)
 * - track_completed (when audio naturally reaches ended, never on manual skip)
 * - next_track with source: "automatic" (when track ends and auto-loops)
 * @param {SaloonAudioPlayer} player 
 */
export function attachPlayerAnalytics(player) {
  if (!player) return;

  let lastStartedTrackKey = null;
  let isAutoAdvancingAfterEnded = false;

  // Track Started: listen to 'playing' event on the native audio element
  if (player.audio) {
    player.audio.addEventListener("playing", () => {
      try {
        const track = player.getCurrentTrack();
        if (!track) return;
        const key = `${track.id || track.title || "default"}`;
        if (key !== lastStartedTrackKey) {
          lastStartedTrackKey = key;
          trackTrackStarted(track);
        }
      } catch (e) {
        // Fail silently
      }
    });
  }

  // Track Completed & Automatic Next Track via Player Event Bus
  player.subscribe((event, data) => {
    try {
      if (event === "trackended") {
        isAutoAdvancingAfterEnded = true;
        if (data && data.track) {
          trackTrackCompleted(data.track);
        }
      } else if (event === "trackchange") {
        if (isAutoAdvancingAfterEnded) {
          isAutoAdvancingAfterEnded = false;
          if (data && data.track) {
            trackNextTrack(data.track, "automatic");
          }
        }
      }
    } catch (e) {
      // Fail silently
    }
  });
}
