/**
 * SUPER DELUXE SALOON - Google Analytics 4 Configuration
 * 
 * Centralized configuration for Google Analytics 4 (GA4).
 * Replace the placeholder below with your real GA4 Measurement ID (e.g. "G-XXXXXXXXXX").
 */

export const GA_MEASUREMENT_ID = "G-N0DQ1G972R";

export const analyticsConfig = {
  // Your Google Analytics 4 Measurement ID
  measurementId: GA_MEASUREMENT_ID
};

/**
 * Checks whether a valid GA4 Measurement ID has been configured.
 * @param {Object} config 
 * @returns {boolean}
 */
export function isAnalyticsConfigured(config) {
  const id = config?.measurementId || GA_MEASUREMENT_ID;
  return Boolean(id && typeof id === "string" && !id.includes("XXXXXXXXXX") && id.startsWith("G-"));
}
