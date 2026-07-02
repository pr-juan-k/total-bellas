/* =============================================================================
   TOTAL BELLA — Asistente de reservas (Vanilla JS ES6)
   Todo el código (variables, funciones y comentarios) está en español.
   Funciona directamente abriendo index.html (ideal para XAMPP / htdocs).
   ============================================================================= */

"use strict";

/* -----------------------------------------------------------------------------
   1) CONFIGURACIÓN DEL NEGOCIO
   Reemplazá estos valores por los datos reales antes de publicar.
   ----------------------------------------------------------------------------- */
const NEGOCIO = {
  nombre: "Total Bellas",
  // Número de WhatsApp con código de país, SOLO dígitos (sin +, espacios ni guiones)
  numeroWhatsapp: "5493815088924",
  // Alias de la cuenta bancaria para la seña
  aliasBancario: "total.bellas",
  montoSena: 2000,
  minutosSena: 20,
  minutosTolerancia: 15,
};

/* Rango de agenda: días y horarios disponibles */
const HORARIO = {
  // 1 = Lunes ... 6 = Sábado (0 = Domingo, deshabilitado)
  diasAbiertos: [1, 2, 3, 4, 5, 6],
  horaInicio: 9, // 09:00
  horaFin: 20, // 20:00
};

/* -----------------------------------------------------------------------------
   2) CATÁLOGO DE SERVICIOS
   ----------------------------------------------------------------------------- */

/* Opciones "Colocar" (manos) — precio VISIBLE al cliente */
const opcionesColocar = [
  { id: "softgel", etiqueta: "Uñas Soft gel", precio: 16500 },
  { id: "semipermanente-manos", etiqueta: "Semipermanente", precio: 11500 },
  { id: "kapping-tradicional", etiqueta: "Kapping tradicional", precio: 13000 },
  { id: "kapping-poligel", etiqueta: "Kapping en poligel", precio: 14000 }
];

/* Opciones "Quitar" (manos) — precio OCULTO al cliente, se suma por detrás */
const opcionesQuitar = [
  { id: "propio", etiqueta: "Retiro de Soft gel y Kapping", precio: 2000 },
  { id: "colega", etiqueta: "Retiro colocadas por una colega", precio: 1500 },
];

/* Servicios de pies (Ahora solo tiene semipermanente) */
const pies = {
  semipermanente: {
    id: "semipermanente-pies",
    etiqueta: "Semipermanente en pies",
    precio: 12000,
  }
};

/* Servicio de Reconstrucción Independiente */
const reconstruccionData = {
  id: "reconstruccion",
  etiqueta: "Reconstrucción de uña (Soft gel)",
  precio: 1700,
  unidad: "unidad",
};
/* Categorías simples (selección múltiple, precio visible) */
const categoriasSimples = [
  {
    id: "pestanas",
    titulo: "Pestañas",
    opciones: [
      { id: "lifting", etiqueta: "Lifting de pestañas", precio: 15000 },
      {
        id: "lifting-premium",
        etiqueta: "Lifting premium (tinte, botox) + kit post servicio",
        precio: 18000,
      },
    ],
  },
  {
    id: "cejas",
    titulo: "Cejas",
    opciones: [
      { id: "diseno-cejas", etiqueta: "Diseño y perfilado de cejas", precio: 10000 },
      { id: "laminado-cejas", etiqueta: "Laminado de cejas", precio: 10000 },
    ],
  },
  {
    id: "rostro",
    titulo: "Rostro",
    opciones: [{ id: "depi-rostro", etiqueta: "Depi de rostro", precio: 12000 }],
  },
  {
    id: "cuerpo",
    titulo: "Cuerpo",
    opciones: [
      { id: "axilas", etiqueta: "Axilas", precio: 6000 },
      { id: "bozo", etiqueta: "Bozo", precio: 5000 },
    ],
  },
];

/* -----------------------------------------------------------------------------
   3) ESTADO DE LA RESERVA
   ----------------------------------------------------------------------------- */
const reserva = {
  seleccion: {
    pies: { semipermanente: false }, // Quitamos reconstruccion de aquí
    reconstruccion: 0,               // Lo agregamos como propiedad independiente
    manos: { quitar: false, quitarTipo: null, colocar: [] },
    simple: [], // ids seleccionados de categorías simples
  },
  fecha: null, // ISO "aaaa-mm-dd"
  hora: null,  // "HH:mm"
  cliente: { nombre: "", apellido: "", telefono: "" },
};

/* Estado de la interfaz */
let pasoActual = 1; // 1..4
const TOTAL_PASOS = 4;
const titulosPasos = ["Servicios", "Fecha y hora", "Tus datos", "Confirmación"];

/* Mes que se muestra en el calendario (se inicializa al mes actual) */
let mesCalendario = new Date();

/* -----------------------------------------------------------------------------
   4) UTILIDADES DE PRECIO Y TEXTO
   ----------------------------------------------------------------------------- */

/* Formatea un número como moneda argentina, ej: 16500 -> "$16.500" */
function formatearDinero(valor) {
  return "$" + Number(valor).toLocaleString("es-AR");
}

/* Devuelve las líneas de detalle de la selección.
   Cada item: { etiqueta, precio, ocultarPrecio? } */
function obtenerItems(seleccion) {
  const items = [];

  // Pies (Ahora solo tiene semipermanente)
  if (seleccion.pies.semipermanente) {
    items.push({ etiqueta: pies.semipermanente.etiqueta, precio: pies.semipermanente.precio });
  }
  
  // Reconstrucción (Independiente)
  if (seleccion.reconstruccion > 0) {
    items.push({
      etiqueta: `${reconstruccionData.etiqueta} x${seleccion.reconstruccion}`,
      precio: reconstruccionData.precio * seleccion.reconstruccion,
    });
  }

  // Manos - colocar
  seleccion.manos.colocar.forEach((id) => {
    const opcion = opcionesColocar.find((o) => o.id === id);
    if (opcion) items.push({ etiqueta: opcion.etiqueta, precio: opcion.precio });
  });

  // Manos - quitar (precio OCULTO para el cliente en la interfaz)
  if (seleccion.manos.quitar && seleccion.manos.quitarTipo) {
    const opcion = opcionesQuitar.find((o) => o.id === seleccion.manos.quitarTipo);
    if (opcion) items.push({ etiqueta: opcion.etiqueta, precio: opcion.precio, ocultarPrecio: true });
  }

  // Categorías simples
  categoriasSimples.forEach((categoria) => {
    categoria.opciones.forEach((opcion) => {
      if (seleccion.simple.includes(opcion.id)) {
        items.push({ etiqueta: opcion.etiqueta, precio: opcion.precio });
      }
    });
  });

  return items;
}

/* Suma TODOS los precios (incluido el retiro oculto): es la "calculadora por detrás" */
function calcularTotal(seleccion) {
  return obtenerItems(seleccion).reduce((suma, item) => suma + item.precio, 0);
}

/* ¿Hay al menos un servicio elegido? */
function hayServicios(seleccion) {
  return obtenerItems(seleccion).length > 0;
}

/* Si marcó "Quitar" debe elegir el tipo */
function manosEsValido(seleccion) {
  const { quitar, quitarTipo } = seleccion.manos;
  if (quitar && !quitarTipo) return false;
  return true;
}

/* Validación de los datos del cliente */
function validarCliente(cliente) {
  const digitosTelefono = cliente.telefono.replace(/\D/g, "");
  return (
    cliente.nombre.trim().length > 0 &&
    cliente.apellido.trim().length > 0 &&
    digitosTelefono.length >= 8
  );
}

/* Formatea la fecha ISO a texto legible, ej: "lunes, 15 de junio de 2026" */
function formatearFecha(iso) {
  if (!iso) return "";
  const [anio, mes, dia] = iso.split("-").map(Number);
  const fecha = new Date(anio, mes - 1, dia);
  return fecha.toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/* -----------------------------------------------------------------------------
   5) GENERACIÓN DEL MENSAJE Y ENLACE DE WHATSAPP
   ----------------------------------------------------------------------------- */
function construirMensajeWhatsapp() {
  const { seleccion, cliente, fecha, hora } = reserva;
  const items = obtenerItems(seleccion);
  const total = calcularTotal(seleccion);

  const lineas = [];
  lineas.push(`Hola ${NEGOCIO.nombre}! Quiero solicitar un turno.`);
  lineas.push("");
  lineas.push("*Datos de la clienta*");
  lineas.push(`Nombre: ${cliente.nombre} ${cliente.apellido}`);
  lineas.push(`Telefono: ${cliente.telefono}`);
  lineas.push("");
  lineas.push("*Turno solicitado*");
  lineas.push(`Fecha: ${formatearFecha(fecha)}`);
  lineas.push(`Hora: ${hora} hs`);
  lineas.push("");
  lineas.push("*Detalle de servicios*");
  items.forEach((item) => {
    lineas.push(`- ${item.etiqueta}: ${formatearDinero(item.precio)}`);
  });
  lineas.push("");
  lineas.push(`*TOTAL: ${formatearDinero(total)}*`);
  lineas.push("");
  lineas.push(
    `Para congelar el turno realizo la sena de ${formatearDinero(NEGOCIO.montoSena)} ` +
      `(limite ${NEGOCIO.minutosSena} min) y envio el comprobante.`
  );

  return lineas.join("\n");
}

function construirUrlWhatsapp() {
  const texto = encodeURIComponent(construirMensajeWhatsapp());
  return `https://wa.me/${NEGOCIO.numeroWhatsapp}?text=${texto}`;
}


/* -----------------------------------------------------------------------------
   6) COMPONENTES REUTILIZABLES (devuelven HTML como string)
   ----------------------------------------------------------------------------- */

/* Fila seleccionable tipo "chip/opción" */
function filaOpcion({ etiqueta, precio, seleccionado, accion, ocultarPrecio }) {
  let derecha = "";
  if (ocultarPrecio) {
    derecha = `<span class="text-xs font-medium text-tenue">incluido</span>`;
  } else if (precio !== undefined && precio !== null) {
    derecha = `<span class="text-sm font-semibold ${
      seleccionado ? "text-primario-oscuro" : "text-texto"
    }">${formatearDinero(precio)}</span>`;
  }

  const marca = seleccionado
    ? `<span class="flex h-5 w-5 items-center justify-center rounded-full bg-primario text-tarjeta text-xs">&#10003;</span>`
    : `<span class="h-5 w-5 rounded-full border-2 border-borde"></span>`;

  return `
    <button
      type="button"
      data-accion="${accion}"
      class="flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
        seleccionado
          ? "border-primario bg-suave"
          : "border-borde bg-tarjeta hover:border-primario/60"
      }"
    >
      <span class="flex items-center gap-3">
        ${marca}
        <span class="text-sm font-medium">${etiqueta}</span>
      </span>
      ${derecha}
    </button>
  `;
}

/* Tarjeta contenedora con título */
function tarjeta(titulo, contenidoHtml) {
  return `
    <section class="mb-4 rounded-3xl border border-borde bg-tarjeta p-5 shadow-sm">
      <h3 class="mb-3 font-titulo text-lg font-semibold">${titulo}</h3>
      <div class="space-y-2">${contenidoHtml}</div>
    </section>
  `;
}

/* Aviso destacado (texto informativo) */
function aviso(texto) {
  return `
    <div class="rounded-2xl border border-borde bg-secundario px-4 py-3 text-xs leading-relaxed text-tenue">
      ${texto}
    </div>
  `;
}

/* -----------------------------------------------------------------------------
   7) RENDER DEL INDICADOR DE PASOS (stepper)
   ----------------------------------------------------------------------------- */
function renderStepper() {
  const contenedor = document.getElementById("stepper");
  let html = "";

  for (let i = 1; i <= TOTAL_PASOS; i++) {
    const completado = i < pasoActual;
    const activo = i === pasoActual;
    const claseCirculo = activo
      ? "bg-primario text-tarjeta border-primario"
      : completado
      ? "bg-primario/20 text-primario-oscuro border-primario/40"
      : "bg-tarjeta text-tenue border-borde";

    html += `
      <div class="flex flex-1 flex-col items-center">
        <div class="flex h-9 w-9 items-center justify-center rounded-full border text-sm font-semibold ${claseCirculo}">
          ${completado ? "&#10003;" : i}
        </div>
        <span class="mt-1 hidden text-[11px] text-tenue sm:block">${titulosPasos[i - 1]}</span>
      </div>
    `;

    if (i < TOTAL_PASOS) {
      html += `<div class="mx-1 h-0.5 flex-1 ${
        i < pasoActual ? "bg-primario" : "bg-borde"
      }"></div>`;
    }
  }

  contenedor.innerHTML = html;
}

/* -----------------------------------------------------------------------------
   8) PASO 1 — SERVICIOS
   ----------------------------------------------------------------------------- */
function renderPasoServicios() {
  const sel = reserva.seleccion;
  let html = `<div class="aparecer">`;
  html += `<h2 class="mb-1 font-titulo text-2xl font-semibold">Elegí tus servicios</h2>`;
  html += `<p class="mb-4 text-sm text-tenue">Podés combinar varios. El total se calcula automáticamente.</p>`;

  /* ---- MANICURÍA: MANOS ---- */
  let manosHtml = "";

  // Quitar
  manosHtml += filaOpcion({
    etiqueta: "Quitar",
    seleccionado: sel.manos.quitar,
    accion: "manos-quitar-toggle",
  });
  if (sel.manos.quitar) {
    let subQuitar = "";
    opcionesQuitar.forEach((opcion) => {
      subQuitar += filaOpcion({
        etiqueta: opcion.etiqueta,
        ocultarPrecio: true,
        seleccionado: sel.manos.quitarTipo === opcion.id,
        accion: `manos-quitar-tipo:${opcion.id}`,
      });
    });
    manosHtml += `<div class="ml-3 space-y-2 border-l-2 border-primario/30 pl-3">${subQuitar}</div>`;
  }

  // Colocar
  manosHtml += filaOpcion({
    etiqueta: "Colocar",
    seleccionado: sel.manos.colocar.length > 0,
    accion: "manos-colocar-toggle",
  });
  if (sel.manos.colocar.length > 0 || sel.manos._mostrarColocar) {
    let subColocar = "";
    opcionesColocar.forEach((opcion) => {
      subColocar += filaOpcion({
        etiqueta: opcion.etiqueta,
        precio: opcion.precio,
        seleccionado: sel.manos.colocar.includes(opcion.id),
        accion: `manos-colocar:${opcion.id}`,
      });
    });
    manosHtml += `<div class="ml-3 space-y-2 border-l-2 border-primario/30 pl-3">${subColocar}</div>`;
  }

  html += tarjeta("Manicuría — Manos", manosHtml);

  /* ---- MANICURÍA: PIES ---- */
  let piesHtml = "";
  piesHtml += filaOpcion({
    etiqueta: pies.semipermanente.etiqueta,
    precio: pies.semipermanente.precio,
    seleccionado: sel.pies.semipermanente,
    accion: "pies-semi-toggle",
  });
  html += tarjeta("Manicuría — Pies", piesHtml);

  /* ---- RECONSTRUCCIÓN DE UÑA (NUEVO) ---- */
  let reconHtml = "";
  const cant = sel.reconstruccion;
  reconHtml += `
    <div class="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
      cant > 0 ? "border-primario bg-suave" : "border-borde bg-tarjeta"
    }">
      <div>
        <p class="text-sm font-medium">${reconstruccionData.etiqueta}</p>
        <p class="text-xs text-tenue">${formatearDinero(reconstruccionData.precio)} por ${reconstruccionData.unidad}</p>
      </div>
      <div class="flex items-center gap-2">
        <button type="button" data-accion="recon-menos"
          class="flex h-8 w-8 items-center justify-center rounded-full border border-borde bg-tarjeta text-lg font-semibold text-primario-oscuro disabled:opacity-40"
          ${cant <= 0 ? "disabled" : ""}>&minus;</button>
        <span class="w-6 text-center text-sm font-semibold">${cant}</span>
        <button type="button" data-accion="recon-mas"
          class="flex h-8 w-8 items-center justify-center rounded-full border border-borde bg-tarjeta text-lg font-semibold text-primario-oscuro">+</button>
      </div>
    </div>
  `;
  html += tarjeta("Reconstrucción de uña", reconHtml);

  /* ---- CATEGORÍAS SIMPLES ---- */
  categoriasSimples.forEach((categoria) => {
    let catHtml = "";
    categoria.opciones.forEach((opcion) => {
      catHtml += filaOpcion({
        etiqueta: opcion.etiqueta,
        precio: opcion.precio,
        seleccionado: sel.simple.includes(opcion.id),
        accion: `simple:${opcion.id}`,
      });
    });
    html += tarjeta(categoria.titulo, catHtml);
  });

  /* ---- AVISO DE GARANTÍA ---- */
  html += aviso(
    "Garantía de 3 días: si tenés algún inconveniente con el servicio, contactanos dentro de los 3 días para solucionarlo sin cargo."
  );

  html += `</div>`;
  document.getElementById("app").innerHTML = html;
}

/* -----------------------------------------------------------------------------
   9) PASO 2 — FECHA Y HORA
   ----------------------------------------------------------------------------- */
function renderPasoFechaHora() {
  let html = `<div class="aparecer">`;
  html += `<h2 class="mb-1 font-titulo text-2xl font-semibold">Elegí fecha y horario</h2>`;
  html += `<p class="mb-4 text-sm text-tenue">Atendemos de lunes a sábado, de 09:00 a 20:00 hs.</p>`;

  /* ---- CALENDARIO ---- */
  const anio = mesCalendario.getFullYear();
  const mes = mesCalendario.getMonth();
  const primerDia = new Date(anio, mes, 1);
  const diasEnMes = new Date(anio, mes + 1, 0).getDate();
  // getDay(): 0=Domingo..6=Sábado. Convertimos a lunes=0
  let offset = primerDia.getDay() - 1;
  if (offset < 0) offset = 6;

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const nombreMes = mesCalendario.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  const diasSemana = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

  let cal = `
    <div class="mb-4 rounded-3xl border border-borde bg-tarjeta p-5 shadow-sm">
      <div class="mb-3 flex items-center justify-between">
        <button type="button" data-accion="mes-anterior"
          class="flex h-9 w-9 items-center justify-center rounded-full border border-borde text-primario-oscuro hover:bg-suave">&#8249;</button>
        <span class="font-titulo text-lg font-semibold capitalize">${nombreMes}</span>
        <button type="button" data-accion="mes-siguiente"
          class="flex h-9 w-9 items-center justify-center rounded-full border border-borde text-primario-oscuro hover:bg-suave">&#8250;</button>
      </div>
      <div class="grid grid-cols-7 gap-1 text-center text-xs text-tenue">
        ${diasSemana.map((d) => `<span>${d}</span>`).join("")}
      </div>
      <div class="mt-1 grid grid-cols-7 gap-1">
  `;

  // Celdas vacías previas
  for (let i = 0; i < offset; i++) cal += `<span></span>`;

  // Días del mes
  for (let dia = 1; dia <= diasEnMes; dia++) {
    const fecha = new Date(anio, mes, dia);
    const diaSemana = fecha.getDay(); // 0=Dom..6=Sáb
    const esPasado = fecha < hoy;
    const esDomingo = diaSemana === 0;
    const habilitado = !esPasado && !esDomingo && HORARIO.diasAbiertos.includes(diaSemana);
    const iso = `${anio}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
    const seleccionado = reserva.fecha === iso;

    let clase = "celda-dia flex items-center justify-center rounded-xl text-sm ";
    if (!habilitado) {
      clase += "text-borde cursor-not-allowed line-through";
    } else if (seleccionado) {
      clase += "bg-primario text-tarjeta font-semibold";
    } else {
      clase += "text-texto hover:bg-suave";
    }

    cal += `<button type="button" class="${clase}" ${
      habilitado ? `data-accion="elegir-fecha:${iso}"` : "disabled"
    }>${dia}</button>`;
  }

  cal += `</div></div>`;
  html += cal;

  /* ---- HORARIOS ---- */
  if (reserva.fecha) {
    let horarios = "";
    for (let h = HORARIO.horaInicio; h <= HORARIO.horaFin; h++) {
      const etiquetaHora = `${String(h).padStart(2, "0")}:00`;
      const seleccionado = reserva.hora === etiquetaHora;
      horarios += `
        <button type="button" data-accion="elegir-hora:${etiquetaHora}"
          class="rounded-2xl border px-3 py-2 text-sm font-medium transition ${
            seleccionado
              ? "border-primario bg-primario text-tarjeta"
              : "border-borde bg-tarjeta hover:border-primario/60"
          }">${etiquetaHora}</button>
      `;
    }
    html += `
      <div class="mb-4 rounded-3xl border border-borde bg-tarjeta p-5 shadow-sm">
        <h3 class="mb-3 font-titulo text-lg font-semibold">Horarios disponibles</h3>
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-4">${horarios}</div>
      </div>
    `;
  }

  html += aviso(
    `Tolerancia de ${NEGOCIO.minutosTolerancia} minutos. Pasado ese tiempo el turno podría reprogramarse.`
  );

  html += `</div>`;
  document.getElementById("app").innerHTML = html;
}

/* -----------------------------------------------------------------------------
   10) PASO 3 — DATOS DEL CLIENTE
   ----------------------------------------------------------------------------- */
function renderPasoDatos() {
  const c = reserva.cliente;
  let html = `<div class="aparecer">`;
  html += `<h2 class="mb-1 font-titulo text-2xl font-semibold">Tus datos</h2>`;
  html += `<p class="mb-4 text-sm text-tenue">Los usamos solo para coordinar tu turno.</p>`;

  html += `
    <div class="space-y-4 rounded-3xl border border-borde bg-tarjeta p-5 shadow-sm">
      <div>
        <label for="campo-nombre" class="mb-1 block text-sm font-medium">Nombre</label>
        <input id="campo-nombre" type="text" value="${c.nombre}" data-campo="nombre"
          class="w-full rounded-2xl border border-borde bg-fondo px-4 py-3 text-sm outline-none focus:border-primario"
          placeholder="Ej: María" />
      </div>
      <div>
        <label for="campo-apellido" class="mb-1 block text-sm font-medium">Apellido</label>
        <input id="campo-apellido" type="text" value="${c.apellido}" data-campo="apellido"
          class="w-full rounded-2xl border border-borde bg-fondo px-4 py-3 text-sm outline-none focus:border-primario"
          placeholder="Ej: González" />
      </div>
      <div>
        <label for="campo-telefono" class="mb-1 block text-sm font-medium">Teléfono de contacto</label>
        <input id="campo-telefono" type="tel" value="${c.telefono}" data-campo="telefono"
          class="w-full rounded-2xl border border-borde bg-fondo px-4 py-3 text-sm outline-none focus:border-primario"
          placeholder="Ej: 11 2345 6789" />
        <p class="mt-1 text-xs text-tenue">Ingresá al menos 8 dígitos.</p>
      </div>
    </div>
  `;

  html += `</div>`;
  document.getElementById("app").innerHTML = html;
}

/* -----------------------------------------------------------------------------
   11) PASO 4 — CONFIRMACIÓN
   ----------------------------------------------------------------------------- */
function renderPasoConfirmacion() {
  const sel = reserva.seleccion;
  const items = obtenerItems(sel);
  const total = calcularTotal(sel);
  const c = reserva.cliente;

  let html = `<div class="aparecer">`;
  html += `<h2 class="mb-1 font-titulo text-2xl font-semibold">Confirmá tu reserva</h2>`;
  html += `<p class="mb-4 text-sm text-tenue">Revisá el detalle antes de enviarlo por WhatsApp.</p>`;

  /* Resumen del turno */
  html += `
    <section class="mb-4 rounded-3xl border border-borde bg-tarjeta p-5 shadow-sm">
      <h3 class="mb-3 font-titulo text-lg font-semibold">Tu turno</h3>
      <div class="space-y-1 text-sm">
        <p><span class="text-tenue">Clienta:</span> ${c.nombre} ${c.apellido}</p>
        <p><span class="text-tenue">Teléfono:</span> ${c.telefono}</p>
        <p class="capitalize"><span class="text-tenue">Fecha:</span> ${formatearFecha(reserva.fecha)}</p>
        <p><span class="text-tenue">Hora:</span> ${reserva.hora} hs</p>
      </div>
    </section>
  `;

  /* Detalle de servicios */
  let detalle = "";
  items.forEach((item) => {
    const derecha = item.ocultarPrecio
      ? `<span class="text-xs font-medium text-tenue">incluido</span>`
      : `<span class="text-sm font-semibold">${formatearDinero(item.precio)}</span>`;
    detalle += `
      <div class="flex items-center justify-between gap-3 border-b border-borde/60 py-2 last:border-0">
        <span class="text-sm">${item.etiqueta}</span>
        ${derecha}
      </div>
    `;
  });
  html += `
    <section class="mb-4 rounded-3xl border border-borde bg-tarjeta p-5 shadow-sm">
      <h3 class="mb-2 font-titulo text-lg font-semibold">Detalle de servicios</h3>
      ${detalle}
      <div class="mt-3 flex items-center justify-between border-t border-borde pt-3">
        <span class="font-titulo text-lg font-semibold">Total</span>
        <span class="font-titulo text-xl font-bold text-primario-oscuro">${formatearDinero(total)}</span>
      </div>
    </section>
  `;

  /* Seña + alias bancario */
  html += `
    <section class="mb-4 rounded-3xl border border-primario/40 bg-suave p-5 shadow-sm">
      <h3 class="mb-2 font-titulo text-lg font-semibold">Seña para congelar el turno</h3>
      <p class="mb-3 text-sm text-tenue">
        Para reservar realizá una seña de <strong class="text-texto">${formatearDinero(NEGOCIO.montoSena)}</strong>
        dentro de los <strong class="text-texto">${NEGOCIO.minutosSena} minutos</strong> y enviá el comprobante por WhatsApp.
      </p>
      <div class="flex items-center justify-between gap-3 rounded-2xl border border-borde bg-tarjeta px-4 py-3">
        <div>
          <p class="text-xs text-tenue">Alias</p>
          <p id="texto-alias" class="text-sm font-semibold tracking-wide">${NEGOCIO.aliasBancario}</p>
        </div>
        <button type="button" id="btn-copiar" data-accion="copiar-alias"
          class="rounded-xl border border-primario px-4 py-2 text-sm font-semibold text-primario-oscuro transition hover:bg-suave">
          Copiar
        </button>
      </div>
    </section>
  `;

  html += `</div>`;
  document.getElementById("app").innerHTML = html;
}
  
/* -----------------------------------------------------------------------------
   12) BARRA INFERIOR: TOTAL + NAVEGACIÓN
   ----------------------------------------------------------------------------- */
function renderBarraInferior() {
  const total = calcularTotal(reserva.seleccion);
  const resumen = document.getElementById("resumen-total");
  const nav = document.getElementById("nav-botones");

  /* Total actual (se muestra en los pasos 1 a 3) */
  if (pasoActual < 4) {
    resumen.innerHTML = `
      <span class="text-tenue">Total actual</span>
      <span class="font-titulo text-lg font-bold text-primario-oscuro">${formatearDinero(total)}</span>
    `;
    resumen.classList.remove("hidden");
  } else {
    resumen.innerHTML = "";
    resumen.classList.add("hidden");
  }

  /* Botones de navegación */
  let botones = "";

  // Botón "Atrás" (desde el paso 2 en adelante)
  if (pasoActual > 1) {
    botones += `
      <button type="button" data-accion="paso-atras"
        class="rounded-2xl border border-borde bg-tarjeta px-5 py-3 text-sm font-semibold text-texto transition hover:bg-suave">
        Atrás
      </button>
    `;
  }

  if (pasoActual < 4) {
    // Botón "Siguiente"
    botones += `
      <button type="button" data-accion="paso-siguiente"
        class="flex-1 rounded-2xl bg-primario px-5 py-3 text-sm font-semibold text-tarjeta transition hover:bg-primario-oscuro">
        Siguiente
      </button>
    `;
  } else {
    // Cambiamos el <a> por un <button type="button"> para poder ejecutar lógica antes de redirigir
    botones += `
      <button type="button" onclick="guardarTurnoEnDB()"
        class="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-primario px-5 py-3 text-sm font-semibold text-tarjeta transition hover:bg-primario-oscuro">
        Enviar reserva por WhatsApp
      </button>
    `;
  }

  

  nav.innerHTML = botones;
}


async function guardarTurnoEnDB(evento) { 
    // 1. Buscamos el botón de forma segura para cambiarle el texto
    const btn = evento ? evento.target.closest('button') : null;
    let textoOriginal = "";
    
    if (btn) {
        textoOriginal = btn.innerHTML;
        btn.innerHTML = "Guardando...";
        btn.disabled = true;
    }

    // 2. Calculamos el momento exacto de la creación
    const ahora = new Date();
    const año = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const dia = String(ahora.getDate()).padStart(2, '0');
    const horas = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    const segundos = String(ahora.getSeconds()).padStart(2, '0');
    const fechaCreacionExacta = `${año}-${mes}-${dia} ${horas}:${minutos}:${segundos}`;

    // 3. Preparamos los datos
    const datosReserva = {
        cliente: `${reserva.cliente.nombre} ${reserva.cliente.apellido}`,
        telefono: reserva.cliente.telefono,
        servicios: obtenerItems(reserva.seleccion).map(i => i.etiqueta).join(", "),
        total: calcularTotal(reserva.seleccion),
        fecha: reserva.fecha,
        hora: reserva.hora,
        fecha_creacion: fechaCreacionExacta 
    };

    try {
        // 4. Enviamos los datos a SQLite
        const respuesta = await fetch('api_cliente.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datosReserva)
        });

        const resultado = await respuesta.json();

        if (resultado.success) {
            // 5. Si todo salió bien, vamos a WhatsApp
            window.location.href = construirUrlWhatsapp(); 
        } else {
            alert("Hubo un error al guardar: " + resultado.error);
            if(btn) { btn.innerHTML = textoOriginal; btn.disabled = false; }
        }
    } catch (error) {
        console.error("Error al conectar con la DB:", error);
        alert("No se pudo conectar con el servidor para guardar el turno.");
        if(btn) { btn.innerHTML = textoOriginal; btn.disabled = false; }
    }
}
/* -----------------------------------------------------------------------------
   13) RENDER PRINCIPAL
   ----------------------------------------------------------------------------- */
function renderizar() {
  renderStepper();

  switch (pasoActual) {
    case 1:
      renderPasoServicios();
      break;
    case 2:
      renderPasoFechaHora();
      break;
    case 3:
      renderPasoDatos();
      break;
    case 4:
      renderPasoConfirmacion();
      break;
  }

  renderBarraInferior();
}

/* -----------------------------------------------------------------------------
   14) NAVEGACIÓN ENTRE PASOS (con validaciones)
   ----------------------------------------------------------------------------- */
function irSiguiente() {
  // Validación por paso
  if (pasoActual === 1) {
    if (!hayServicios(reserva.seleccion)) {
      alert("Elegí al menos un servicio para continuar.");
      return;
    }
    if (!manosEsValido(reserva.seleccion)) {
      alert("Marcaste 'Quitar': elegí el tipo de retiro.");
      return;
    }
  }
  if (pasoActual === 2) {
    if (!reserva.fecha) {
      alert("Elegí una fecha para tu turno.");
      return;
    }
    if (!reserva.hora) {
      alert("Elegí un horario para tu turno.");
      return;
    }
  }
  if (pasoActual === 3) {
    if (!validarCliente(reserva.cliente)) {
      alert("Completá tu nombre, apellido y un teléfono válido (mínimo 8 dígitos).");
      return;
    }
  }

  if (pasoActual < TOTAL_PASOS) {
    pasoActual++;
    renderizar();
    window.scrollTo({ top: 0, behavior: "smooth" }); // <-- Aquí está el cambio
  }
}

function irAtras() {
  if (pasoActual > 1) {
    pasoActual--;
    renderizar();
    window.scrollTo({ top: 0, behavior: "smooth" }); // <-- Y aquí también
  }
}

/* -----------------------------------------------------------------------------
   15) MANEJO DE ACCIONES (delegación de eventos por clic)
   ----------------------------------------------------------------------------- */
function manejarClic(evento) {
  const objetivo = evento.target.closest("[data-accion]");
  if (!objetivo) return;

  const accion = objetivo.getAttribute("data-accion");
  const sel = reserva.seleccion;

  /* --- Navegación --- */
  if (accion === "paso-siguiente") return irSiguiente();
  if (accion === "paso-atras") return irAtras();

  /* --- Manos: Quitar --- */
  if (accion === "manos-quitar-toggle") {
    sel.manos.quitar = !sel.manos.quitar;
    if (!sel.manos.quitar) sel.manos.quitarTipo = null;
    return renderizar();
  }
  if (accion.startsWith("manos-quitar-tipo:")) {
    const tipo = accion.split(":")[1];
    sel.manos.quitarTipo = sel.manos.quitarTipo === tipo ? null : tipo;
    return renderizar();
  }

  /* --- Manos: Colocar --- */
  if (accion === "manos-colocar-toggle") {
    if (sel.manos.colocar.length > 0 || sel.manos._mostrarColocar) {
      // Ocultar y limpiar
      sel.manos.colocar = [];
      sel.manos._mostrarColocar = false;
    } else {
      sel.manos._mostrarColocar = true;
    }
    return renderizar();
  }
  if (accion.startsWith("manos-colocar:")) {
    const id = accion.split(":")[1];
    if (sel.manos.colocar.includes(id)) {
      sel.manos.colocar = sel.manos.colocar.filter((x) => x !== id);
    } else {
      sel.manos.colocar.push(id);
    }
    sel.manos._mostrarColocar = true;
    return renderizar();
  }

/* --- Pies --- */
  if (accion === "pies-semi-toggle") {
    sel.pies.semipermanente = !sel.pies.semipermanente;
    return renderizar();
  }
  
  /* --- Reconstrucción --- */
  if (accion === "recon-mas") {
    sel.reconstruccion++; // Ahora suma a la propiedad independiente
    return renderizar();
  }
  if (accion === "recon-menos") {
    if (sel.reconstruccion > 0) sel.reconstruccion--; // Ahora resta a la propiedad independiente
    return renderizar();
  }

  /* --- Categorías simples --- */
  if (accion.startsWith("simple:")) {
    const id = accion.split(":")[1];
    if (sel.simple.includes(id)) {
      sel.simple = sel.simple.filter((x) => x !== id);
    } else {
      sel.simple.push(id);
    }
    return renderizar();
  }

  /* --- Calendario --- */
  if (accion === "mes-anterior") {
    mesCalendario = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() - 1, 1);
    return renderizar();
  }
  if (accion === "mes-siguiente") {
    mesCalendario = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() + 1, 1);
    return renderizar();
  }
  if (accion.startsWith("elegir-fecha:")) {
    reserva.fecha = accion.split(":")[1];
    reserva.hora = null; // reiniciar hora al cambiar de fecha
    return renderizar();
  }
  if (accion.startsWith("elegir-hora:")) {
    // Usamos replace para quitar solo la etiqueta y no romper los minutos
    reserva.hora = accion.replace("elegir-hora:", "");
    return renderizar();
  }

  /* --- Copiar alias --- */
  if (accion === "copiar-alias") {
    copiarAlias(objetivo);
    return;
  }
}

/* Copia el alias al portapapeles con feedback visual */
function copiarAlias(boton) {
  const texto = NEGOCIO.aliasBancario;

  const alExito = () => {
    boton.textContent = "¡Copiado!";
    boton.classList.add("copiado");
    setTimeout(() => {
      boton.textContent = "Copiar";
      boton.classList.remove("copiado");
    }, 2000);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(alExito).catch(() => copiaAlternativa(texto, alExito));
  } else {
    copiaAlternativa(texto, alExito);
  }
}

/* Método alternativo de copiado para navegadores sin API de portapapeles */
function copiaAlternativa(texto, alExito) {
  const area = document.createElement("textarea");
  area.value = texto;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand("copy");
    alExito();
  } catch (e) {
    alert("No se pudo copiar. Alias: " + texto);
  }
  document.body.removeChild(area);
}

/* -----------------------------------------------------------------------------
   16) MANEJO DE INPUTS (datos del cliente)
   ----------------------------------------------------------------------------- */
function manejarInput(evento) {
  const campo = evento.target.getAttribute("data-campo");
  if (!campo) return;
  reserva.cliente[campo] = evento.target.value;
  // No re-renderizamos para no perder el foco del input.
}

/* -----------------------------------------------------------------------------
   17) INICIO
   ----------------------------------------------------------------------------- */
document.addEventListener("click", manejarClic);
document.addEventListener("input", manejarInput);
document.addEventListener("DOMContentLoaded", renderizar);
