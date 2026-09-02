/**
 * SUPER DELUXE SALOON - Firebase Web Configuration
 * 
 * Instructions:
 * Replace the placeholder values below with your Firebase Web App credentials
 * obtained from Firebase Console (Project Settings -> General -> Your apps -> Web app).
 * 
 * Note on Security:
 * Firebase client configuration keys are public client identifiers.
 * Backend data and storage access is secured via Firestore Rules (firestore.rules)
 * and Storage Rules (storage.rules), which enforce strict public read-only access.
 */

export const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

/**
 * Checks if Firebase configuration has been populated with valid project credentials.
 * @param {Object} config - The Firebase configuration object.
 * @returns {boolean}
 */
export function isFirebaseConfigured(config) {
  if (!config) return false;
  const isPlaceholder = (val) => !val || String(val).includes("YOUR_");
  return (
    !isPlaceholder(config.apiKey) &&
    !isPlaceholder(config.projectId) &&
    !isPlaceholder(config.storageBucket)
  );
}
