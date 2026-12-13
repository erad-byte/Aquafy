const usuariosIniciales = [
    { id: 1, nombre: "Erick", correo: "erick@aquafy.com", password: "123456" },
    { id: 2, nombre: "Admin", correo: "admin@aquafy.com", password: "admin123" }
];

function obtenerUsuarios() {
    try {
        const guardados = localStorage.getItem("aquafy_usuarios");
        if (!guardados) {
            localStorage.setItem("aquafy_usuarios", JSON.stringify(usuariosIniciales));
            return usuariosIniciales;
        }
        const parsed = JSON.parse(guardados);
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : usuariosIniciales;
    } catch (e) {
        localStorage.setItem("aquafy_usuarios", JSON.stringify(usuariosIniciales));
        return usuariosIniciales;
    }
}

function mostrarErrorCampo(idInput, idError, mensaje) {
    const input = document.getElementById(idInput);
    const textoError = document.getElementById(idError);
    if (input) input.classList.add("input-invalido");
    if (textoError) textoError.textContent = mensaje;
}

function limpiarErrores(idsCampos) {
    for (let i = 0; i < idsCampos.length; i++) {
        const id = idsCampos[i];
        const input = document.getElementById(id);
        const textoError = document.getElementById("error-" + id);
        if (input) input.classList.remove("input-invalido");
        if (textoError) textoError.textContent = "";
    }
}

function mostrarAlertaGeneral(idAlerta, mensaje, tipo) {
    const alerta = document.getElementById(idAlerta);
    if (!alerta) return;
    alerta.textContent = mensaje;
    alerta.className = "alerta-form " + tipo;
}

// ==================== LOGIN (index.html) ====================
const formLogin = document.getElementById("formLogin");

if (formLogin) {
    formLogin.addEventListener("submit", function (evento) {
        evento.preventDefault();
        limpiarErrores(["usuarioLogin", "passwordLogin"]);

        const datoUsuario = document.getElementById("usuarioLogin").value.trim();
        const password = document.getElementById("passwordLogin").value.trim();
        let hayErrores = false;

        if (datoUsuario === "") {
            mostrarErrorCampo("usuarioLogin", "error-usuarioLogin", "Ingresa tu usuario o correo.");
            hayErrores = true;
        }

        if (password === "") {
            mostrarErrorCampo("passwordLogin", "error-passwordLogin", "Ingresa tu contraseña.");
            hayErrores = true;
        }

        if (hayErrores) {
            mostrarAlertaGeneral("alertaLogin", "Por favor completa todos los campos.", "error");
            return;
        }

        // Busca el usuario recorriendo el arreglo con un ciclo FOR
        const listaUsuarios = obtenerUsuarios();
        let usuarioEncontrado = null;

        for (let i = 0; i < listaUsuarios.length; i++) {
            const u = listaUsuarios[i];
    const coincideIdentificador =
    u.correo.toLowerCase() === datoUsuario.toLowerCase() ||
    u.nombre.toLowerCase() === datoUsuario.toLowerCase() ||
    (u.usuario && u.usuario.toLowerCase() === datoUsuario.toLowerCase());

            if (coincideIdentificador && u.password === password) {
                usuarioEncontrado = u;
                break;
            }
        }

        if (usuarioEncontrado) {
            localStorage.setItem("usuarioActivo", JSON.stringify(usuarioEncontrado));
            mostrarAlertaGeneral("alertaLogin", "¡Bienvenido, " + usuarioEncontrado.nombre + "! Entrando...", "exito");

            setTimeout(function () {
                window.location.href = "Inicio.html";
            }, 900);
        } else {
            mostrarAlertaGeneral("alertaLogin", "Usuario o contraseña incorrectos. Verifica tus datos o regístrate.", "error");
        }
    });
}

// ==================== REGISTRO (registro.html) ====================
const formRegistro = document.getElementById("formRegistro");

if (formRegistro) {
    formRegistro.addEventListener("submit", function (evento) {
        evento.preventDefault();
        limpiarErrores(["nombreReg", "correoReg", "passwordReg", "confirmPassword"]);

        const nombre = document.getElementById("nombreReg").value.trim();
        const correo = document.getElementById("correoReg").value.trim();
        const password = document.getElementById("passwordReg").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        let hayErrores = false;

        if (nombre.length < 3) {
            mostrarErrorCampo("nombreReg", "error-nombreReg", "El nombre debe tener al menos 3 caracteres.");
            hayErrores = true;
        }

        if (correo === "" || !correo.includes("@") || !correo.includes(".")) {
            mostrarErrorCampo("correoReg", "error-correoReg", "Ingresa un correo electrónico válido.");
            hayErrores = true;
        }

        if (password.length < 6) {
            mostrarErrorCampo("passwordReg", "error-passwordReg", "La contraseña debe tener al menos 6 caracteres.");
            hayErrores = true;
        }

        if (confirmPassword === "" || password !== confirmPassword) {
            mostrarErrorCampo("confirmPassword", "error-confirmPassword", "Las contraseñas no coinciden.");
            hayErrores = true;
        }

        if (hayErrores) {
            mostrarAlertaGeneral("alertaRegistro", "Corrige los campos marcados antes de continuar.", "error");
            return;
        }

        // Verifica con ciclo FOR que no se repita el correo ni el usuario
        const listaUsuarios = obtenerUsuarios();
        let yaExiste = false;

        for (let i = 0; i < listaUsuarios.length; i++) {
            if (listaUsuarios[i].correo.toLowerCase() === correo.toLowerCase()) {
                mostrarErrorCampo("correoReg", "error-correoReg", "Este correo ya está registrado.");
                yaExiste = true;
                break;
            }
            if (listaUsuarios[i].nombre.toLowerCase() === nombre.toLowerCase()) {
                mostrarErrorCampo("nombreReg", "error-nombreReg", "Este nombre de usuario ya está en uso.");
                yaExiste = true;
                break;
            }
        }

        if (yaExiste) {
            mostrarAlertaGeneral("alertaRegistro", "Ya existe una cuenta con esos datos.", "error");
            return;
        }

        const nuevoUsuario = {
            id: listaUsuarios.length + 1,
            nombre: nombre,
            correo: correo,
            password: password
        };

        listaUsuarios.push(nuevoUsuario);
        localStorage.setItem("aquafy_usuarios", JSON.stringify(listaUsuarios));
        localStorage.setItem("usuarioActivo", JSON.stringify(nuevoUsuario));

        mostrarAlertaGeneral("alertaRegistro", "¡Cuenta creada con éxito! Redirigiendo a Aquafy...", "exito");

        setTimeout(function () {
            window.location.href = "Inicio.html";
        }, 1000);
    });
}