// Configuración pública de FAM Club. La config web de Firebase no es secreta:
// el acceso lo controlan las reglas de Firestore (firestore.rules).
window.FAM_CONFIG = {
  firebase: {
    apiKey: "AIzaSyDY8kgGbLbl3y4MQQelj3Sm08PIs4CeTnc",
    authDomain: "famclub-3d808.firebaseapp.com",
    projectId: "famclub-3d808",
    storageBucket: "famclub-3d808.firebasestorage.app",
    messagingSenderId: "119894523336",
    appId: "1:119894523336:web:1df62e384b238ba01e54fd"
  },
  // true cuando https://famclub-nu.vercel.app/__/auth/handler esté en los redirect URIs del cliente OAuth de Google.
  authProxy: false,
  VAPID_PUBLIC: "BK5Zq2aCREIc34Im_iVJRYNj2F-4ClATlaBjL3Z9NR0SwuMBCrFNow1uvAfo4x5sk-FPrG1wzIm2WisuMWp3JdY"
};
