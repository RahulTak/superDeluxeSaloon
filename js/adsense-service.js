/**
 * SUPER DELUXE SALOON - Google AdSense Service
 * 
 * Enforces a strict hard limit of maximum 2 AdSense units on the entire page.
 * Prevents Auto-Ads, duplicate script injections, and accidental layout shifts.
 */

import { adsenseConfig, isAdSenseConfigured } from './adsense-config.js';

let adsenseInitialized = false;
let totalRenderedAds = 0;
const MAX_ADS_LIMIT = 2;

/**
 * Initializes Google AdSense strictly up to the 2-ad limit.
 * Safe to call multiple times; will never create duplicate scripts or ads.
 */
export function initAdSense() {
  if (adsenseInitialized) return;

  // If configuration contains placeholders, remain cleanly dormant.
  if (!isAdSenseConfigured(adsenseConfig)) {
    console.info("ℹ️ Super Deluxe Saloon: Google AdSense is dormant (placeholder credentials). Configure your IDs in js/adsense-config.js to activate.");
    return;
  }

  // Enforce strict hard ceiling of 2 ads
  if (totalRenderedAds >= MAX_ADS_LIMIT) {
    console.warn("⚠️ AdSense limit reached. Maximum 2 ads allowed.");
    return;
  }

  try {
    loadAdSenseScript(adsenseConfig.clientId);

    // Slot 1: Discreet Top Sponsorship Banner (Outside music player)
    renderAdSlot("adSlot1", "adSlot1Wrapper", adsenseConfig.slot1Id, adsenseConfig.clientId);

    // Slot 2: Discreet Secondary Corner Sponsorship Unit (Outside music player)
    if (adsenseConfig.slot2Id && !String(adsenseConfig.slot2Id).includes("YOUR_")) {
      renderAdSlot("adSlot2", "adSlot2Wrapper", adsenseConfig.slot2Id, adsenseConfig.clientId);
    }

    adsenseInitialized = true;
  } catch (err) {
    console.warn("⚠️ Non-critical error initializing AdSense:", err);
  }
}

/**
 * Asynchronously loads the official Google AdSense script once.
 * @param {string} clientId 
 */
function loadAdSenseScript(clientId) {
  const SCRIPT_ID = "google-adsense-sdk";
  if (document.getElementById(SCRIPT_ID)) return;

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
  script.crossOrigin = "anonymous";
  document.head.appendChild(script);
}

/**
 * Renders an individual responsive AdSense unit within strict container limits.
 * @param {string} containerId 
 * @param {string} wrapperId 
 * @param {string} slotId 
 * @param {string} clientId 
 */
function renderAdSlot(containerId, wrapperId, slotId, clientId) {
  if (totalRenderedAds >= MAX_ADS_LIMIT) return;

  const container = document.getElementById(containerId);
  const wrapper = document.getElementById(wrapperId);
  if (!container || !wrapper) return;

  container.innerHTML = "";

  const ins = document.createElement("ins");
  ins.className = "adsbygoogle";
  ins.style.display = "block";
  ins.setAttribute("data-ad-client", clientId);
  ins.setAttribute("data-ad-slot", slotId);
  ins.setAttribute("data-ad-format", "auto");
  ins.setAttribute("data-full-width-responsive", "false");

  container.appendChild(ins);
  wrapper.style.display = "flex";

  try {
    (window.adsbygoogle = window.adsbygoogle || []).push({});
    totalRenderedAds++;
    console.info(`📢 Super Deluxe Saloon: Ad unit rendered (${totalRenderedAds}/${MAX_ADS_LIMIT})`);
  } catch (e) {
    console.warn("⚠️ Failed to request ad unit:", e);
  }
}
