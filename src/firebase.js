// Importa las funciones necesarias de los SDKs de Firebase
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore"; // <-- ¡Asegúrate de que esta línea esté aquí!
import { getAuth } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

// Tu objeto de configuración de Firebase (con tus datos)
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAFHoS0x5HRqYe0NsMcBMvdz-CFdP_TBDw",
  authDomain: "sistema-de-turnos-350de.firebaseapp.com",
  projectId: "sistema-de-turnos-350de",
  storageBucket: "sistema-de-turnos-350de.firebasestorage.app",
  messagingSenderId: "473720384780",
  appId: "1:473720384780:web:29c763a973c77bc2d6ad29",
  measurementId: "G-BRXVD4B5TW"
};

// Inicializa Firebase
const app = initializeApp(firebaseConfig);

// Inicializa y exporta los servicios que vamos a usar
export const db = getFirestore(app); // <-- ¡Esta línea es crucial para el error que tienes!
export const auth = getAuth(app);
export const analytics = getAnalytics(app);
