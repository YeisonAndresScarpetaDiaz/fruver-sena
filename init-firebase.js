// init-firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCWG5KR3Fyq-qF9zNUAneruq4OJcRgRdeQ",
  authDomain: "fruver-731c1.firebaseapp.com",
  projectId: "fruver-731c1",
  storageBucket: "fruver-731c1.firebasestorage.app",
  messagingSenderId: "459303267781",
  appId: "1:459303267781:web:aa6fd4ebaea2284fb62fac"
};

// Inicialización
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
