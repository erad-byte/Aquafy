
/* =========================================================
   editar-perfil.js
   Edita los datos de la cuenta que inició sesión.
   Utiliza localStorage: aquafy_usuarios y usuarioActivo.
   ========================================================= */

'use strict';

const REGEX_NOMBRE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]*$/;
const REGEX_USUARIO = /^[A-Za-z0-9_]{3,20}$/;
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TAMANO_MAX_FOTO = 2 * 1024 * 1024;
const MAX_BIO = 160;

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
    password_confirmar: document.getElementById('password_confirmar')
};

let fotoActual = '';
let cuentaActual = null;

/* ---------------------- Almacenamiento ---------------------- */

function obtenerUsuarios() {
    const usuarios = JSON.parse(
        localStorage.getItem('aquafy_usuarios') || '[]'
    );

    if (!Array.isArray(usuarios)) {
        throw new Error('No se pudieron recuperar las cuentas.');
    }

    return usuarios;
}

function obtenerCuentaActiva() {
    const activa = JSON.parse(
        localStorage.getItem('usuarioActivo') || 'null'
    );

    if (!activa) {
        throw new Error('No hay una sesión activa. Inicia sesión nuevamente.');
    }

    const usuarios = obtenerUsuarios();

    const cuenta = usuarios.find(
        usuario => String(usuario.id) === String(activa.id)
    );

    if (!cuenta) {
        throw new Error('No se encontró la cuenta que inició sesión.');
    }

    // Compatibilidad con cuentas creadas antes de agregar el usuario.
    if (!cuenta.usuario) {
        cuenta.usuario = cuenta.nombre
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '')
            .slice(0, 20);

        if (cuenta.usuario.length < 3) {
            cuenta.usuario = `usuario${cuenta.id}`;
        }

        localStorage.setItem('aquafy_usuarios', JSON.stringify(usuarios));
    }

    return cuenta;
}

function guardarCuenta(cuentaActualizada) {
    const usuarios = obtenerUsuarios();

    const indice = usuarios.findIndex(
        usuario => String(usuario.id) === String(cuentaActualizada.id)
    );

    if (indice === -1) {
        throw new Error('No se encontró la cuenta que deseas actualizar.');
    }

    usuarios[indice] = cuentaActualizada;

    localStorage.setItem('aquafy_usuarios', JSON.stringify(usuarios));
    localStorage.setItem('usuarioActivo', JSON.stringify(cuentaActualizada));
}

/* ------------------------- Validaciones ------------------------- */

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
    if (!REGEX_CORREO.test(correo)) return 'Ingresa un correo electrónico válido.';

    return '';
}

function validarPasswordNueva(nueva, confirmar) {
    if (!nueva) return confirmar ? 'Escribe primero tu nueva contraseña.' : '';

    if (nueva.length < 8) return 'Tu contraseña debe tener al menos 8 caracteres.';

    if (!/[A-Za-z]/.test(nueva) || !/\d/.test(nueva)) {
        return 'Incluye al menos una letra y un número.';
    }

    return '';
}

function validarConfirmacion(nueva, confirmar) {
    if (nueva && !confirmar) return 'Confirma tu nueva contraseña.';
    if (nueva && nueva !== confirmar) return 'Las contraseñas no coinciden.';

    return '';
}

const reglas = [
    {
        id: 'nombre',
        error: 'error-nombre',
        validar: () => validarNombre(campos.nombre.value)
    },
    {
        id: 'usuario',
        error: 'error-usuario',
        validar: () => validarUsuario(campos.usuario.value)
    },
    {
        id: 'correo',
        error: 'error-correo',
        validar: () => validarCorreo(campos.correo.value)
    },
    {
        id: 'password_nueva',
        error: 'error-password',
        validar: () => validarPasswordNueva(
            campos.password_nueva.value,
            campos.password_confirmar.value
        )
    },
    {
        id: 'password_confirmar',
        error: 'error-confirmar',
        validar: () => validarConfirmacion(
            campos.password_nueva.value,
            campos.password_confirmar.value
        )
    }
];

function mostrarError(regla, mensaje) {
    const input = campos[regla.id];

    document.getElementById(regla.error).textContent = mensaje;
    input.classList.toggle('invalido', mensaje !== '');

    if (mensaje) {
        input.setAttribute('aria-invalid', 'true');
    } else {
        input.removeAttribute('aria-invalid');
    }
}

function revisar(regla) {
    const mensaje = regla.validar();
    mostrarError(regla, mensaje);

    return mensaje === '';
}

function validarTodo() {
    let primerInvalido = null;

    reglas.forEach(regla => {
        if (!revisar(regla) && !primerInvalido) {
            primerInvalido = campos[regla.id];
        }
    });

    return primerInvalido;
}

/* ---------------------------- Fotografía ---------------------------- */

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

            lienzo.getContext('2d').drawImage(
                imagen,
                x, y, corte, corte,
                0, 0, lado, lado
            );

            URL.revokeObjectURL(url);
            resolver(lienzo.toDataURL('image/jpeg', 0.85));
        };

        imagen.onerror = () => {
            URL.revokeObjectURL(url);
            rechazar(new Error('No se pudo leer la imagen.'));
        };

        imagen.src = url;
    });
}

campos.foto.addEventListener('change', async () => {
    const archivo = campos.foto.files[0];

    mostrarErrorFoto('');

    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
        mostrarErrorFoto('El archivo debe ser una imagen.');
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
    } catch (error) {
        mostrarErrorFoto(error.message);
        campos.foto.value = '';
    }
});

botonQuitarFoto.addEventListener('click', () => {
    fotoActual = '';
    campos.foto.value = '';

    mostrarErrorFoto('');
    pintarFoto('');
});

/* ----------------------------- Biografía ----------------------------- */

function actualizarContador() {
    const cantidad = campos.bio.value.length;

    contadorBio.textContent = `${cantidad} / ${MAX_BIO} caracteres`;
    contadorBio.classList.toggle('limite', cantidad >= MAX_BIO - 10);
}

campos.bio.addEventListener('input', actualizarContador);

/* ------------------------------ Mensajes ----------------------------- */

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

/* ------------------------- Cargar formulario ------------------------- */

function rellenarFormulario(usuario) {
    campos.nombre.value = usuario.nombre || '';
    campos.usuario.value = usuario.usuario || '';
    campos.correo.value = usuario.correo || '';
    campos.genero.value = usuario.genero || '';
    campos.bio.value = usuario.bio || '';

    fotoActual = usuario.foto || '';

    pintarFoto(fotoActual);
    actualizarContador();
}

function cargarPerfil() {
    setGuardando(true);

    try {
        cuentaActual = obtenerCuentaActiva();
        rellenarFormulario(cuentaActual);
        setGuardando(false);
    } catch (error) {
        mostrarAlerta(error.message);
    }
}

/* -------------------------- Guardar cambios -------------------------- */

function comprobarDatosDuplicados(datos) {
    const usuarios = obtenerUsuarios();

    const usuarioRepetido = usuarios.some(usuario =>
        String(usuario.id) !== String(cuentaActual.id) &&
        usuario.usuario &&
        usuario.usuario.toLowerCase() === datos.usuario.toLowerCase()
    );

    if (usuarioRepetido) {
        return 'Ese nombre de usuario ya está registrado.';
    }

    const correoRepetido = usuarios.some(usuario =>
        String(usuario.id) !== String(cuentaActual.id) &&
        usuario.correo.toLowerCase() === datos.correo.toLowerCase()
    );

    if (correoRepetido) {
        return 'Ese correo electrónico ya está registrado.';
    }

    return '';
}

formulario.noValidate = true;

formulario.addEventListener('submit', evento => {
    evento.preventDefault();
    ocultarMensajes();

    const primerInvalido = validarTodo();

    if (primerInvalido) {
        primerInvalido.focus();
        return;
    }

    if (campos.bio.value.length > MAX_BIO) {
        mostrarAlerta('La biografía no puede superar los 160 caracteres.');
        campos.bio.focus();
        return;
    }

    const datos = {
        nombre: campos.nombre.value.trim(),
        usuario: campos.usuario.value.trim(),
        correo: campos.correo.value.trim(),
        genero: campos.genero.value,
        bio: campos.bio.value.trim(),
        foto: fotoActual
    };

    const errorDuplicado = comprobarDatosDuplicados(datos);

    if (errorDuplicado) {
        mostrarAlerta(errorDuplicado);
        return;
    }

    setGuardando(true);

    try {
        // Conserva el ID y los demás datos de la cuenta.
        const cuentaActualizada = {
            ...cuentaActual,
            ...datos
        };

        // Solo cambia la contraseña si se escribió una nueva.
        if (campos.password_nueva.value) {
            cuentaActualizada.password = campos.password_nueva.value;
        }

        guardarCuenta(cuentaActualizada);

        cuentaActual = cuentaActualizada;

        mensajeExito.hidden = false;
        mensajeExito.textContent =
            '✔ Tus cambios se guardaron correctamente. Volviendo a tu perfil…';

        setTimeout(() => {
            window.location.href = 'perfil.html';
        }, 1500);

    } catch (error) {
        setGuardando(false);
        mostrarAlerta(error.message || 'No se pudieron guardar los cambios.');
    }
});

/* ---------------------- Validación en tiempo real -------------------- */

reglas.forEach(regla => {
    const input = campos[regla.id];

    input.addEventListener('blur', () => revisar(regla));

    input.addEventListener('input', () => {
        if (input.classList.contains('invalido')) {
            revisar(regla);
        }
    });
});

campos.password_nueva.addEventListener('input', () => {
    const reglaConfirmar = reglas.find(
        regla => regla.id === 'password_confirmar'
    );

    if (campos.password_confirmar.value) {
        revisar(reglaConfirmar);
    }
});

cargarPerfil();
