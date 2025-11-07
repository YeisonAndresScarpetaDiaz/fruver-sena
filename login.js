import { auth, db } from './init-firebase.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Función simple para mostrar mensajes tipo toast en la UI
function showMessage(message, type = 'info', timeout = 4000) {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toast.style.opacity = '1';
  toast.style.transition = 'opacity 0.3s ease';

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, timeout);
}

// ============================================
// VARIABLE PARA CONTROLAR REDIRECCIÓN
// ============================================
let isRegistering = false;

// ============================================
// ANIMACIÓN DE PANELES
// ============================================
const sign_in_btn = document.querySelector("#sign-in-btn");
const sign_up_btn = document.querySelector("#sign-up-btn");
const container = document.querySelector(".container");

sign_up_btn.addEventListener("click", () => {
  container.classList.add("sign-up-mode");
});

sign_in_btn.addEventListener("click", () => {
  container.classList.remove("sign-up-mode");
});

// ============================================
// REGISTRO DE USUARIOS (CON LOGOUT AUTOMÁTICO)
// ============================================
const signupForm = document.querySelector('.sign-up-form');
signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const nombre = signupForm.querySelector('input[placeholder="Nombre completo"]').value;
  const email = signupForm.querySelector('input[type="email"]').value;
  const telefono = signupForm.querySelector('input[type="tel"]').value;
  const usuario = signupForm.querySelector('input[placeholder="Usuario"]').value;
  const password = signupForm.querySelector('input[placeholder="Contraseña"]').value;
  const confirmPassword = signupForm.querySelector('input[placeholder="Confirmar contraseña"]').value;
  const role = 'admin'; // Siempre será administrador

  if (password !== confirmPassword) {
    showMessage('Las contraseñas no coinciden', 'error');
    return;
  }

  if (password.length < 6) {
    showMessage('La contraseña debe tener al menos 6 caracteres', 'error');
    return;
  }

  try {
    // Marcar que estamos registrando para evitar redirección automática
    isRegistering = true;
    // Deshabilitar botón de enviar para prevenir múltiples envíos
    const signupBtn = signupForm.querySelector('button[type="submit"]');
    if (signupBtn) signupBtn.disabled = true;
    
    // Crear usuario en Firebase Authentication
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Guardar información en Firestore
    await setDoc(doc(db, "users", user.uid), {
      nombre: nombre,
      email: email,
      telefono: telefono,
      usuario: usuario,
      role: role,
      fechaCreacion: new Date().toISOString()
    });

    // IMPORTANTE: Marcar que el usuario se registró recientemente y cerrar sesión
    // para forzar que inicie sesión manualmente.
    try {
      sessionStorage.setItem('justRegistered', '1');
      await signOut(auth);
    } catch (errSignOut) {
      console.warn('No se pudo cerrar sesión automáticamente:', errSignOut);
    }

    // Resetear la variable
    isRegistering = false;
    if (signupBtn) signupBtn.disabled = false;

  // Mostrar mensaje de éxito y redirigir al login para que el usuario ingrese
  showMessage('¡Usuario registrado exitosamente! Ahora inicia sesión con tu cuenta.', 'success');
    container.classList.remove("sign-up-mode");
    signupForm.reset();
    // Redirigir explícitamente al login para forzar inicio manual
    window.location.href = 'login.html';

  } catch (error) {
    isRegistering = false;
    console.error("Error en registro:", error);
    const signupBtn = signupForm.querySelector('button[type="submit"]');
    if (signupBtn) signupBtn.disabled = false;
    if (error.code === 'auth/email-already-in-use') {
      showMessage('Este correo ya está registrado', 'error');
    } else if (error.code === 'auth/weak-password') {
      showMessage('La contraseña es muy débil', 'error');
    } else {
      showMessage('Error al registrar: ' + error.message, 'error');
    }
  }
});

// ============================================
// LOGIN DE USUARIOS
// ============================================
const signinForm = document.querySelector('.sign-in-form');
signinForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const identifier = signinForm.querySelector('input[placeholder="Usuario"]').value.trim();
  const password = signinForm.querySelector('input[type="password"]').value;
  let email = identifier;

  // Si el usuario no ingresó un correo (no contiene '@'), buscar el email en Firestore
  if (identifier && !identifier.includes('@')) {
    try {
      const q = query(collection(db, 'users'), where('usuario', '==', identifier));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        // Tomar el primer resultado
        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        if (data && data.email) {
          email = data.email;
        }
      } else {
        // No se encontró por campo 'usuario', intentar buscar por nombre (nombre de usuario literal)
        showMessage('Usuario no encontrado', 'error');
        return;
      }
    } catch (err) {
      console.error('Error buscando usuario por nombre:', err);
      showMessage('Error buscando usuario: ' + err.message, 'error');
      return;
    }
  }
  const roleSeleccionado = signinForm.querySelector('input[name="role"]:checked').value;

  console.log('Intentando login con:', email);

  try {
    // Deshabilitar el botón de login hasta recibir respuesta
    const signinBtn = signinForm.querySelector('button[type="submit"]');
    if (signinBtn) signinBtn.disabled = true;

  const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    console.log('Usuario autenticado:', user.uid);

    const userDoc = await getDoc(doc(db, "users", user.uid));
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      console.log('Datos del usuario:', userData);
      
      if (userData.role !== roleSeleccionado) {
        showMessage('No tienes permisos para acceder como ' + roleSeleccionado, 'error');
        await signOut(auth);
        return;
      }

  sessionStorage.setItem('userRole', userData.role);
      sessionStorage.setItem('userName', userData.nombre);
      sessionStorage.setItem('userEmail', userData.email);
      sessionStorage.setItem('userId', user.uid);
      
      console.log('Login exitoso! Redirigiendo...');
      
      // Redirigir según el rol
      // Siempre redirigir al dashboard ya que solo tenemos rol de administrador
      window.location.href = 'dashboard.html';

    } else {
      showMessage('No se encontró información del usuario', 'error');
      await signOut(auth);
    }

    if (signinBtn) signinBtn.disabled = false;

  } catch (error) {
    console.error("Error en login:", error);
    const signinBtn = signinForm.querySelector('button[type="submit"]');
    if (signinBtn) signinBtn.disabled = false;
    if (error.code === 'auth/invalid-credential') {
      showMessage('Email o contraseña incorrectos', 'error');
    } else if (error.code === 'auth/user-not-found') {
      showMessage('Usuario no encontrado', 'error');
    } else if (error.code === 'auth/wrong-password') {
      showMessage('Contraseña incorrecta', 'error');
    } else if (error.code === 'auth/invalid-email') {
      showMessage('Email inválido', 'error');
    } else {
      showMessage('Error al iniciar sesión: ' + error.message, 'error');
    }
  }
});

// ============================================
// VERIFICAR AUTENTICACIÓN (SOLO SI NO ESTÁ REGISTRANDO)
// ============================================
onAuthStateChanged(auth, async (user) => {
  // NO redirigir si estamos en proceso de registro
  if (isRegistering) {
    console.log('Registro en progreso, no redirigir');
    return;
  }
  
  if (user) {
    // Si el usuario acaba de registrarse, no redirigimos automáticamente
    if (sessionStorage.getItem('justRegistered')) {
      console.log('Usuario acaba de registrarse, no redirigir automáticamente');
      // Quitamos la marca y retornamos
      sessionStorage.removeItem('justRegistered');
      return;
    }
    console.log('Usuario ya autenticado, verificando rol...');
    const userDoc = await getDoc(doc(db, "users", user.uid));
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      sessionStorage.setItem('userRole', userData.role);
      
      // Redirigir automáticamente
      switch(userData.role) {
        case 'admin':
          window.location.href = 'dashboard.html';
          break;

        case 'cliente':
          window.location.href = 'productos.html';
          break;
      }
    }
  } else {
    console.log('No hay usuario autenticado');
  }
});
