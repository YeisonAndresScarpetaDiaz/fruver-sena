import { db } from "./init-firebase.js";
import { collection, addDoc, getDocs, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const form = document.getElementById("providerForm");
const grid = document.getElementById("providersGrid");
const colRef = collection(db, "proveedores");

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const prov = {
    nombre: document.getElementById("nombre").value,
    nit: document.getElementById("nit").value,
    telefono: document.getElementById("telefono").value,
    email: document.getElementById("email").value,
    ciudad: document.getElementById("ciudad").value,
    direccion: document.getElementById("direccion").value
  };
  await addDoc(colRef, prov);
  form.reset();
  cargarProveedores();
});

async function cargarProveedores() {
  grid.innerHTML = "";
  const snapshot = await getDocs(colRef);
  snapshot.forEach((d) => {
    const p = d.data();
    grid.innerHTML += `
      <div class="provider-card">
        <h3>${p.nombre}</h3>
        <p>${p.email}</p>
        <p>${p.telefono}</p>
        <button onclick="borrarProveedor('${d.id}')">Eliminar</button>
      </div>`;
  });
}
window.borrarProveedor = async (id) => {
  await deleteDoc(doc(db, "proveedores", id));
  cargarProveedores();
};
cargarProveedores();
