// ===== CLASE PRINCIPAL =====
class DashboardProductividad {
  constructor() {
    this.tareas = this.cargarTareas();
    this.estadisticas = this.cargarEstadisticas();
    this.modoOscuro = localStorage.getItem('modoOscuro') === 'true';
    
    // Estado del temporizador
    this.temporizador = {
      activo: false,
      tiempoRestante: 25 * 60,
      tiempoTotal: 25 * 60,
      modo: 'trabajo',
      intervalo: null
    };

    this.inicializar();
  }

  inicializar() {
    this.configurarEventListeners();
    this.actualizarInterfaz();
    this.aplicarModoOscuro();
    this.actualizarGraficoSemanal();
  }

  // ===== GESTIÓN DE ESTADÍSTICAS =====
  cargarEstadisticas() {
    const hoy = new Date().toDateString();
    const estadisticas = JSON.parse(localStorage.getItem('estadisticas')) || {};
    
    // Resetear estadísticas si es un nuevo día
    if (estadisticas.fecha !== hoy) {
      return {
        fecha: hoy,
        sesionesCompletadas: 0,
        tiempoEnfocado: 0,
        tareasCompletadas: 0
      };
    }
    
    return estadisticas;
  }

  guardarEstadisticas() {
    localStorage.setItem('estadisticas', JSON.stringify(this.estadisticas));
  }

  actualizarGraficoSemanal() {
    const progresoSemanal = JSON.parse(localStorage.getItem('progresoSemanal')) || {};
    const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const hoy = new Date().getDay();
    
    const barras = document.querySelectorAll('.barra-dia');
    barras.forEach((barra, index) => {
      const dia = dias[index];
      const progreso = progresoSemanal[dia] || 0;
      const barraProgreso = barra.querySelector('.barra-progreso');
      
      // Calcular altura basada en sesiones (máx 10 sesiones = 100%)
      const altura = Math.min((progreso / 10) * 100, 100);
      barraProgreso.style.height = `${altura}%`;
      
      // Marcar día actual
      barra.classList.toggle('activo', index === hoy);
    });
  }

  actualizarProgresoSemanal(sesiones) {
    const progresoSemanal = JSON.parse(localStorage.getItem('progresoSemanal')) || {};
    const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const hoy = dias[new Date().getDay()];
    
    progresoSemanal[hoy] = sesiones;
    localStorage.setItem('progresoSemanal', JSON.stringify(progresoSemanal));
    this.actualizarGraficoSemanal();
  }

  // ===== GESTIÓN DE TAREAS =====
  agregarTarea(datos) {
    const nuevaTarea = {
      id: Date.now(),
      titulo: datos.titulo,
      descripcion: datos.descripcion || '',
      prioridad: datos.prioridad || 'media',
      fechaLimite: datos.fechaLimite || null,
      completada: false,
      fechaCreacion: new Date().toISOString()
    };

    this.tareas.push(nuevaTarea);
    this.guardarTareas();
    this.actualizarInterfaz();
    this.mostrarNotificacion('✅ Tarea agregada correctamente');
    return nuevaTarea;
  }

  completarTarea(id) {
    const tarea = this.tareas.find(t => t.id === id);
    if (tarea && !tarea.completada) {
      tarea.completada = true;
      tarea.fechaCompletada = new Date().toISOString();
      
      this.estadisticas.tareasCompletadas++;
      this.guardarEstadisticas();
      this.guardarTareas();
      this.actualizarInterfaz();
      this.mostrarNotificacion('🎉 ¡Tarea completada!');
      return true;
    }
    return false;
  }

  eliminarTarea(id) {
    this.tareas = this.tareas.filter(t => t.id !== id);
    this.guardarTareas();
    this.actualizarInterfaz();
    this.mostrarNotificacion('🗑️ Tarea eliminada');
  }

  cargarTareas() {
    const tareasGuardadas = localStorage.getItem('tareas');
    return tareasGuardadas ? JSON.parse(tareasGuardadas) : [];
  }

  guardarTareas() {
    localStorage.setItem('tareas', JSON.stringify(this.tareas));
  }

  // ===== TEMPORIZADOR POMODORO =====
  iniciarTemporizador() {
    if (this.temporizador.activo) return;

    this.temporizador.activo = true;
    this.actualizarBotonesTemporizador();

    this.temporizador.intervalo = setInterval(() => {
      this.temporizador.tiempoRestante--;

      if (this.temporizador.tiempoRestante <= 0) {
        this.completarSesion();
      } else {
        this.actualizarDisplayTemporizador();
        this.actualizarCirculoProgreso();
      }
    }, 1000);
  }

  pausarTemporizador() {
    this.temporizador.activo = false;
    clearInterval(this.temporizador.intervalo);
    this.actualizarBotonesTemporizador();
  }

  reiniciarTemporizador() {
    this.pausarTemporizador();
    this.temporizador.tiempoRestante = this.temporizador.tiempoTotal;
    this.actualizarDisplayTemporizador();
    this.actualizarCirculoProgreso();
  }

  cambiarModoTemporizador(modo) {
    this.pausarTemporizador();
    this.temporizador.modo = modo;
    this.temporizador.tiempoTotal = modo === 'trabajo' ? 25 * 60 : 5 * 60;
    this.temporizador.tiempoRestante = this.temporizador.tiempoTotal;
    
    this.actualizarDisplayTemporizador();
    this.actualizarBotonesModo();
    this.actualizarCirculoProgreso();
  }

  completarSesion() {
    this.pausarTemporizador();

    if (this.temporizador.modo === 'trabajo') {
      this.estadisticas.sesionesCompletadas++;
      this.estadisticas.tiempoEnfocado += 25;
      this.guardarEstadisticas();
      this.actualizarProgresoSemanal(this.estadisticas.sesionesCompletadas);
      
      this.mostrarNotificacion('🎉 ¡Sesión de trabajo completada! Toma un descanso de 5 minutos.');
      
      // Reproducir sonido (si existe)
      this.reproducirSonido();
      
      setTimeout(() => {
        this.cambiarModoTemporizador('descanso');
      }, 1500);
    } else {
      this.mostrarNotificacion('✨ ¡Descanso terminado! Listo para trabajar.');
      
      setTimeout(() => {
        this.cambiarModoTemporizador('trabajo');
      }, 1500);
    }

    this.actualizarInterfaz();
  }

  reproducirSonido() {
    // Crear un beep simple usando Web Audio API
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.log('Audio no disponible');
    }
  }

  actualizarCirculoProgreso() {
    const circulo = document.getElementById('circulo-progreso');
    const progreso = (this.temporizador.tiempoRestante / this.temporizador.tiempoTotal);
    const circunferencia = 2 * Math.PI * 90; // radio = 90
    const offset = circunferencia * (1 - progreso);
    
    circulo.style.strokeDashoffset = offset;
  }

  // ===== MODO OSCURO =====
  toggleModoOscuro() {
    this.modoOscuro = !this.modoOscuro;
    localStorage.setItem('modoOscuro', this.modoOscuro);
    this.aplicarModoOscuro();
  }

  aplicarModoOscuro() {
    document.body.classList.toggle('modo-oscuro', this.modoOscuro);
    const btn = document.getElementById('btn-modo-oscuro');
    btn.textContent = this.modoOscuro ? '☀️' : '🌙';
    btn.setAttribute('aria-label', this.modoOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  }

  // ===== ACTUALIZACIÓN DE INTERFAZ =====
  actualizarInterfaz() {
    this.actualizarEstadisticas();
    this.actualizarListaTareas();
    this.actualizarTemporizador();
  }

  actualizarEstadisticas() {
    const tareasCompletadasHoy = this.tareas.filter(t => {
      if (!t.completada || !t.fechaCompletada) return false;
      const fechaTarea = new Date(t.fechaCompletada).toDateString();
      const hoy = new Date().toDateString();
      return fechaTarea === hoy;
    }).length;

    const horas = Math.floor(this.estadisticas.tiempoEnfocado / 60);
    const minutos = this.estadisticas.tiempoEnfocado % 60;
    const tiempoFormateado = horas > 0 ? `${horas}h ${minutos}m` : `${minutos}m`;

    document.getElementById('tareas-completadas').textContent = tareasCompletadasHoy;
    document.getElementById('tiempo-enfocado').textContent = tiempoFormateado;
    document.getElementById('racha-actual').textContent = this.estadisticas.sesionesCompletadas;
    document.getElementById('sesiones-hoy').textContent = this.estadisticas.sesionesCompletadas;
  }

  actualizarListaTareas(filtro = 'todas') {
    const listaTareas = document.getElementById('lista-tareas');
    listaTareas.innerHTML = '';

    let tareasFiltradas = this.tareas;

    switch(filtro) {
      case 'pendientes':
        tareasFiltradas = this.tareas.filter(t => !t.completada);
        break;
      case 'completadas':
        tareasFiltradas = this.tareas.filter(t => t.completada);
        break;
    }

    // Ordenar: pendientes primero, luego por prioridad
    tareasFiltradas.sort((a, b) => {
      if (a.completada !== b.completada) return a.completada ? 1 : -1;
      
      const prioridades = { alta: 0, media: 1, baja: 2 };
      return prioridades[a.prioridad] - prioridades[b.prioridad];
    });

    if (tareasFiltradas.length === 0) {
      listaTareas.innerHTML = '<div class="empty-state"><p>🎯 No hay tareas en esta categoría.</p></div>';
      return;
    }

    tareasFiltradas.forEach(tarea => {
      const elementoTarea = this.crearElementoTarea(tarea);
      listaTareas.appendChild(elementoTarea);
    });
  }

  crearElementoTarea(tarea) {
    const div = document.createElement('div');
    div.className = `item-tarea ${tarea.completada ? 'completada' : ''}`;
    div.setAttribute('role', 'listitem');

    const prioridadClase = `prioridad-${tarea.prioridad}`;
    const iconoPrioridad = {
      alta: '🔴',
      media: '🟡',
      baja: '🟢'
    };

    div.innerHTML = `
      <div class="contenido-tarea">
        <input type="checkbox" class="checkbox-tarea" ${tarea.completada ? 'checked' : ''} 
               aria-label="Marcar tarea como completada">
        <div class="detalles-tarea">
          <h4 class="titulo-tarea">${this.escaparHTML(tarea.titulo)}</h4>
          ${tarea.descripcion ? `<p class="descripcion-tarea">${this.escaparHTML(tarea.descripcion)}</p>` : ''}
          <div class="meta-tarea">
            <span class="prioridad ${prioridadClase}">${iconoPrioridad[tarea.prioridad]} ${tarea.prioridad}</span>
            ${tarea.fechaLimite ? `<span class="fecha-limite">📅 ${this.formatearFecha(tarea.fechaLimite)}</span>` : ''}
          </div>
        </div>
      </div>
      <button class="btn-eliminar" aria-label="Eliminar tarea">🗑️</button>
    `;

    // Event listeners
    const checkbox = div.querySelector('.checkbox-tarea');
    const btnEliminar = div.querySelector('.btn-eliminar');

    checkbox.addEventListener('change', () => {
      if (checkbox.checked && !tarea.completada) {
        this.completarTarea(tarea.id);
      }
    });

    btnEliminar.addEventListener('click', () => {
      if (confirm('¿Estás seguro de que quieres eliminar esta tarea?')) {
        this.eliminarTarea(tarea.id);
      }
    });

    return div;
  }

  actualizarTemporizador() {
    this.actualizarDisplayTemporizador();
    this.actualizarBotonesTemporizador();
    this.actualizarBotonesModo();
    this.actualizarCirculoProgreso();
  }

  actualizarDisplayTemporizador() {
    const minutos = Math.floor(this.temporizador.tiempoRestante / 60);
    const segundos = this.temporizador.tiempoRestante % 60;
    const tiempoFormateado = `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;

    document.getElementById('tiempo-restante').textContent = tiempoFormateado;
    
    // Actualizar título de la página
    if (this.temporizador.activo) {
      document.title = `${tiempoFormateado} - ${this.temporizador.modo === 'trabajo' ? '🚀 Trabajo' : '☕ Descanso'}`;
    } else {
      document.title = '🚀 Dashboard de Productividad';
    }
  }

  actualizarBotonesTemporizador() {
    const btnIniciar = document.getElementById('btn-iniciar');
    const btnPausar = document.getElementById('btn-pausar');

    btnIniciar.disabled = this.temporizador.activo;
    btnPausar.disabled = !this.temporizador.activo;
  }

  actualizarBotonesModo() {
    document.querySelectorAll('[data-modo]').forEach(btn => {
      btn.classList.toggle('modo-activo', btn.dataset.modo === this.temporizador.modo);
    });
  }

  // ===== UTILIDADES =====
  formatearFecha(fechaString) {
    const fecha = new Date(fechaString + 'T00:00:00');
    const opciones = { day: 'numeric', month: 'short' };
    return fecha.toLocaleDateString('es-ES', opciones);
  }

  escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
  }

  mostrarNotificacion(mensaje) {
    const notificacion = document.createElement('div');
    notificacion.className = 'notificacion';
    notificacion.textContent = mensaje;

    document.body.appendChild(notificacion);

    setTimeout(() => notificacion.classList.add('visible'), 100);

    setTimeout(() => {
      notificacion.classList.remove('visible');
      setTimeout(() => notificacion.remove(), 300);
    }, 3000);
  }

  // ===== EVENT LISTENERS =====
  configurarEventListeners() {
    // Modo oscuro
    document.getElementById('btn-modo-oscuro').addEventListener('click', () => {
      this.toggleModoOscuro();
    });

    // Modal de nueva tarea
    const btnAgregarTarea = document.getElementById('btn-agregar-tarea');
    const modal = document.getElementById('modal-tarea');
    const btnCerrarModal = document.getElementById('btn-cerrar-modal');
    const btnCancelar = document.getElementById('btn-cancelar');
    const formularioTarea = document.getElementById('formulario-tarea');

    btnAgregarTarea.addEventListener('click', () => {
      modal.classList.add('visible');
      document.getElementById('titulo-tarea').focus();
    });

    [btnCerrarModal, btnCancelar].forEach(btn => {
      btn.addEventListener('click', () => {
        modal.classList.remove('visible');
        formularioTarea.reset();
      });
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('visible');
        formularioTarea.reset();
      }
    });

    // Submit formulario
    formularioTarea.addEventListener('submit', (e) => {
      e.preventDefault();

      const titulo = document.getElementById('titulo-tarea').value.trim();
      const descripcion = document.getElementById('descripcion-tarea').value.trim();
      const prioridad = document.getElementById('prioridad-tarea').value;
      const fechaLimite = document.getElementById('fecha-limite').value;

      if (titulo) {
        this.agregarTarea({
          titulo,
          descripcion,
          prioridad,
          fechaLimite: fechaLimite || null
        });

        modal.classList.remove('visible');
        formularioTarea.reset();
      }
    });

    // Filtros de tareas
    document.querySelectorAll('.filtros-tareas button').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filtros-tareas button').forEach(b => 
          b.classList.remove('filtro-activo')
        );
        btn.classList.add('filtro-activo');
        this.actualizarListaTareas(btn.dataset.filtro);
      });
    });

    // Controles del temporizador
    document.getElementById('btn-iniciar').addEventListener('click', () => {
      this.iniciarTemporizador();
    });

    document.getElementById('btn-pausar').addEventListener('click', () => {
      this.pausarTemporizador();
    });

    document.getElementById('btn-reiniciar').addEventListener('click', () => {
      this.reiniciarTemporizador();
    });

    // Modos del temporizador
    document.querySelectorAll('[data-modo]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.cambiarModoTemporizador(btn.dataset.modo);
      });
    });

    // Atajos de teclado
    document.addEventListener('keydown', (e) => {
      // Ctrl/Cmd + N: Nueva tarea
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        btnAgregarTarea.click();
      }
      
      // Ctrl/Cmd + D: Toggle modo oscuro
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        this.toggleModoOscuro();
      }
      
      // Espacio: Iniciar/pausar temporizador (solo si no hay input enfocado)
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        if (this.temporizador.activo) {
          this.pausarTemporizador();
        } else {
          this.iniciarTemporizador();
        }
      }
      
      // Escape: Cerrar modal
      if (e.key === 'Escape' && modal.classList.contains('visible')) {
        modal.classList.remove('visible');
        formularioTarea.reset();
      }
    });

    // Visibilidad de la página (pausar temporizador si se cambia de pestaña)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.temporizador.activo) {
        // Opcional: pausar automáticamente
        // this.pausarTemporizador();
      }
    });
  }
}

// ===== INICIALIZACIÓN =====
// Esperar a que el DOM esté completamente cargado
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new DashboardProductividad();
  });
} else {
  window.dashboard = new DashboardProductividad();
}

// Prevenir pérdida de datos al cerrar
window.addEventListener('beforeunload', (e) => {
  if (window.dashboard && window.dashboard.temporizador.activo) {
    e.preventDefault();
    e.returnValue = '¿Estás seguro? Tienes un temporizador activo.';
    return e.returnValue;
  }
});