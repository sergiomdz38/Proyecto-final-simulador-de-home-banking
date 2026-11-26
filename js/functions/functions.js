
const bannerCotizacion = document.getElementById("banner-cotizacion");
const textoSaldo = document.getElementById("texto-saldo");
const formularioMovimiento = document.getElementById("formulario-movimiento");
const selectTipo = document.getElementById("select-tipo");
const inputMonto = document.getElementById("input-monto");
const inputDescripcion = document.getElementById("input-descripcion");
const inputBuscador = document.getElementById("input-buscador");
const botonVaciar = document.getElementById("boton-vaciar");
const contenedorMovimientos = document.getElementById("contenedor-movimientos");
const contenedorServicios = document.getElementById("contenedor-servicios");


function mostrarToast(mensaje, tipo) {
    Toastify({
        text: mensaje,
        duration: 3000,
        gravity: "top",
        position: "right",
        style: {
            background: tipo === "exito" ? "#22c55e" : "#ef4444",
            color: "#0f172a",
            borderRadius: "8px",
        }
    }).showToast();
}


function obtenerFechaActual() {
    const hoy = new Date();
    const dia = hoy.getDate();
    const mes = hoy.getMonth() + 1;
    const anio = hoy.getFullYear();
    return `${dia}/${mes}/${anio}`;
}


function guardarMovimientosEnStorage() {
    localStorage.setItem(CLAVE_STORAGE, JSON.stringify(movimientos));
}


function calcularSaldo() {
    const totalMovimientos = movimientos.reduce((acumulado, { tipo, monto }) => {
        return tipo === "Depósito" ? acumulado + monto : acumulado - monto;
    }, 0);
    return saldoInicial + totalMovimientos;
}

function actualizarSaldoEnPantalla() {
    textoSaldo.textContent = `$${calcularSaldo().toLocaleString("es-AR")}`;
}


function imprimirMovimientosEnHTML(listaMovimientos) {
    contenedorMovimientos.innerHTML = "";

    
    const textoBuscado = inputBuscador.value.trim().toLowerCase();
    const movimientosFiltrados = listaMovimientos.filter((movimiento) =>
        movimiento.descripcion.toLowerCase().includes(textoBuscado)
    );

    if (movimientosFiltrados.length === 0) {
        contenedorMovimientos.innerHTML = `<p class="mensaje-vacio">No hay movimientos para mostrar.</p>`;
        return;
    }

    for (const movimiento of movimientosFiltrados) {
        
        const card = document.createElement("div");
        card.className = "item-movimiento";

        
        const signo = movimiento.tipo === "Depósito" ? "+" : "-";

        card.innerHTML = `
            <div>
                <p><strong>${movimiento.tipo}</strong> — ${signo}$${movimiento.monto.toLocaleString("es-AR")}</p>
                <p>${movimiento.fecha} · ${movimiento.descripcion}</p>
            </div>
            <button class="boton-eliminar" id="boton-eliminar-${movimiento.id}">Eliminar</button>
        `;
        contenedorMovimientos.appendChild(card);

        
        const botonEliminar = document.getElementById(`boton-eliminar-${movimiento.id}`);
        botonEliminar.addEventListener("click", () => eliminarMovimiento(movimiento.id));
    }
}


function imprimirServiciosEnHTML(listaServicios) {
    contenedorServicios.innerHTML = "";

    for (const servicio of listaServicios) {
        const card = document.createElement("div");
        card.className = "item-servicio";

        card.innerHTML = `
            <div>
                <p><strong>${servicio.nombre}</strong> — $${servicio.monto.toLocaleString("es-AR")}</p>
                <p>Vence: ${servicio.vencimiento}</p>
            </div>
            <button class="boton-pagar" id="boton-pagar-${servicio.id}">Pagar</button>
        `;
        contenedorServicios.appendChild(card);

        const botonPagar = document.getElementById(`boton-pagar-${servicio.id}`);
        botonPagar.addEventListener("click", () => pagarServicio(servicio.id));
    }
}


function agregarMovimiento(event) {
    
    event.preventDefault();

    const montoIngresado = Number(inputMonto.value);
    const tipoSeleccionado = selectTipo.value;
    const descripcionIngresada = inputDescripcion.value.trim();

    if (isNaN(montoIngresado) || montoIngresado <= 0) {
        mostrarToast("El monto tiene que ser un número mayor a 0.", "error");
        return;
    }
    if (descripcionIngresada === "") {
        mostrarToast("La descripción no puede quedar vacía.", "error");
        return;
    }
    
    if (tipoSeleccionado !== "Depósito" && montoIngresado > calcularSaldo()) {
        mostrarToast("Saldo insuficiente para esa operación.", "error");
        return;
    }

    const nuevoMovimiento = new Movimiento(
        proximoId,
        tipoSeleccionado,
        montoIngresado,
        obtenerFechaActual(),
        descripcionIngresada
    );

    movimientos.push(nuevoMovimiento);
    proximoId = proximoId + 1;

    guardarMovimientosEnStorage();

    imprimirMovimientosEnHTML(movimientos);
    actualizarSaldoEnPantalla();

    mostrarToast("Movimiento agregado con éxito", "exito");
    formularioMovimiento.reset();
}

function eliminarMovimiento(idAEliminar) {
    
    const indice = movimientos.findIndex((movimiento) => movimiento.id === idAEliminar);

    if (indice === -1) {
        mostrarToast("No se encontró el movimiento.", "error");
        return;
    }

    
    movimientos.splice(indice, 1);
    guardarMovimientosEnStorage();

    imprimirMovimientosEnHTML(movimientos);
    actualizarSaldoEnPantalla();

    mostrarToast("Movimiento eliminado", "exito");
}

async function pagarServicio(idServicio) {
    
    const servicio = servicios.find((servicio) => servicio.id === idServicio);
    if (servicio === undefined) {
        return;
    }

    if (servicio.monto > calcularSaldo()) {
        mostrarToast("Saldo insuficiente para pagar este servicio.", "error");
        return;
    }

    
    const respuesta = await Swal.fire({
        title: `¿Pagar ${servicio.nombre}?`,
        text: `Se van a debitar $${servicio.monto.toLocaleString("es-AR")} de tu cuenta.`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Sí, pagar",
        cancelButtonText: "Cancelar",
    });

    if (respuesta.isConfirmed) {
        const nuevoMovimiento = new Movimiento(
            proximoId,
            "Pago de servicio",
            servicio.monto,
            obtenerFechaActual(),
            `Pago de ${servicio.nombre}`
        );

        movimientos.push(nuevoMovimiento);
        proximoId = proximoId + 1;
        guardarMovimientosEnStorage();

        imprimirMovimientosEnHTML(movimientos);
        actualizarSaldoEnPantalla();

        mostrarToast(`Pagaste ${servicio.nombre}`, "exito");
    }
}

async function vaciarCuenta() {
    const respuesta = await Swal.fire({
        title: "¿Vaciar la cuenta?",
        text: "Se borrarán los movimientos guardados y volverás al estado inicial.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, vaciar",
        cancelButtonText: "Cancelar",
    });

    if (respuesta.isConfirmed) {
        
        localStorage.removeItem(CLAVE_STORAGE);
        movimientos.splice(0, movimientos.length);

        
        await cargarDatosDelBanco();
        mostrarToast("Cuenta vaciada. Volviste al estado inicial.", "exito");
    }
}


async function cargarDatosDelBanco() {
    
    contenedorMovimientos.innerHTML = `<p class="cargando">Cargando datos del banco...</p>`;
    contenedorServicios.innerHTML = `<p class="cargando">Cargando servicios...</p>`;

    try {
        const respuesta = await fetch(RUTA_DATOS);

        
        if (!respuesta.ok) {
            throw new Error("Respuesta no exitosa: " + respuesta.status);
        }

        const datos = await respuesta.json();

        
        const { movimientosIniciales, servicios: serviciosDelJson } = datos;
        saldoInicial = datos.saldoInicial;

        
        const movimientosGuardados = JSON.parse(localStorage.getItem(CLAVE_STORAGE)) || [];

        
        const movimientosFinales = movimientosGuardados.length > 0 ? movimientosGuardados : movimientosIniciales;

        movimientos.push(...movimientosFinales);
        servicios.push(...serviciosDelJson);

        mostrarToast("Datos cargados con éxito", "exito");
    } catch (error) {
        
        mostrarToast("No se pudieron cargar los datos del banco.", "error");
    } finally {
        
        proximoId = (movimientos[movimientos.length - 1]?.id ?? 0) + 1;
        imprimirMovimientosEnHTML(movimientos);
        imprimirServiciosEnHTML(servicios);
        actualizarSaldoEnPantalla();
    }
}


async function cargarCotizacion() {
    try {
        const respuesta = await fetch(URL_COTIZACION);

        if (!respuesta.ok) {
            throw new Error("Respuesta no exitosa: " + respuesta.status);
        }

        const datos = await respuesta.json();

        bannerCotizacion.textContent =
            `Dólar ${datos.nombre.toLowerCase()} hoy — Compra: $${datos.compra.toLocaleString("es-AR")} · Venta: $${datos.venta.toLocaleString("es-AR")}`;
        bannerCotizacion.className = "banner-cotizacion";

        mostrarToast("Cotización del dólar actualizada", "exito");
    } catch (error) {
        bannerCotizacion.textContent = "Cotización del dólar no disponible en este momento.";
        bannerCotizacion.className = "banner-cotizacion banner-error";

        mostrarToast("No se pudo obtener la cotización del dólar.", "error");
    }
}


formularioMovimiento.addEventListener("submit", agregarMovimiento);
inputBuscador.addEventListener("input", () => imprimirMovimientosEnHTML(movimientos));
botonVaciar.addEventListener("click", vaciarCuenta);


cargarDatosDelBanco();
setTimeout(() => { cargarCotizacion(); }, 3000);