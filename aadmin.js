// ==========================================
// 1. NAVEGACIÓN
// ==========================================
function cambiarVista(vistaDestino) {
  document.getElementById('vista-solicitudes').classList.add('hidden');
  document.getElementById('vista-agendados').classList.add('hidden');
  document.getElementById('vista-ganancias').classList.add('hidden');
  
  document.getElementById(`vista-${vistaDestino}`).classList.remove('hidden');

  const botones = ['btn-solicitudes', 'btn-agendados', 'btn-ganancias'];
  botones.forEach(id => {
    const btn = document.getElementById(id);
    btn.classList.remove('bg-primario', 'text-white', 'shadow-sm');
    btn.classList.add('text-texto');
  });

  const btnActivo = document.getElementById(`btn-${vistaDestino}`);
  btnActivo.classList.remove('text-texto');
  btnActivo.classList.add('bg-primario', 'text-white', 'shadow-sm');

  if(vistaDestino === 'agendados') renderizarCalendarioTurnos();
}


// ==========================================
// 2. CARGA DE DATOS (REAL)
// ==========================================
let solicitudesPendientes = [];
let turnosAgendados = [];
let mesActualAdmin = new Date();

async function cargarDatos() {
  // Pedimos solicitudes y agendados
  const resSol = await fetch('api_admin.php?accion=pendientes');
  solicitudesPendientes = await resSol.json();
  
  const resAgend = await fetch('api_admin.php?accion=agendados');
  turnosAgendados = await resAgend.json();
  
  renderizarSolicitudes();
}


// ==========================================
// 3. VISTA 1: SOLICITUDES (MANUAL)
// ==========================================
function renderizarSolicitudes() {
  const contenedor = document.getElementById('contenedor-solicitudes');
  if (solicitudesPendientes.length === 0) {
    contenedor.innerHTML = '<p class="text-gray-500 italic col-span-full">No hay solicitudes pendientes.</p>';
    return;
  }
  
  let html = '';
  solicitudesPendientes.forEach(solicitud => {
    html += `
      <div class="bg-tarjeta border border-borde rounded-2xl p-5 shadow-sm flex flex-col gap-3">
        <div>
          <h3 class="font-bold text-lg text-primario-oscuro">${solicitud.cliente}</h3>
          <p class="text-sm text-gray-500">📞 ${solicitud.telefono}</p>
        </div>
        <div class="bg-fondo p-3 rounded-xl border border-borde text-sm">
          <p><strong>Día:</strong> ${solicitud.fecha} a las ${solicitud.hora} hs</p>
          <p><strong>Servicios:</strong> ${solicitud.servicios}</p>
          <p class="mt-2 text-lg font-bold text-texto">Total: $${parseFloat(solicitud.total).toLocaleString("es-AR")}</p>
        </div>
        <div class="flex gap-2 mt-auto pt-2">
          <button onclick="cambiarEstadoTurno(${solicitud.id}, 'agendado')" class="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold py-2 rounded-xl transition text-sm">✅ Aceptar</button>
          <button onclick="cambiarEstadoTurno(${solicitud.id}, 'rechazado')" class="flex-1 bg-red-100 hover:bg-red-200 text-red-700 font-semibold py-2 rounded-xl transition text-sm">❌ Rechazar</button>
        </div>
      </div>
    `;
  });
  contenedor.innerHTML = html;
}

async function cambiarEstadoTurno(id, nuevoEstado) {
  const msg = nuevoEstado === 'agendado' ? "¿Aceptar este turno?" : "¿Rechazar este turno?";
  if(confirm(msg)) {
    const res = await fetch('api_admin.php?accion=cambiar_estado', {
      method: 'POST',
      body: JSON.stringify({ id, estado: nuevoEstado })
    });
    const data = await res.json();
    if(data.success) {
      cargarDatos(); // Recargamos todo para actualizar vistas
    }
  }
}

// ==========================================
// 4. VISTA 2: CALENDARIO DE TURNOS AGENDADOS
// ==========================================
function renderizarCalendarioTurnos() {
  const contenedor = document.getElementById('contenedor-calendario-turnos');
  
  const anio = mesActualAdmin.getFullYear();
  const mes = mesActualAdmin.getMonth();
  const primerDia = new Date(anio, mes, 1);
  const diasEnMes = new Date(anio, mes + 1, 0).getDate();
  
  let offset = primerDia.getDay() - 1;
  if (offset < 0) offset = 6; // Lunes como primer día

  const nombreMes = mesActualAdmin.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  const diasSemana = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

  // Construir el encabezado del calendario
  let html = `
    <div class="mb-4 flex items-center justify-between">
      <button onclick="cambiarMesAdmin(-1)" class="h-10 w-10 rounded-full border border-borde hover:bg-suave text-xl font-bold">&lsaquo;</button>
      <span class="text-xl font-bold capitalize text-primario-oscuro">${nombreMes}</span>
      <button onclick="cambiarMesAdmin(1)" class="h-10 w-10 rounded-full border border-borde hover:bg-suave text-xl font-bold">&rsaquo;</button>
    </div>
    <div class="grid grid-cols-7 gap-2 text-center text-sm font-semibold text-gray-500 mb-2">
      ${diasSemana.map(d => `<span>${d}</span>`).join("")}
    </div>
    <div class="grid grid-cols-7 gap-2">
  `;

  // Celdas vacías
  for (let i = 0; i < offset; i++) html += `<div></div>`;

  // Días del mes
  for (let dia = 1; dia <= diasEnMes; dia++) {
    // Formatear fecha a YYYY-MM-DD para comparar con la base de datos
    const fechaISO = `${anio}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
    
    // Buscar si hay turnos ese día
    const turnosDelDia = turnosAgendados.filter(t => t.fecha === fechaISO);
    const tieneTurnos = turnosDelDia.length > 0;

    // Si tiene turnos, lo pintamos de verde y lo hacemos clickeable
    let clasesBoton = "h-12 flex items-center justify-center rounded-xl font-medium transition-all ";
    if (tieneTurnos) {
      clasesBoton += "bg-green-100 text-green-800 border border-green-300 hover:bg-green-200 cursor-pointer shadow-sm";
    } else {
      clasesBoton += "bg-fondo text-texto border border-borde hover:bg-gray-100 cursor-pointer";
    }

    html += `<button onclick="verDetalleDia('${fechaISO}')" class="${clasesBoton}">
               ${dia}
             </button>`;
  }

  html += `</div>`;
  
  // Contenedor dinámico donde aparecerán los detalles de los turnos al hacer clic en un día
  html += `<div id="detalle-turnos-dia" class="mt-6 border-t border-borde pt-4">
             <p class="text-center text-gray-400 italic">Haz clic en un día para ver los turnos agendados.</p>
           </div>`;

  contenedor.innerHTML = html;
}

function cambiarMesAdmin(direccion) {
  mesActualAdmin.setMonth(mesActualAdmin.getMonth() + direccion);
  renderizarCalendarioTurnos();
}

// Función para mostrar la lista de turnos cuando se hace clic en un día del calendario
function verDetalleDia(fechaISO) {
  const contenedorDetalle = document.getElementById('detalle-turnos-dia');
  const turnosDelDia = turnosAgendados.filter(t => t.fecha === fechaISO);

  // Convertimos la fecha a formato legible (DD/MM/YYYY)
  const partesFecha = fechaISO.split('-');
  const fechaLinda = `${partesFecha[2]}/${partesFecha[1]}/${partesFecha[0]}`;

  if (turnosDelDia.length === 0) {
    contenedorDetalle.innerHTML = `<p class="text-center text-gray-500">No hay turnos agendados para el día ${fechaLinda}.</p>`;
    return;
  }

  // Ordenar los turnos por hora (de más temprano a más tarde)
  turnosDelDia.sort((a, b) => a.hora.localeCompare(b.hora));

  let htmlDetalle = `<h3 class="text-lg font-bold text-primario-oscuro mb-4">Turnos del día ${fechaLinda}</h3>`;
  htmlDetalle += `<div class="flex flex-col gap-3">`;

  turnosDelDia.forEach(turno => {
    htmlDetalle += `
      <div class="flex items-center justify-between bg-fondo border border-green-200 rounded-xl p-4 shadow-sm border-l-4 border-l-green-500">
        <div>
          <p class="font-bold text-texto text-lg">${turno.hora} hs <span class="text-gray-500 font-normal text-base ml-2">| ${turno.cliente}</span></p>
          <p class="text-sm text-gray-600 mt-1">💅 ${turno.servicios}</p>
          <p class="text-sm text-gray-500 mt-1">📞 ${turno.telefono}</p>
        </div>
        <div class="text-right">
          <p class="font-bold text-green-700">$${turno.total.toLocaleString('es-AR')}</p>
        </div>
      </div>
    `;
  });

  htmlDetalle += `</div>`;
  contenedorDetalle.innerHTML = htmlDetalle;
}
// ==========================================
// 4. VISTA 2: CALENDARIO DE TURNOS AGENDADOS
// ==========================================
function renderizarCalendarioTurnos() {
  const contenedor = document.getElementById('contenedor-calendario-turnos');
  
  const anio = mesActualAdmin.getFullYear();
  const mes = mesActualAdmin.getMonth();
  const primerDia = new Date(anio, mes, 1);
  const diasEnMes = new Date(anio, mes + 1, 0).getDate();
  
  let offset = primerDia.getDay() - 1;
  if (offset < 0) offset = 6; 

  const nombreMes = mesActualAdmin.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  const diasSemana = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

  let html = `
    <div class="mb-4 flex items-center justify-between">
      <button onclick="cambiarMesAdmin(-1)" class="h-10 w-10 rounded-full border border-borde hover:bg-suave text-xl font-bold">&lsaquo;</button>
      <span class="text-xl font-bold capitalize text-primario-oscuro">${nombreMes}</span>
      <button onclick="cambiarMesAdmin(1)" class="h-10 w-10 rounded-full border border-borde hover:bg-suave text-xl font-bold">&rsaquo;</button>
    </div>
    <div class="grid grid-cols-7 gap-2 text-center text-sm font-semibold text-gray-500 mb-2">
      ${diasSemana.map(d => `<span>${d}</span>`).join("")}
    </div>
    <div class="grid grid-cols-7 gap-2">
  `;

  for (let i = 0; i < offset; i++) html += `<div></div>`;

  for (let dia = 1; dia <= diasEnMes; dia++) {
    const fechaISO = `${anio}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
    const turnosDelDia = turnosAgendados.filter(t => t.fecha === fechaISO);
    const tieneTurnos = turnosDelDia.length > 0;

    let clasesBoton = "h-12 flex items-center justify-center rounded-xl font-medium transition-all ";
    if (tieneTurnos) {
      clasesBoton += "bg-green-100 text-green-800 border border-green-300 hover:bg-green-200 cursor-pointer shadow-sm";
    } else {
      clasesBoton += "bg-fondo text-texto border border-borde hover:bg-gray-100 cursor-pointer";
    }

    html += `<button onclick="verDetalleDia('${fechaISO}')" class="${clasesBoton}">${dia}</button>`;
  }

  html += `</div>`;
  html += `<div id="detalle-turnos-dia" class="mt-6 border-t border-borde pt-4">
             <p class="text-center text-gray-400 italic">Haz clic en un día para ver los turnos agendados.</p>
           </div>`;

  contenedor.innerHTML = html;
}

function cambiarMesAdmin(direccion) {
  mesActualAdmin.setMonth(mesActualAdmin.getMonth() + direccion);
  renderizarCalendarioTurnos();
}

function verDetalleDia(fechaISO) {
  const contenedorDetalle = document.getElementById('detalle-turnos-dia');
  const turnosDelDia = turnosAgendados.filter(t => t.fecha === fechaISO);

  const partesFecha = fechaISO.split('-');
  const fechaLinda = `${partesFecha[2]}/${partesFecha[1]}/${partesFecha[0]}`;

  if (turnosDelDia.length === 0) {
    contenedorDetalle.innerHTML = `<p class="text-center text-gray-500">No hay turnos agendados para el día ${fechaLinda}.</p>`;
    return;
  }

  turnosDelDia.sort((a, b) => a.hora.localeCompare(b.hora));

  let htmlDetalle = `<h3 class="text-lg font-bold text-primario-oscuro mb-4">Turnos del día ${fechaLinda}</h3>`;
  htmlDetalle += `<div class="flex flex-col gap-3">`;

  turnosDelDia.forEach(turno => {
    htmlDetalle += `
      <div class="flex items-center justify-between bg-fondo border border-green-200 rounded-xl p-4 shadow-sm border-l-4 border-l-green-500">
        <div>
          <p class="font-bold text-texto text-lg">${turno.hora} hs <span class="text-gray-500 font-normal text-base ml-2">| ${turno.cliente}</span></p>
          <p class="text-sm text-gray-600 mt-1">💅 ${turno.servicios}</p>
          <p class="text-sm text-gray-500 mt-1">📞 ${turno.telefono}</p>
        </div>
        <div class="text-right">
          <p class="font-bold text-green-700">$${parseFloat(turno.total).toLocaleString('es-AR')}</p>
        </div>
      </div>
    `;
  });


  
  htmlDetalle += `</div>`;
  contenedorDetalle.innerHTML = htmlDetalle;
}
// ==========================================
// 5. INICIALIZACIÓN
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  // Cuando carga la página, pedimos los datos reales a la DB
  cargarSolicitudesDesdeDB();
  cargarAgendadosDesdeDB();
  
  // Refrescamos las solicitudes cada 10 segundos por si entran turnos nuevos
  setInterval(cargarSolicitudesDesdeDB, 10000); 
});