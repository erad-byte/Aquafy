/* =====================================================================
   editar-perfil.js - Funcionalidad de la página "Editar perfil"
   - Carga el perfil (GET) y lo guarda (PUT)
   - Validaciones con mensajes claros, contador de biografía y foto
   Requiere js/api.js
   ===================================================================== */
'use strict';

const REGEX_NOMBRE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]*$/;
const REGEX_USUARIO = /^[A-Za-z0-9_]{3,20}$/;
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TAMANO_MAX_FOTO = 2 * 1024 * 1024; // 2 MB
const MAX_BIO = 160;

/* --------------------------- Elementos DOM --------------------------- */

const formulario = document.getElementById('form-editar-perfil');
const botonGuardar = formulario.querySelector('button[type="submit"]');
const mensajeExito = document.getElementById('mensaje-exito');
const alertaError = document.getElementById('mensaje-error');
const contadorBio = document.getElementById('contador-bio');
const vistaFoto = document.getElementById('vista-previa-foto');
const botonQuitarFoto = document.getElementById('quitar-foto');
const errorFoto = document.getElementById('error-foto');

const campos = {
    nombre: document.getElementById('nombre'),
    usuario: document.getElementById('usuario'),
    correo: document.getElementById('correo'),
    genero: document.getElementById('genero'),
    bio: document.getElementById('bio'),
    foto: document.getElementById('foto'),
    password_nueva: document.getElementById('password_nueva'),
    password_confirmar: document.getElementById('password_confirmar'),
};

let fotoActual = '';

/* ----------------------------- Validaciones -------------------------- */
// Cada función devuelve el mensaje de error, o '' si el valor es correcto.

function validarNombre(valor) {
    const nombre = valor.trim();
    if (!nombre) return 'Escribe tu nombre completo.';
    if (nombre.length < 3) return 'Tu nombre debe tener al menos 3 caracteres.';
    if (nombre.length > 50) return 'Tu nombre no puede pasar de 50 caracteres.';
    if (!REGEX_NOMBRE.test(nombre)) return 'Tu nombre solo puede tener letras y espacios.';
    return '';
}

function validarUsuario(valor) {
    const usuario = valor.trim();
    if (!usuario) return 'Elige un nombre de usuario.';
    if (!REGEX_USUARIO.test(usuario)) {
        return 'Usa de 3 a 20 caracteres: letras, números o guion bajo (_), sin espacios.';
    }
    return '';
}

function validarCorreo(valor) {
    const correo = valor.trim();
    if (!correo) return 'Escribe tu correo electrónico.';
    if (!REGEX_CORREO.test(correo)) return 'Revisa tu correo, debe verse así: nombre@dominio.com';
    return '';
}

function validarPasswordNueva(nueva, confirmar) {
    if (!nueva) return confirmar ? 'Escribe primero tu nueva contraseña.' : '';
    if (nueva.length < 8) return 'Tu contraseña debe tener al menos 8 caracteres.';
    if (!/[A-Za-z]/.test(nueva) || !/\d/.test(nueva)) return 'Incluye al menos una letra y un número.';
    return '';
}

function validarConfirmacion(nueva, confirmar) {
    if (nueva && !confirmar) return 'Escribe de nuevo la contraseña para confirmarla.';
    if (nueva && confirmar && nueva !== confirmar) return 'Las contraseñas no coinciden.';
    return '';
}

const reglas = [
    { id: 'nombre', error: 'error-nombre', validar: () => validarNombre(campos.nombre.value) },
    { id: 'usuario', error: 'error-usuario', validar: () => validarUsuario(campos.usuario.value) },
    { id: 'correo', error: 'error-correo', validar: () => validarCorreo(campos.correo.value) },
    {
        id: 'password_nueva',
        error: 'error-password',
        validar: () => validarPasswordNueva(campos.password_nueva.value, campos.password_confirmar.value),
    },
    {
        id: 'password_confirmar',
        error: 'error-confirmar',
        validar: () => validarConfirmacion(campos.password_nueva.value, campos.password_confirmar.value),
    },
];

function mostrarError(regla, mensaje) {
    const input = campos[regla.id];
    document.getElementById(regla.error).textContent = mensaje;
    input.classList.toggle('invalido', mensaje !== '');
    if (mensaje) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
}

function revisar(regla) {
    const mensaje = regla.validar();
    mostrarError(regla, mensaje);
    return mensaje === '';
}

function validarTodo() {
    let primerInvalido = null;
    reglas.forEach((regla) => {
        if (!revisar(regla) && !primerInvalido) primerInvalido = campos[regla.id];
    });
    return primerInvalido;
}

/* ------------------------------ Foto -------------------------------- */

function mostrarErrorFoto(mensaje) {
    errorFoto.textContent = mensaje;
    campos.foto.classList.toggle('invalido', mensaje !== '');
}

function pintarFoto(src) {
    if (src) {
        const imagen = document.createElement('img');
        imagen.src = src;
        imagen.alt = 'Vista previa de tu foto de perfil';
        vistaFoto.replaceChildren(imagen);
    } else {
        vistaFoto.textContent = '♙';
    }
    botonQuitarFoto.hidden = !src;
}

// Recorta la imagen a un cuadrado y la reduce, para que pese poco
function redimensionarImagen(archivo, lado = 256) {
    return new Promise((resolver, rechazar) => {
        const url = URL.createObjectURL(archivo);
        const imagen = new Image();

        imagen.onload = () => {
            const lienzo = document.createElement('canvas');
            lienzo.width = lado;
            lienzo.height = lado;

            const corte = Math.min(imagen.width, imagen.height);
            const x = (imagen.width - corte) / 2;
            const y = (imagen.height - corte) / 2;
            lienzo.getContext('2d').drawImage(imagen, x, y, corte, corte, 0, 0, lado, lado);

            URL.revokeObjectURL(url);
            resolver(lienzo.toDataURL('image/jpeg', 0.85));
        };
        imagen.onerror = () => {
            URL.revokeObjectURL(url);
            rechazar(new Error('imagen ilegible'));
        };
        imagen.src = url;
    });
}

campos.foto.addEventListener('change', async () => {
    const archivo = campos.foto.files[0];
    mostrarErrorFoto('');
    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
        mostrarErrorFoto('El archivo debe ser una imagen (JPG, PNG, WEBP...).');
        campos.foto.value = '';
        return;
    }
    if (archivo.size > TAMANO_MAX_FOTO) {
        mostrarErrorFoto('La imagen pesa más de 2 MB. Elige una más ligera.');
        campos.foto.value = '';
        return;
    }

    try {
        fotoActual = await redimensionarImagen(archivo);
        pintarFoto(fotoActual);
    } catch {
        mostrarErrorFoto('No pudimos leer esa imagen. Prueba con otra.');
        campos.foto.value = '';
    }
});

botonQuitarFoto.addEventListener('click', () => {
    fotoActual = '';
    campos.foto.value = '';
    mostrarErrorFoto('');
    pintarFoto('');
});

/* --------------------------- Biografía ------------------------------- */

function actualizarContador() {
    const cantidad = campos.bio.value.length;
    contadorBio.textContent = `${cantidad} / ${MAX_BIO} caracteres`;
    contadorBio.classList.toggle('limite', cantidad >= MAX_BIO - 10);
}

campos.bio.addEventListener('input', actualizarContador);

/* ------------------------ Mensajes del formulario -------------------- */

function mostrarAlerta(mensaje) {
    alertaError.textContent = mensaje;
    alertaError.hidden = false;
}

function ocultarMensajes() {
    alertaError.hidden = true;
    mensajeExito.hidden = true;
}

function setGuardando(guardando) {
    botonGuardar.disabled = guardando;
    botonGuardar.textContent = guardando ? 'Guardando…' : 'Guardar cambios';
}

/* ------------------------ Cargar y guardar --------------------------- */

function rellenarFormulario(perfil) {
    campos.nombre.value = perfil.nombre || '';
    campos.usuario.value = perfil.usuario || '';
    campos.correo.value = perfil.correo || '';
    campos.genero.value = perfil.genero || '';
    campos.bio.value = perfil.bio || '';
    fotoActual = perfil.foto || '';
    pintarFoto(fotoActual);
    actualizarContador();
}

async function cargarPerfil() {
    botonGuardar.disabled = true;
    try {
        rellenarFormulario(await peticion('GET', '/perfil'));
        botonGuardar.disabled = false;
    } catch (err) {
        mostrarAlerta(`${err.message} Recarga la página para intentarlo de nuevo.`);
    }
}

function manejarErrorApi(err) {
    const regla = reglas.find((r) => r.id === err.campo);
    if (regla) {
        mostrarError(regla, err.message);
        campos[regla.id].focus();
    } else {
        mostrarAlerta(err.message);
    }
}

formulario.noValidate = true; // los mensajes los mostramos nosotros, no el navegador

formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    ocultarMensajes();

    const primerInvalido = validarTodo();
    if (primerInvalido) {
        primerInvalido.focus();
        return;
    }

    const datos = {
        nombre: campos.nombre.value.trim(),
        usuario: campos.usuario.value.trim(),
        correo: campos.correo.value.trim(),
        genero: campos.genero.value,
        bio: campos.bio.value.trim(),
        foto: fotoActual,
    };
    if (campos.password_nueva.value) datos.password = campos.password_nueva.value;

    setGuardando(true);
    try {
        await peticion('PUT', '/perfil', datos);
        mensajeExito.hidden = false;
        mensajeExito.textContent = '✔ Tus cambios se guardaron correctamente. Volviendo a tu perfil…';
        setTimeout(() => { window.location.href = 'perfil.html'; }, 1500);
    } catch (err) {
        setGuardando(false);
        manejarErrorApi(err);
    }
});

/* ------------------- Validación mientras se escribe ------------------ */

reglas.forEach((regla) => {
    const input = campos[regla.id];
    input.addEventListener('blur', () => revisar(regla));
    input.addEventListener('input', () => {
        // Una vez mostrado un error, se revisa en vivo para quitarlo al corregir
        if (input.classList.contains('invalido')) revisar(regla);
    });
});

campos.password_nueva.addEventListener('input', () => {
    const reglaConfirmar = reglas.find((r) => r.id === 'password_confirmar');
    if (campos.password_confirmar.value) revisar(reglaConfirmar);
});

cargarPerfil();
