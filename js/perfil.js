/* =====================================================================
   perfil.js - Muestra en "Mi perfil" los datos guardados del usuario
   Requiere js/api.js
   ===================================================================== */
'use strict';

const campo = (id) => document.getElementById(id);

function mostrarOpcional(idFila, idTexto, valor) {
    campo(idFila).hidden = !valor;
    campo(idTexto).textContent = valor || '';
}

async function cargarPerfil() {
    try {
        const perfil = await peticion('GET', '/perfil');

        campo('perfil-titulo').textContent = perfil.nombre;
        campo('perfil-nombre').textContent = perfil.nombre;
        campo('perfil-usuario').textContent = perfil.usuario;
        campo('perfil-correo').textContent = perfil.correo;
        mostrarOpcional('perfil-genero-fila', 'perfil-genero', perfil.genero);
        mostrarOpcional('perfil-bio-fila', 'perfil-bio', perfil.bio);

        if (perfil.foto) {
            const imagen = document.createElement('img');
            imagen.src = perfil.foto;
            imagen.alt = `Foto de perfil de ${perfil.nombre}`;
            campo('perfil-foto').replaceChildren(imagen);
        }
    } catch (err) {
        campo('perfil-error').textContent = err.message;
        campo('perfil-error').hidden = false;
    }
}

cargarPerfil();
