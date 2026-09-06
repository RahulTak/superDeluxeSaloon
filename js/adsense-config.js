/**
 * SUPER DELUXE SALOON - Google AdSense Configuration
 * 
 * Strict Hard Limit: Maximum 2 ads on the entire website.
 * Replace placeholder values with your real Google AdSense credentials.
 */

export const adsenseConfig = {
  // Your Google AdSense Publisher Client ID (e.g. "ca-pub-1234567890123456")
  clientId: "YOUR_ADSENSE_CLIENT_ID",

  // Ad Slot 1 ID (e.g. "1234567890")
  slot1Id: "YOUR_ADSENSE_SLOT_1",

  // Ad Slot 2 ID (e.g. "9876543210")
  slot2Id: "YOUR_ADSENSE_SLOT_2",

  // Hard safety limit enforced at runtime
  maxAllowedAds: 2
};

/**
 * Checks whether valid AdSense credentials have been populated.
 * @param {Object} config 
 * @returns {boolean}
 */
export function isAdSenseConfigured(config) {
  if (!config) return false;
  const isPlaceholder = (val) => !val || String(val).includes("YOUR_");
  return (
    !isPlaceholder(config.clientId) &&
    !isPlaceholder(config.slot1Id)
  );
}
