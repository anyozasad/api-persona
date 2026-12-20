import { Component, HostListener, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../auth.service';
import { GymApiService } from '../../../core/services/gym-api.service';

type TipoConfirmacionEntrenador = 'activar' | 'finalizar' | 'eliminar-ejercicio' | 'asistencia' | 'salir' | 'nueva-rutina' | 'preparar-socio' | 'seleccionar-rutina' | 'editar-ejercicio';
interface ConfirmacionEntrenador {
  tipo: TipoConfirmacionEntrenador;
  id: number;
  titulo: string;
  detalle: string;
  boton: string;
  peligro?: boolean;
  estado?: 'Asistio' | 'NoAsistio';
}

/** Portal exclusivo del entrenador: edición de rutinas, sus ejercicios y reservas de sus clases. */
@Component({
  selector: 'app-entrenador-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './entrenador-panel.component.html',
  styleUrls: ['./entrenador-panel.component.css', './entrenador-experience-premium.css', './entrenador-ux-profesional.css', './entrenador-carbon-premium.css', './entrenador-ui-product-finish.css', './entrenador-mobile-topbar.css', './entrenador-identidad-vibrante.css', './entrenador-direccion-arte-premium.css', './entrenador-vigorlook-unificado.css', './entrenador-gymdash-figma-2026.css', './entrenador-gymdash-layout-final.css', './entrenador-gymdash-fidelidad-final.css', './entrenador-gymdash-captura-exacta.css', './entrenador-gymdash-usuarios-cards.css', './entrenador-gymdash-menu-botones.css', './entrenador-gymdash-menu-colapsable.css', './entrenador-menu-orden-final.css', './entrenador-rutinas-dashboard-final.css', './entrenador-ejercicio-modal.css', './entrenador-rutina-modal.css', './entrenador-estudiantes-tabla-final.css', './entrenador-topbar-sin-raya.css', './entrenador-menu-tamano-fidelidad.css', './entrenador-mobile-responsive-final-2026.css', './entrenador-mobile-cards-readable-2026.css', './entrenador-entradas-suaves-2026.css']
})
export class EntrenadorPanelComponent implements OnInit, OnDestroy {
  menuContraido = false;
  private vistaMovilEntrenador = false;
  alternarMenu(): void { this.menuContraido = !this.menuContraido; }

  @HostListener('window:resize')
  adaptarMenuEntrenador():void {
    const movil=typeof window!=='undefined' && window.innerWidth<=900;
    if(movil===this.vistaMovilEntrenador)return;
    this.vistaMovilEntrenador=movil;
    this.menuContraido=movil;
  }

  @HostListener('document:keydown.escape')
  cerrarMenuEntrenadorConEscape():void {
    if(this.vistaMovilEntrenador) this.menuContraido=true;
    this.gdMenuCuentaAbierto=false;
  }
  seccion: 'resumen' | 'clientes' | 'ejercicios' | 'rutinas' | 'estadisticas' | 'notificaciones' | 'configuracion' | 'clases' | 'reservas' = 'resumen';
  /**
   * Ayuda breve por tarea: orienta sin cambiar los datos ni la navegación.
   * La pantalla de rutinas conserva su asistente original de tres etapas.
   */
  readonly instruccionesEntrenador: Record<string, string[]> = {
    clientes: [
      'Busca al socio por nombre o DNI.',
      'Abre su solicitud o elige Preparar rutina.',
      'Comprueba que el plan quede asociado al socio.'
    ],
    rutinas: [
      'Selecciona al socio y guarda la rutina como borrador.',
      'Agrega los ejercicios, series y repeticiones.',
      'Cuando esté completa, pulsa Activar para el socio.'
    ],
    clases: [
      'Busca una actividad o filtra por día de la semana.',
      'Consulta la hora, la ocupación real y el estado del turno.',
      'Abre Ver asistencia para revisar las reservas de esa sesión.'
    ],
    ejercicios:['Consulta ejercicios vinculados a tus rutinas.','Selecciona una rutina editable para crear o modificar ejercicios.','Guarda y comprueba las series y repeticiones.'],
    estadisticas:['Consulta los indicadores reales de tus socios.','Revisa la distribución de rutinas por estado.','Abre Rutinas para consultar los detalles.'],
    notificaciones:['Consulta solicitudes de rutina pendientes.','Abre el socio que necesita atención.','Prepara el plan y publícalo cuando esté completo.'],
    configuracion:['Consulta tu cuenta de entrenador.','Actualiza los datos o abre Horarios y Asistencias.','Para salir utiliza Cerrar sesión.'],
    reservas: [
      'Busca al socio o filtra la lista por clase.',
      'Comprueba la fecha y el estado de la reserva.',
      'Marca Asistió o No asistió cuando corresponda.'
    ]
  };
  get pasosEntrenadorActual(): string[] {
    return this.instruccionesEntrenador[this.seccion] || [];
  }
  get tituloAyudaEntrenador(): string {
    const nombres: Record<string,string> = {
      clientes:'Mis estudiantes',ejercicios:'Ejercicios',estadisticas:'Estadísticas',
      notificaciones:'Notificaciones',configuracion:'Configuración',
      rutinas:'Rutinas',clases:'Horarios y cupos',reservas:'Asistencia'
    };
    return nombres[this.seccion] || 'Mi panel';
  }

  cargando = false;
  cargadoUnaVez = false;
  ultimaActualizacion = '';
  guardandoRutina = false;
  guardandoEjercicio = false;
  actualizandoReservaId = 0;
  cerrandoSesion = false;
  error = '';
  toast = '';
  confirmacion: ConfirmacionEntrenador | null = null;
  erroresModulos: string[] = [];
  resumen: any = null;
  clientes: any[] = [];
  rutinas: any[] = [];
  clases: any[] = [];
  reservas: any[] = [];
  filtroClientes = '';
  filtroEstadoSocios: 'Todos' | 'Pendientes' = 'Todos';
  mostrarFiltrosSocios = false;
  menuSocioActivoId: number | null = null;
  filtroRutinas = '';
  gdRutinaDesdeInicioId = 0;
  gdRutinaDesdeSocioId = 0;
  gestionSocioSelectorAbierto = false;
  filtroEstadoRutinas: 'Todas' | 'Inactivo' | 'Activo' | 'Finalizado' = 'Todas';
  filtroReservas = 'Todas';
  busquedaClases = '';
  filtroDiaHorarios = 'Todos';
  vistaHorarios: 'referencia' | 'reales' = 'referencia';
  fechaSeleccionadaHorarios = this.fechaLocal();
  formularioHorarioAbierto = false;
  guardandoHorario = false;
  horarioDesdeEjemplo = false;
  errorHorario = '';
  horarioForm = {
    nombre: '', descripcion: '', dia_semana: 'Lunes',
    hora_inicio: '08:00', hora_fin: '09:00', cupo_maximo: 15
  };
  busquedaAsistencias = '';
  filtroClaseId = 0;
  rutinaEditandoId = 0;
  rutinaGestionAbiertaId = 0;
  verificandoEjercicioId = 0;
  errorCumplimiento = '';
  verificacionRutinaId = 0;
  verificacionEjercicioId = 0;
  get rutinaVerificacionActual():any|null {
    return this.rutinas.find(r => Number(r.id_rutina)===this.verificacionRutinaId
      && Number(r.id_entrenador)===Number(this.resumen?.entrenador?.id_entrenador)) || null;
  }
  get ejercicioVerificacionActual():any|null {
    const rutina=this.rutinaVerificacionActual;
    return rutina?.detalles?.find((d:any)=>
      Number(d.id_detalle_rutina)===this.verificacionEjercicioId) || null;
  }
  // Un solo formulario visible por tarea: iniciar, añadir ejercicios o editar.
  creandoNuevaRutina = false;
  get formularioRutinaVisible(): boolean { return this.creandoNuevaRutina || this.rutinaEditandoId > 0; }
  get formularioEjercicioVisible(): boolean { return Number(this.detalleForm.id_rutina || 0) > 0; }
  detalleEditandoId = 0;
  rutinaForm: any = this.nuevaRutina();
  detalleForm: any = this.nuevoEjercicio();
  readonly diasEntrenamiento=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

  // Sincroniza desde el servidor sin descartar formularios en edición.
  private actualizacionAutomaticaId: ReturnType<typeof setInterval> | null = null;
  private readonly refrescarAlVolver = () => this.actualizarDesdeServidor();
  /** Dashboard y Entrenador pueden estar abiertos en distintas pestañas. */
  private readonly alActualizarRutinasDashboard = (evento: StorageEvent) => {
    if (evento.key === 'mallqui-gym-rutinas-sync') this.sincronizarRutinasAsignadas();
  };
  private consultandoRutinasAsignadas = false;

  constructor(private api: GymApiService, private auth: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.vistaMovilEntrenador=typeof window!=='undefined' && window.innerWidth<=900;
    this.menuContraido=this.vistaMovilEntrenador;
    this.cargar();
    if (typeof window !== 'undefined') {
      this.actualizacionAutomaticaId = setInterval(() => this.actualizarDesdeServidor(), 15000);
      window.addEventListener('focus', this.refrescarAlVolver);
      window.addEventListener('storage', this.alActualizarRutinasDashboard);
      document.addEventListener('visibilitychange', this.refrescarAlVolver);
    }
  }

  ngOnDestroy(): void {
    if(this.actualizacionAutomaticaId !== null) {
      clearInterval(this.actualizacionAutomaticaId);
      this.actualizacionAutomaticaId = null;
    }
    if(typeof window !== 'undefined') {
      window.removeEventListener('focus', this.refrescarAlVolver);
      window.removeEventListener('storage', this.alActualizarRutinasDashboard);
      document.removeEventListener('visibilitychange', this.refrescarAlVolver);
    }
  }

  actualizarDesdeServidor(): void {
    if(typeof document !== 'undefined' && document.hidden)return;
    if(this.cargando || this.cerrandoSesion || this.guardandoHorario || this.guardandoRutina ||
      this.guardandoEjercicio || !!this.actualizandoReservaId || !!this.confirmacion)return;
    // Mientras se redacta una rutina no reemplazar los campos del formulario.
    // Actualizar únicamente las asignaciones y ejercicios reales del entrenador.
    if(this.formularioHorarioAbierto || this.creandoNuevaRutina || this.rutinaEditandoId > 0 ||
      this.detalleEditandoId > 0 || !!String(this.detalleForm.ejercicio||'').trim()){
      this.sincronizarRutinasAsignadas();
      return;
    }
    this.cargar();
  }

  /** Recibir los ejercicios guardados desde Dashboard usando la sesión del entrenador.
   * No usar listas de ejemplo ni mezclar rutinas de otros entrenadores. */
  sincronizarRutinasAsignadas(): void {
    const entrenadorId = Number(this.resumen?.entrenador?.id_entrenador || 0);
    if(!entrenadorId || this.consultandoRutinasAsignadas || this.cargando ||
       this.cerrandoSesion || this.guardandoRutina || this.guardandoEjercicio)return;
    this.consultandoRutinasAsignadas=true;
    this.api.rutinasEntrenador().subscribe({
      next: (datos:any) => {
        this.consultandoRutinasAsignadas=false;
        if(!Array.isArray(datos))return;
        this.rutinas=datos.filter((r:any)=>Number(r?.id_entrenador)===entrenadorId);
        this.erroresModulos=this.erroresModulos.filter((m:string)=>m!=='rutinas');
      },
      error: () => {
        this.consultandoRutinasAsignadas=false;
        if(!this.erroresModulos.includes('rutinas'))this.erroresModulos.push('rutinas');
      }
    });
  }

  private nuevaRutina() {
    return {
      id_cliente: 0, id_entrenador: 0, nombre_rutina: '', objetivo: '',
      descripcion: '', fecha_inicio: '', fecha_fin: '', estado: 'Inactivo'
    };
  }

  private nuevoEjercicio(idRutina = 0) {
    return {
      id_rutina: idRutina, ejercicio: '', series: null, repeticiones: null,
      peso_recomendado: null, descanso_segundos: null, observaciones: '', dia_entrenamiento: ''
    };
  }

  private fechaLocal(): string {
    const hoy = new Date();
    return [hoy.getFullYear(), String(hoy.getMonth() + 1).padStart(2, '0'),
      String(hoy.getDate()).padStart(2, '0')].join('-');
  }


  /** Horarios se consulta en el entrenador, con los datos reales de sus propias clases. */
  readonly gdMenuEntrenador: Array<{nombre:string;destino:'resumen'|'clientes'|'rutinas'|'clases';ayuda:string;icono:string}> = [
    {nombre:'Resumen',destino:'resumen',ayuda:'Resumen del entrenamiento y seguimiento',icono:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'},
    {nombre:'Mis estudiantes',destino:'clientes',ayuda:'Estudiantes asignados y sus rutinas',icono:'M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8M17 11a3 3 0 1 0 0-6M19 15a4 4 0 0 1 3 4v1'},
    {nombre:'Rutinas',destino:'rutinas',ayuda:'Crear, editar y gestionar rutinas de estudiantes',icono:'M6.5 6.5 4 9l2.5 2.5m11-5L20 9l-2.5 2.5M4 9l6 6m4-6 6 6M9 18l9-9M6 15l3 3'},
    {nombre:'Horarios y cupos',destino:'clases',ayuda:'Consultar sesiones, espacios, cupos y ocupación real',icono:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 15h3M14 15h3M8 18h5'}
  ];
  gdMenuCuentaAbierto=false;
  gdBusquedaEjercicios='';
  gdRutinaEjercicioSeleccionada=0;
  get tituloVistaGymdashEntrenador():string {
    const v:Record<string,string>={
      resumen:'Panel de Control',clientes:'Mis estudiantes',ejercicios:'Biblioteca de Ejercicios',
      rutinas:'Rutinas',estadisticas:'Estadísticas',notificaciones:'Notificaciones',
      configuracion:'Configuración',clases:'Horarios y cupos',reservas:'Asistencia a clases'
    };
    return v[this.seccion]||'Entrenador';
  }
  get gdSolicitudesPendientesEntrenador():any[] {
    return this.clientes.filter(c=>Boolean(c?.solicitud_rutina));
  }
    get gdEjerciciosEntrenador():any[] {
    return this.rutinas.flatMap((r:any)=>
      (Array.isArray(r.detalles)?r.detalles:[]).map((d:any)=>({
        ...d,id_rutina:Number(r.id_rutina),nombre_rutina:String(r.nombre_rutina||''),
        estado_rutina:String(r.estado||''),nombre_socio:this.nombreSocioDeRutina(r),
        completado:this.ejercicioCumplido(r,d)
      })));
  }
  get gdEjerciciosEntrenadorFiltrados():any[] {
    const q=this.gdBusquedaEjercicios.trim().toLowerCase();
    return this.gdEjerciciosEntrenador.filter(e=>
      (!this.gdRutinaEjercicioSeleccionada || Number(e.id_rutina)===Number(this.gdRutinaEjercicioSeleccionada))
      && (!q || [e.ejercicio,e.nombre_rutina,e.zona,e.equipo,e.nombre_socio].map(v=>String(v||''))
        .join(' ').toLowerCase().includes(q)));
  }
  gdAbrirEdicionEjercicios():void {
    const id=Number(this.gdRutinaEjercicioSeleccionada);
    const rutina=this.rutinas.find(r=>Number(r.id_rutina)===id && r.estado!=='Finalizado');
    if(!rutina){
      this.error='Selecciona una rutina activa o en borrador. Las finalizadas conservan su historial.';
      return;
    }
    this.seleccionarRutinaParaEjercicios(rutina);
  }
  gdEditarEjercicioDesdeBiblioteca(e:any):void {
    if (!this.validarGestionRutinas() || this.confirmacion || this.guardandoRutina || this.guardandoEjercicio) return;
    const id = Number(e?.id_detalle_rutina || 0);
    const ejercicio = this.gdEjerciciosEntrenador.find(d => Number(d.id_detalle_rutina) === id);
    const rutina = this.rutinas.find(r => Number(r.id_rutina) === Number(ejercicio?.id_rutina)
      && Number(r.id_entrenador) === Number(this.resumen?.entrenador?.id_entrenador));
    if (!ejercicio || !rutina || rutina.estado === 'Finalizado') {
      this.error = 'Este ejercicio no está disponible para editar. Actualiza las rutinas.';
      return;
    }
    // No sustituir silenciosamente un formulario con cambios pendientes.
    const cambiosPendientes = this.rutinaEditandoId > 0 || this.detalleEditandoId > 0
      || !!String(this.rutinaForm.nombre_rutina || '').trim()
      || !!String(this.detalleForm.ejercicio || '').trim();
    if (cambiosPendientes) {
      this.confirmacion = {
        tipo:'editar-ejercicio', id,
        titulo:'¿Editar otro ejercicio?',
        detalle:'Tienes cambios pendientes en un formulario. Al continuar se abrirán los datos guardados del ejercicio seleccionado. Guarda primero si quieres conservar esos cambios.',
        boton:'Sí, abrir ejercicio'
      };
      return;
    }
    this.editarEjercicio(ejercicio);
  }

  get nombreEntrenador(): string { return this.nombre(this.resumen?.entrenador); }
  get gdInicialesEntrenador():string {
    const partes=this.nombreEntrenador.trim().split(/\s+/).filter(Boolean);
    return (partes.length>1?partes.slice(0,2).map(p=>p.charAt(0)).join('')
      :String(partes[0]||'MG').slice(0,2)).toUpperCase();
  }
  get fechaDeHoy(): string {
    return new Intl.DateTimeFormat('es-PE', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    }).format(new Date());
  }
  get sociosConSolicitud(): any[] {
    return this.clientes.filter(c => Boolean(c?.solicitud_rutina)).slice(0, 4);
  }
  get borradoresDeRutina(): number {
    return this.rutinas.filter(r => r?.estado === 'Inactivo').length;
  }
  /** Resúmenes calculados únicamente a partir de las rutinas del entrenador. */
  get rutinasActivas(): number {
    return this.rutinas.filter(r => r?.estado === 'Activo').length;
  }
  get rutinasFinalizadas(): number {
    return this.rutinas.filter(r => r?.estado === 'Finalizado').length;
  }
  get rutinasSeguimiento(): any[] {
    return [...this.rutinas].sort((a,b)=>
      Number(b?.id_rutina || 0)-Number(a?.id_rutina || 0)).slice(0,4);
  }
  porcentajeEstadoRutina(estado: 'Activo' | 'Inactivo' | 'Finalizado'): number {
    if (!this.rutinas.length) return 0;
    return Math.round(100*this.rutinas.filter(r=>r?.estado===estado).length/this.rutinas.length);
  }

  /** Gráfico real de distribución; los porcentajes proceden de rutinas cargadas por la API. */
  get gradienteRutinas(): string {
    const total = this.rutinas.length;
    if (!total) return '#3a404a';
    const act = 100 * this.rutinasActivas / total;
    const draft = act + 100 * this.borradoresDeRutina / total;
    const done = draft + 100 * this.rutinasFinalizadas / total;
    return 'conic-gradient('
      + '#c9cdd5 0% ' + act + '%, '
      + '#777f8d ' + act + '% ' + draft + '%, '
      + '#505661 ' + draft + '% ' + done + '%, '
      + '#3a404a ' + done + '% 100%)';
  }

  /** Cada segmento de la gráfica abre las rutinas REALES de ese estado. */
  filtrarRutinasDesdeResumen(estado: 'Activo' | 'Inactivo' | 'Finalizado'): void {
    if (this.erroresModulos.includes('rutinas')) return;
    this.filtroRutinas = '';
    this.gdRutinaDesdeInicioId = 0;
    this.cambiar('rutinas');
    this.filtroEstadoRutinas = estado;
  }

  nombreSocioDeRutina(r: any): string {
    const socio = r?.cliente || this.clientes.find(c=>Number(c.id_cliente)===Number(r?.id_cliente));
    const nombre = this.nombre(socio);
    return nombre !== '-' ? nombre : 'Socio asignado';
  }
  abrirTrabajoDeRutinas(): void {
    // Continuar realmente el borrador más reciente en lugar de abrir un formulario vacío.
    const idEntrenador=Number(this.resumen?.entrenador?.id_entrenador || 0);
    const borrador=[...this.rutinas]
      .filter(r=>r?.estado==='Inactivo' && Number(r?.id_entrenador)===idEntrenador)
      .sort((a,b)=>Number(b?.id_rutina||0)-Number(a?.id_rutina||0))[0];
    if (borrador && !this.gestionRutinasBloqueada) {
      this.revisarCumplimientoDesdeSocio(borrador);
    } else {
      this.gdAbrirSeccionMenu('rutinas');
    }
  }
  verRutinaDesdeInicio(r: any): void {
    const id=Number(r?.id_rutina || 0);
    const propia=this.rutinas.find(x=>Number(x.id_rutina)===id
      && Number(x.id_entrenador)===Number(this.resumen?.entrenador?.id_entrenador));
    if(!propia){
      this.error='No encontramos esa rutina entre tus registros. Actualiza el panel.';
      return;
    }
    if(propia.estado==='Inactivo'){
      this.revisarCumplimientoDesdeSocio(propia);
      return;
    }
    this.filtroRutinas='';
    this.filtroEstadoRutinas='Todas';
    this.gdRutinaDesdeInicioId=id;
    this.cambiar('rutinas');
  }
  get mostrarEstadoTranquilo(): boolean {
    return !this.proximasClases.length && !this.sociosConSolicitud.length
      && !this.erroresModulos.includes('clases') && !this.erroresModulos.includes('clientes');
  }
  get sociosConRutinaActiva(): number {
    const ids = new Set(this.rutinas.filter(r => r?.estado === 'Activo')
      .map(r => Number(r?.id_cliente)).filter(id => id > 0));
    return this.clientes.filter(c => ids.has(Number(c.id_cliente))).length;
  }
  inicialesSocio(c: any): string {
    const palabras = this.nombre(c).trim().split(/\s+/).filter(Boolean);
    if (!palabras.length) return 'MG';
    return ((palabras[0]?.[0] || '')+(palabras[1]?.[0] || '')).toUpperCase();
  }
  /** Cuenta solo rutinas reales del estudiante dentro del listado del entrenador. */
  contarRutinasEstudiante(c: any): number {
    const id=Number(c?.id_cliente||0);
    if(!id || !this.clientes.some(x=>Number(x?.id_cliente)===id)) return 0;
    return this.rutinas.filter(r=>Number(r?.id_cliente)===id).length;
  }
  /** El objetivo sustituye la columna «Carrera» de la plantilla universitaria.
   * Mostrar únicamente el objetivo real registrado para este entrenador. */
  objetivoEstudiante(c: any): string {
    const id=Number(c?.id_cliente||0);
    if(!id || !this.clientes.some(x=>Number(x?.id_cliente)===id)) return 'Sin objetivo registrado';
    const objetivos=this.rutinas
      .filter(r=>Number(r?.id_cliente)===id && Boolean(String(r?.objetivo||'').trim()))
      .sort((a,b)=>Number(b?.id_rutina||0)-Number(a?.id_rutina||0));
    return String(objetivos[0]?.objetivo||'Sin objetivo registrado');
  }

  /** Gestionar rutina trabaja DENTRO de Mis estudiantes, sin redirigir.
   * El servidor sigue validando permisos al guardar: no se omite autorización. */
  gestionarRutinaEstudiante(c: any): void {
    const clienteId=Number(c?.id_cliente||0);
    if(!clienteId || !this.clientes.some(x=>Number(x.id_cliente)===clienteId)){
      this.error='Este estudiante no aparece entre tus alumnos asignados. Actualiza los datos.';
      return;
    }
    const entrenadorId=Number(this.resumen?.entrenador?.id_entrenador||0);
    if(!entrenadorId || this.erroresModulos.includes('clientes')
      || this.erroresModulos.includes('rutinas')){
      this.error='No se pudo verificar el acceso a las rutinas. Pulsa Actualizar datos.';
      return;
    }
    if(this.guardandoRutina || this.guardandoEjercicio || this.confirmacion)return;
    const planes=this.rutinas.filter(r=>
      Number(r?.id_cliente)===clienteId && Number(r?.id_entrenador)===entrenadorId);
    this.cancelarEdicionRutina();
    this.cancelarEdicionEjercicio();
    this.rutinaGestionAbiertaId=0;
    this.gdRutinaDesdeInicioId=0;
    this.gdRutinaDesdeSocioId=clienteId;
    this.gestionSocioSelectorAbierto=false;
    this.filtroRutinas='';
    this.filtroEstadoRutinas='Todas';
    this.error='';
    const editables=planes.filter(r=>r.estado!=='Finalizado');
    if(planes.length===1 && editables.length===1){
      // Se abre la ficha con el ejercicio ya asignado; si no hay ejercicios, se muestra el estado vacío.
      this.abrirVerificacionRutina(editables[0]);
    }else if(planes.length){
      // Varios planes o planes finalizados: elegir dentro del modal.
      this.gestionSocioSelectorAbierto=true;
    }else{
      // No se pueden guardar ejercicios sin id_rutina real en MySQL.
      // Crear primero un plan para este estudiante, sin navegar a Rutinas.
      this.iniciarRutinaDesdeSocio();
    }
  }

  get rutinasGestionSocio(): any[] {
    const id=Number(this.gdRutinaDesdeSocioId||0);
    const entrenador=Number(this.resumen?.entrenador?.id_entrenador||0);
    if(!id || !entrenador)return [];
    return this.rutinas.filter(r=>Number(r.id_cliente)===id &&
      Number(r.id_entrenador)===entrenador);
  }

  /** Al escoger un plan desde Mis estudiantes, consultar sus ejercicios ya registrados. */
  abrirEjercicioDesdeSocio(r: any): void {
    this.abrirVerificacionRutina(r);
  }

  /** Primer plan de un socio sin rutinas, sin abrir el módulo de Rutinas. */
  iniciarRutinaDesdeSocio(): void {
    const id=Number(this.gdRutinaDesdeSocioId||0);
    if(!id || !this.clientes.some(x=>Number(x.id_cliente)===id)
      || !this.resumen?.entrenador?.id_entrenador)return;
    if(this.guardandoRutina || this.guardandoEjercicio)return;
    this.gestionSocioSelectorAbierto=false;
    this.cancelarEdicionEjercicio();
    this.cancelarEdicionRutina();
    this.rutinaForm.id_cliente=id;
    this.creandoNuevaRutina=true;
    this.error='';
    this.enfocarPasoRutina();
  }

  cerrarSelectorRutinasSocio(): void {
    if(this.guardandoRutina || this.guardandoEjercicio)return;
    this.gestionSocioSelectorAbierto=false;
    this.error='';
  }

  /** Filtra por ID y no por nombre: dos estudiantes pueden llamarse igual. */
  verRutinasDelSocio(c: any): void {
    const id=Number(c?.id_cliente||0);
    if (!this.clientes.some(x => Number(x.id_cliente)===id)) {
      this.error = 'Este socio no está asignado a tu cuenta.';
      return;
    }
    this.gdRutinaDesdeInicioId=0;
    this.gdRutinaDesdeSocioId=id;
    this.filtroRutinas='';
    this.filtroEstadoRutinas='Todas';
    this.rutinaGestionAbiertaId=0;
    this.cambiar('rutinas');
  }

  /** Días reales de los ejercicios asociados al plan; nunca inventar horarios. */
  diasRutinaResumen(r: any): string {
    const detalles=Array.isArray(r?.detalles) ? r.detalles : [];
    const orden=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
    const dias=orden.filter(dia=>detalles.some((d:any)=>
      String(d?.dia_entrenamiento||'').toLocaleLowerCase('es')===dia.toLocaleLowerCase('es')));
    if(dias.length===7)return 'Todos los días';
    if(dias.length)return dias.map(d=>d.slice(0,3)).join(' · ');
    return 'Sin días asignados';
  }

  get nombreEstudianteGestionado(): string {
    const c=this.clientes.find(x=>Number(x.id_cliente)===this.gdRutinaDesdeSocioId);
    return c ? this.nombre(c) : 'este estudiante';
  }

  get nombreEstudianteRutinaActual(): string {
    const c=this.clientes.find(x=>Number(x.id_cliente)===Number(this.rutinaForm.id_cliente||0));
    return c ? this.nombre(c) : 'estudiante seleccionado';
  }

  get clientesFiltrados(): any[] {
    const buscar = this.filtroClientes.trim().toLocaleLowerCase('es');
    return this.clientes.filter(c =>
      (this.filtroEstadoSocios !== 'Pendientes' || Boolean(c?.solicitud_rutina)) &&
      (!buscar || `${this.nombre(c)} ${c.dni || ''} ${c?.solicitud_rutina?.asunto || ''}`.toLocaleLowerCase('es').includes(buscar)));
  }
  get rutinasFiltradas(): any[] {
    const buscar = this.filtroRutinas.trim().toLocaleLowerCase('es');
    return this.rutinas.filter(r =>
      (!this.gdRutinaDesdeInicioId || Number(r.id_rutina) === this.gdRutinaDesdeInicioId)
      && (!this.gdRutinaDesdeSocioId || (
        Number(r.id_cliente) === this.gdRutinaDesdeSocioId
        && Number(r.id_entrenador) === Number(this.resumen?.entrenador?.id_entrenador||0)))
      && (this.filtroEstadoRutinas === 'Todas' || String(r?.estado) === this.filtroEstadoRutinas)
      && (!buscar || `${r.nombre_rutina || ''} ${this.nombreSocioDeRutina(r)} ${r.objetivo || ''}`
        .toLocaleLowerCase('es').includes(buscar)));
  }
  /** Filtra únicamente clases asignadas; sus datos y cupos no cambian. */
  private textoBusquedaEntrenador(valor: unknown): string {
    return String(valor ?? '').toLocaleLowerCase('es-PE')
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ');
  }

  get clasesFiltradas(): any[] {
    const buscar = this.textoBusquedaEntrenador(this.busquedaClases);
    if (!buscar) return this.clases;
    return this.clases.filter((c: any) =>
      this.textoBusquedaEntrenador([
        c?.nombre, c?.dia_semana, c?.hora_inicio, c?.hora_fin, c?.estado
      ].join(' ')).includes(buscar)
    );
  }

  /** La fecha refleja el calendario actual del usuario, no la fecha fija de la captura. */
  get opcionesFechasHorarios(): Array<{valor: string; etiqueta: string}> {
    const origen = this.fechaLocal().split('-').map(Number);
    return Array.from({length: 14}, (_, posicion) => {
      const fecha = new Date(origen[0], origen[1] - 1, origen[2] + posicion);
      const valor = [fecha.getFullYear(),
        String(fecha.getMonth() + 1).padStart(2, '0'),
        String(fecha.getDate()).padStart(2, '0')].join('-');
      const textoFecha = fecha.toLocaleDateString('es-PE', {day:'numeric', month:'long'});
      const etiqueta = posicion === 0 ? 'Hoy, ' + textoFecha
        : posicion === 1 ? 'Mañana, ' + textoFecha
        : fecha.toLocaleDateString('es-PE', {weekday:'short',day:'numeric',month:'long'});
      return {valor, etiqueta};
    });
  }

  private diaHorarioDesdeFecha(fechaIso: string): string {
    const partes = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(fechaIso);
    if (!partes) return 'Lunes';
    const fecha = new Date(Number(partes[1]),Number(partes[2])-1,Number(partes[3]));
    return ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'][fecha.getDay()];
  }

  abrirFormularioHorario(ejemplo?: any): void {
    if (this.hayErrorCritico || this.guardandoHorario) return;
    this.errorHorario = '';
    this.horarioDesdeEjemplo = !!ejemplo && Number(ejemplo?.id_clase) < 0;
    this.horarioForm = {
      nombre: String(ejemplo?.nombre || ''),
      descripcion: '',
      dia_semana: this.diaHorarioDesdeFecha(this.fechaSeleccionadaHorarios),
      hora_inicio: String(ejemplo?.hora_inicio || '08:00').slice(0,5),
      hora_fin: String(ejemplo?.hora_fin || '09:00').slice(0,5),
      cupo_maximo: Number(ejemplo?.cupo_maximo || 15)
    };
    this.formularioHorarioAbierto = true;
  }

  cerrarFormularioHorario(): void {
    if (this.guardandoHorario) return;
    this.formularioHorarioAbierto = false;
    this.errorHorario = '';
  }

  guardarHorarioNuevo(): void {
    if (this.guardandoHorario || this.hayErrorCritico) return;
    const datos = {
      nombre: String(this.horarioForm.nombre || '').trim(),
      descripcion: String(this.horarioForm.descripcion || '').trim(),
      dia_semana: String(this.horarioForm.dia_semana || ''),
      hora_inicio: String(this.horarioForm.hora_inicio || '').slice(0,5),
      hora_fin: String(this.horarioForm.hora_fin || '').slice(0,5),
      cupo_maximo: Number(this.horarioForm.cupo_maximo)
    };
    if (!datos.nombre || !this.diasEntrenamiento.includes(datos.dia_semana)
      || !/^\\d{2}:\\d{2}$/.test(datos.hora_inicio) || !/^\\d{2}:\\d{2}$/.test(datos.hora_fin)
      || datos.hora_fin <= datos.hora_inicio
      || !Number.isInteger(datos.cupo_maximo) || datos.cupo_maximo < 1 || datos.cupo_maximo > 200) {
      this.errorHorario = 'Revisa el nombre, el día, las horas y los cupos (1 a 200).';
      return;
    }
    this.errorHorario = '';
    this.guardandoHorario = true;
    this.api.crearHorarioEntrenador(datos).subscribe({
      next: () => {
        this.guardandoHorario = false;
        this.formularioHorarioAbierto = false;
        this.horarioDesdeEjemplo = false;
        this.vistaHorarios = 'reales';
        this.busquedaClases = '';
        // Mostrar el nuevo horario en el próximo día de la semana correspondiente.
        const base = this.fechaLocal().split('-').map(Number);
        const hoy = new Date(base[0],base[1]-1,base[2]);
        const indiceDia = this.diasEntrenamiento.indexOf(datos.dia_semana);
        const objetivo = (indiceDia + 1) % 7;
        hoy.setDate(hoy.getDate() + (objetivo - hoy.getDay() + 7) % 7);
        this.fechaSeleccionadaHorarios = [hoy.getFullYear(),
          String(hoy.getMonth()+1).padStart(2,'0'),String(hoy.getDate()).padStart(2,'0')].join('-');
        this.ok('Horario creado y guardado para tu cuenta de entrenador.');
        this.cargar();
      },
      error: e => {
        this.guardandoHorario = false;
        this.errorHorario = this.err(e);
      }
    });
  }

  /** Filas de la captura de referencia. Solo para visualización, no son reservas ni clases de MySQL. */
  readonly horariosDeReferencia: Array<{
    id_clase:number;hora_inicio:string;hora_fin:string;nombre:string;espacio:string;
    ocupados:number;cupo_maximo:number;estadoVisible:'Disponible'|'Completo'
  }> = [
    {id_clase:-101,hora_inicio:'07:00',hora_fin:'08:00',nombre:'Sala de pesas',espacio:'Sala principal',ocupados:12,cupo_maximo:20,estadoVisible:'Disponible'},
    {id_clase:-102,hora_inicio:'09:00',hora_fin:'10:00',nombre:'Cardio',espacio:'Zona cardio',ocupados:15,cupo_maximo:15,estadoVisible:'Completo'},
    {id_clase:-103,hora_inicio:'16:00',hora_fin:'17:00',nombre:'Sala de pesas',espacio:'Sala principal',ocupados:6,cupo_maximo:20,estadoVisible:'Disponible'},
    {id_clase:-104,hora_inicio:'18:00',hora_fin:'19:00',nombre:'Entrenamiento funcional',espacio:'Zona funcional',ocupados:9,cupo_maximo:12,estadoVisible:'Disponible'}
  ];

  get horariosReferenciaFiltrados(): typeof this.horariosDeReferencia {
    const query = this.textoBusquedaEntrenador(this.busquedaClases);
    return this.horariosDeReferencia.filter(h => !query ||
      this.textoBusquedaEntrenador([h.hora_inicio, h.hora_fin, h.nombre, h.espacio, h.estadoVisible].join(' ')).includes(query));
  }

  get horariosVistaFiltrados(): any[] {
    return this.vistaHorarios === 'referencia' ? this.horariosReferenciaFiltrados : this.horariosFiltrados;
  }

  /** Horarios reales del entrenador: solo datos obtenidos de /api/mi-entrenador/clases. */
  get horariosFiltrados(): any[] {
    const dia = this.diaHorarioDesdeFecha(this.fechaSeleccionadaHorarios);
    return this.clasesFiltradas
      .filter(c => dia === 'Todos' || String(c?.dia_semana || '') === dia)
      .sort((a, b) => {
        const da = this.diasEntrenamiento.indexOf(String(a?.dia_semana || ''));
        const db = this.diasEntrenamiento.indexOf(String(b?.dia_semana || ''));
        return (da < 0 ? 7 : da) - (db < 0 ? 7 : db)
          || String(a?.hora_inicio || '').localeCompare(String(b?.hora_inicio || ''));
      });
  }

  /** Reservas de la siguiente sesión, no la suma de varias semanas futuras. */
  ocupacionProximoHorario(c: any): number | null {
    if (this.erroresModulos.includes('reservas') || this.erroresModulos.includes('clases')) return null;
    if (String(c?.estado || '').toLowerCase() !== 'activo') return null;
    if (!Number.isInteger(Number(c?.cupo_maximo)) || Number(c?.cupo_maximo) <= 0) return null;
    const proxima = this.proximaOcurrenciaClase(c);
    if (!proxima) return null;
    const fecha = [
      proxima.getFullYear(),
      String(proxima.getMonth() + 1).padStart(2, '0'),
      String(proxima.getDate()).padStart(2, '0')
    ].join('-');
    return this.reservas.filter(r =>
      Number(r?.id_clase ?? r?.clase?.id_clase) === Number(c?.id_clase)
      && String(r?.fecha_clase || '').slice(0, 10) === fecha
      && ['Reservada', 'Confirmada'].includes(String(r?.estado || ''))
    ).length;
  }

  porcentajeOcupacionSiguiente(c: any): number {
    const total = Number(c?.cupo_maximo);
    const ocupados = this.ocupacionProximoHorario(c);
    if (ocupados === null || !Number.isInteger(total) || total <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round(ocupados / total * 100)));
  }

  estadoHorario(c: any): string {
    if (String(c?.estado || '').toLowerCase() !== 'activo') return 'Inactivo';
    const cupo = Number(c?.cupo_maximo);
    const ocupados = this.ocupacionProximoHorario(c);
    if (!Number.isInteger(cupo) || cupo <= 0 || ocupados === null) return 'Por verificar';
    return ocupados >= cupo ? 'Completo' : 'Disponible';
  }

  siguienteFechaHorario(c: any): string {
    const proxima = this.proximaOcurrenciaClase(c);
    if (!proxima) return 'Sin próxima fecha';
    return this.fechaCorta([
      proxima.getFullYear(),
      String(proxima.getMonth() + 1).padStart(2, '0'),
      String(proxima.getDate()).padStart(2, '0')
    ].join('-'));
  }

  get reservasDeClaseSeleccionada(): any[] {
    return this.reservas.filter(r =>
      !this.filtroClaseId || Number(r?.id_clase ?? r?.clase?.id_clase) === this.filtroClaseId);
  }
  get reservasPendientes(): number {
    return this.reservasDeClaseSeleccionada.filter(r => ['Reservada','Confirmada'].includes(String(r?.estado))).length;
  }
  get reservasAsistidas(): number {
    return this.reservasDeClaseSeleccionada.filter(r => r?.estado === 'Asistio').length;
  }
  get reservasNoAsistidas(): number {
    return this.reservasDeClaseSeleccionada.filter(r => r?.estado === 'NoAsistio').length;
  }
  get reservasFiltradas(): any[] {
    const buscar=this.textoBusquedaEntrenador(this.busquedaAsistencias);
    return this.reservasDeClaseSeleccionada.filter((r: any) => {
      const coincideEstado = this.filtroReservas === 'Todas'
        || (this.filtroReservas === 'Reservada' && ['Reservada','Confirmada'].includes(String(r.estado)))
        || String(r.estado || '') === this.filtroReservas;
      if (!coincideEstado) return false;
      if (!buscar) return true;
      const fecha=String(r?.fecha_clase || '').slice(0,10);
      const fechaMatch=/^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
      const fechaCorta=fechaMatch ? fechaMatch[3]+'/'+fechaMatch[2]+'/'+fechaMatch[1] : fecha;
      const datos=[
        this.nombre(r?.cliente), r?.cliente?.dni, r?.cliente?.numero_documento,
        r?.clase?.nombre, fecha, fechaCorta, r?.estado, r?.id_reserva
      ];
      return this.textoBusquedaEntrenador(datos.join(' ')).includes(buscar);
    });
  }
  porcentajeOcupacionClase(c: any): number {
    const cupo = Number(c?.cupo_maximo);
    const reservas = Number(c?.reservas_activas);
    if (!Number.isFinite(cupo) || cupo <= 0 || !Number.isFinite(reservas)) return 0;
    return Math.max(0, Math.min(100, Math.round(reservas / cupo * 100)));
  }

  // La agenda es cronológica: 'Viernes' no puede aparecer antes que 'Lunes'
  // solo porque la BD ordena los días alfabéticamente.
  private proximaOcurrenciaClase(clase:any, ahora=new Date()): Date | null {
    const dias:Record<string,number>={
      domingo:0,lunes:1,martes:2,miercoles:3,jueves:4,viernes:5,sabado:6
    };
    const nombre=String(clase?.dia_semana||'').normalize('NFD')
      .replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    const dia=dias[nombre];
    const hora=String(clase?.hora_inicio||'').slice(0,5).split(':').map(Number);
    if(dia===undefined || hora.length!==2 || hora.some(h=>!Number.isInteger(h))
       || hora[0]<0 || hora[0]>23 || hora[1]<0 || hora[1]>59) return null;
    const fecha=new Date(ahora.getFullYear(),ahora.getMonth(),ahora.getDate(),hora[0],hora[1]);
    fecha.setDate(fecha.getDate()+(dia-fecha.getDay()+7)%7);
    if(fecha.getTime()<=ahora.getTime()) fecha.setDate(fecha.getDate()+7);
    return fecha;
  }

  trackClase(_indice:number,clase:any):number { return Number(clase?.id_clase||_indice); }

  get proximasClases():any[]{
    const hoy=new Date();
    return this.clases.filter(c=>String(c?.estado||'').toLowerCase()==='activo')
      .map(c=>{
        const proxima=this.proximaOcurrenciaClase(c,hoy);
        if(!proxima)return null;
        return {...c,ordenProximo:proxima.getTime(),fechaProxima:
          [proxima.getFullYear(),String(proxima.getMonth()+1).padStart(2,'0'),
            String(proxima.getDate()).padStart(2,'0')].join('-')};
      })
      .filter((c):c is any=>c!==null)
      .sort((a,b)=>a.ordenProximo-b.ordenProximo)
      .slice(0,5);
  }
  /** Solicitudes reales pendientes que el entrenador puede atender. */
  get solicitudesRutinaPendientes(): number {
    return this.clientes.filter(c => Boolean(c?.solicitud_rutina)).length;
  }

  /** Confirmar visualmente a qué socio pertenece el ejercicio que se creará. */
  get rutinaParaEjercicio(): any | null {
    return this.rutinas.find(r => Number(r.id_rutina) === Number(this.detalleForm.id_rutina || 0)) || null;
  }

  get gestionRutinasBloqueada(): boolean {
    return this.cargando || this.guardandoRutina || this.guardandoEjercicio
      || Boolean(this.actualizandoReservaId) || this.hayErrorCritico
      || this.erroresModulos.includes('rutinas') || this.erroresModulos.includes('clientes');
  }
  private validarGestionRutinas(): boolean {
    if (!this.gestionRutinasBloqueada) return true;
    if (this.erroresModulos.includes('rutinas') || this.erroresModulos.includes('clientes')
      || this.hayErrorCritico) {
      this.error = 'No se pueden guardar cambios mientras la consulta de socios o rutinas tenga errores. Pulsa Actualizar datos.';
    }
    return false;
  }

  get hayErrorCritico(): boolean {
    return this.erroresModulos.includes('resumen') || !this.resumen?.entrenador?.id_entrenador;
  }
  get mostrarReintento(): boolean {
    // Los mensajes de validación de formularios no se solucionan recargando el panel.
    return this.erroresModulos.length > 0 || this.hayErrorCritico ||
      /no hay conexión|sesión ha vencido/i.test(this.error);
  }
  get resumenEntrenamiento(): string {
    const nombre = this.nombreEntrenador;
    return nombre && nombre !== '-' ? nombre : 'Entrenador de Mallqui Gym';
  }

  cargar(): void {
    if (this.cargando || this.guardandoRutina || this.guardandoEjercicio || this.actualizandoReservaId) return;
    this.cargando = true;
    this.error = '';
    this.api.cargarPortalEntrenador().subscribe({
      next: r => {
        const errores: string[] = Array.isArray(r?.erroresModulos) ? r.erroresModulos : [];
        this.erroresModulos = errores;
        // Conservar la última lectura válida: un 500 no significa que no haya datos.
        if (!errores.includes('resumen') && r?.resumen) this.resumen = r.resumen;
        if (!errores.includes('clientes') && Array.isArray(r?.clientes)) this.clientes = r.clientes;
        if (!errores.includes('rutinas') && Array.isArray(r?.rutinas)) {
          this.rutinas = r.rutinas;
          // Una selección eliminada desde otra sesión no puede permanecer activa.
          if (this.detalleForm.id_rutina && !this.rutinas.some(x =>
              Number(x.id_rutina) === Number(this.detalleForm.id_rutina)
              && x.estado !== 'Finalizado')) {
            this.cancelarEdicionEjercicio();
          }
        }
        if (!errores.includes('clases') && Array.isArray(r?.clases)) this.clases = r.clases;
        if (!errores.includes('reservas') && Array.isArray(r?.reservas)) this.reservas = r.reservas;
        this.rutinaForm.id_entrenador = Number(this.resumen?.entrenador?.id_entrenador || 0);
        if (errores.length) {
          this.error = 'No se pudo consultar: ' + errores.join(', ') +
            '. Los módulos disponibles conservan sus registros. Pulsa Actualizar para reintentar.';
        }
        if (!errores.length) {
          this.ultimaActualizacion = new Intl.DateTimeFormat('es-PE', {
            hour: '2-digit', minute: '2-digit'
          }).format(new Date());
        }
        this.cargadoUnaVez = true;
        this.cargando = false;
      },
      error: e => {
        if ([401, 403, 404].includes(Number(e?.status))) {
          // Una sesión revocada no puede continuar viendo información anterior.
          this.resumen = null;
          this.clientes = [];
          this.rutinas = [];
          this.clases = [];
          this.reservas = [];
          this.erroresModulos = ['resumen'];
        }
        this.error = this.err(e);
        this.cargadoUnaVez = true;
        this.cargando = false;
      }
    });
  }

  abrirRutinasEnBlanco(): void {
    this.rutinaGestionAbiertaId=0;
    // Si se gestiona un estudiante, la nueva rutina pertenece a ese estudiante.
    const clienteId=this.gdRutinaDesdeSocioId;
    if (this.guardandoRutina || this.guardandoEjercicio) return;
    this.cancelarEdicionRutina();
    this.cancelarEdicionEjercicio();
    if(clienteId && this.clientes.some(c=>Number(c.id_cliente)===clienteId)){
      this.rutinaForm.id_cliente=clienteId;
    }
    this.creandoNuevaRutina = true;
    this.cambiar('rutinas');
    this.enfocarPasoRutina();
  }

  /** Entrar a Rutinas nunca debe limpiar un formulario accidentalmente.
   * Solo el botón «Nueva rutina» puede iniciar un formulario vacío.
   */
  nuevaRutinaDesdeBoton(): void {
    if (this.guardandoRutina || this.guardandoEjercicio || this.confirmacion) return;
    const conCambios = this.rutinaEditandoId > 0 || this.detalleEditandoId > 0
      || !!Number(this.rutinaForm.id_cliente)
      || !!String(this.rutinaForm.nombre_rutina || '').trim()
      || !!String(this.rutinaForm.objetivo || '').trim()
      || !!String(this.rutinaForm.descripcion || '').trim()
      || !!String(this.detalleForm.ejercicio || '').trim();
    if (!conCambios) { this.abrirRutinasEnBlanco(); return; }
    this.confirmacion = {
      tipo:'nueva-rutina', id:0,
      titulo:'¿Empezar otra rutina?',
      detalle:'Se limpiarán solo los campos que estás editando. Las rutinas y ejercicios ya guardados seguirán en el sistema.',
      boton:'Sí, empezar nueva rutina'
    };
  }

  gdAbrirSeccionMenu(seccion: EntrenadorPanelComponent['seccion']): void {
    if(seccion==='clientes'){
      this.gestionSocioSelectorAbierto=false;
      this.filtroClientes='';
      this.filtroEstadoSocios='Todos';
      this.mostrarFiltrosSocios=false;
    }
    if(seccion==='rutinas'){
      this.gestionSocioSelectorAbierto=false;
      this.rutinaGestionAbiertaId=0;
      this.gdRutinaDesdeInicioId=0;
      this.gdRutinaDesdeSocioId=0;
      this.filtroRutinas='';
      this.filtroEstadoRutinas='Todas';
    }
    this.cambiar(seccion);
  }
  gdCambiarEstadoRutinas(estado: 'Todas'|'Inactivo'|'Activo'|'Finalizado'):void {
    this.gdRutinaDesdeInicioId=0;
    this.filtroEstadoRutinas=estado;
  }
  cambiar(seccion: 'resumen' | 'clientes' | 'ejercicios' | 'rutinas' | 'estadisticas' | 'notificaciones' | 'configuracion' | 'clases' | 'reservas'): void {
    if(seccion!=='clientes')this.gestionSocioSelectorAbierto=false;
    if(this.vistaMovilEntrenador)this.menuContraido=true;
    this.seccion = seccion;
    this.confirmacion = null;
    if (seccion === 'reservas') this.filtroClaseId = 0;
    this.gdMenuCuentaAbierto=false;
    if (seccion === 'ejercicios') {
      this.gdRutinaEjercicioSeleccionada=0; // La Biblioteca abre con todos los ejercicios asignados.
    }
    this.error = '';
  }

  /**
   * Atajo desde el historial, sin crear formularios duplicados:
   * sólo la rutina propia, existente y no finalizada se puede editar.
   */
  seleccionarRutinaParaEjercicios(r: any): void {
    if (!this.validarGestionRutinas()) return;
    const id = Number(r?.id_rutina || 0);
    const propia = this.rutinas.find(x =>
      Number(x.id_rutina) === id
      && Number(x.id_entrenador) === Number(this.resumen?.entrenador?.id_entrenador));
    if (!propia || propia.estado === 'Finalizado') {
      this.error = 'Esta rutina ya no se puede editar. Actualiza el historial y elige un borrador.';
      return;
    }
    const mismaRutina=Number(this.detalleForm.id_rutina||0)===id;
    if(mismaRutina && this.seccion==='rutinas'){
      this.rutinaGestionAbiertaId=0;
      this.enfocarPasoEjercicio();
      return;
    }
    const hayEdicion=this.rutinaEditandoId>0 || this.detalleEditandoId>0
      || !!String(this.rutinaForm.nombre_rutina||'').trim()
      || !!String(this.rutinaForm.descripcion||'').trim()
      || !!String(this.detalleForm.ejercicio||'').trim();
    if(hayEdicion){
      this.confirmacion={
        tipo:'seleccionar-rutina',id,
        titulo:'¿Abrir otra rutina?',
        detalle:'Hay cambios sin guardar en el formulario. Si continúas, esos campos se reemplazarán por la rutina seleccionada. Las rutinas guardadas no se borrarán.',
        boton:'Sí, abrir rutina'
      };
      return;
    }
    this.ejecutarSeleccionarRutinaParaEjercicios(id);
  }

  private ejecutarSeleccionarRutinaParaEjercicios(id:number):void {
    const propia=this.rutinas.find(r=>Number(r.id_rutina)===id &&
      Number(r.id_entrenador)===Number(this.resumen?.entrenador?.id_entrenador) &&
      r.estado!=='Finalizado');
    if(!propia){
      this.error='Esta rutina ya no está disponible. Actualiza el listado y vuelve a elegir.';
      return;
    }
    this.cancelarEdicionRutina();
    this.cancelarEdicionEjercicio(id);
    this.rutinaGestionAbiertaId=0;
    this.filtroEstadoRutinas='Todas';
    this.cambiar('rutinas');
    this.enfocarPasoEjercicio();
  }

  private enfocarPasoRutina(): void {
    // Enfoque dentro de la ventana; no desplazar la página que permanece detrás.
    setTimeout(() => {
      const selector=this.rutinaEditandoId
        ? '#trainer-create-routine input[name="rn"]'
        : '#trainer-create-routine select[name="rc"]';
      document.querySelector<HTMLElement>(selector)?.focus();
    }, 0);
  }

  cerrarModalRutina(): void {
    if (this.guardandoRutina) return;
    this.error='';
    this.cancelarEdicionRutina();
    // Mantener Mis estudiantes seleccionado; no regresar a Rutinas.
  }

  private enfocarPasoEjercicio(): void {
    setTimeout(() => document.querySelector<HTMLInputElement>('#trainer-add-exercise input[name="de"]')?.focus(), 0);
  }

  private enfocarPaso(id: string): void {
    // Angular renderiza el módulo antes de enfocar el formulario pertinente.
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: 'smooth', block: 'start'
      });
    }, 0);
  }

  irAsistenciaClase(clase: any): void {
    const id = Number(clase?.id_clase || 0);
    if (!id || !this.clases.some(c => Number(c.id_clase) === id)) {
      this.error = 'La clase ya no aparece asignada. Actualiza los datos.';
      return;
    }
    this.cambiar('reservas');
    this.filtroClaseId = id;
    this.filtroReservas = 'Todas';
  }

  prepararRutinaSocio(socio: any): void {
    if (!this.validarGestionRutinas() || this.confirmacion || this.guardandoRutina || this.guardandoEjercicio) return;
    const id=Number(socio?.id_cliente||0);
    if (!this.clientes.some(c=>Number(c.id_cliente)===id)) {
      this.error='Selecciona un socio activo de la lista.';
      return;
    }
    const camposPendientes=this.rutinaEditandoId>0 || this.detalleEditandoId>0
      || !!Number(this.rutinaForm.id_cliente)
      || !!String(this.rutinaForm.nombre_rutina||'').trim()
      || !!String(this.rutinaForm.objetivo||'').trim()
      || !!String(this.rutinaForm.descripcion||'').trim()
      || !!String(this.detalleForm.ejercicio||'').trim();
    if(camposPendientes){
      this.confirmacion={
        tipo:'preparar-socio',id,
        titulo:'¿Preparar una rutina para otro socio?',
        detalle:'Hay datos de una rutina sin guardar en el formulario. Si continúas, se limpiarán esos campos; las rutinas guardadas permanecerán intactas.',
        boton:'Sí, preparar rutina'
      };
      return;
    }
    this.ejecutarPrepararRutinaSocio(id);
  }

  private ejecutarPrepararRutinaSocio(id:number):void {
    if(!this.clientes.some(c=>Number(c.id_cliente)===id)){
      this.error='El socio ya no aparece en la lista. Actualiza los datos antes de preparar su rutina.';
      return;
    }
    // Mantener un único formulario: no crear rutinas automáticamente.
    this.cancelarEdicionRutina();
    this.cancelarEdicionEjercicio();
    this.rutinaForm.id_cliente=id;
    this.creandoNuevaRutina=true;
    this.cambiar('rutinas');
    this.enfocarPasoRutina();
  }

  crearRutina(): void {
    if (!this.validarGestionRutinas()) return;
    const datos: any = {
      id_cliente: Number(this.rutinaForm.id_cliente),
      id_entrenador: Number(this.resumen?.entrenador?.id_entrenador || 0),
      nombre_rutina: String(this.rutinaForm.nombre_rutina || '').trim(),
      objetivo: String(this.rutinaForm.objetivo || '').trim(),
      descripcion: String(this.rutinaForm.descripcion || '').trim(),
      fecha_inicio: String(this.rutinaForm.fecha_inicio || '').trim(),
      fecha_fin: String(this.rutinaForm.fecha_fin || '').trim() || null,
      // Las rutinas nuevas son borradores hasta tener ejercicios: no reemplazan
      // inmediatamente la rutina activa del socio.
      estado: this.rutinaEditandoId ? String(this.rutinaForm.estado || 'Inactivo') : 'Inactivo'
    };
    if (!datos.id_entrenador) {
      this.error = 'No se pudo verificar tu cuenta de entrenador. Actualiza el panel antes de guardar.';
      return;
    }
    if (!this.clientes.some(c => Number(c.id_cliente) === datos.id_cliente)) {
      this.error = 'Selecciona un socio activo de la lista.';
      return;
    }
    if (!datos.nombre_rutina || datos.nombre_rutina.length > 150) {
      this.error = 'Escribe un nombre de rutina de 1 a 150 caracteres.';
      return;
    }
    if (!datos.fecha_inicio || (datos.fecha_fin && datos.fecha_fin < datos.fecha_inicio)) {
      this.error = 'Revisa las fechas: el fin no puede ser anterior al inicio.';
      return;
    }
    if (datos.objetivo.length > 150 || datos.descripcion.length > 1000) {
      this.error = 'El objetivo o la descripción superan el tamaño permitido.';
      return;
    }
    this.guardandoRutina = true;
    this.error = '';
    const eraEdicion = this.rutinaEditandoId > 0;
    const req = eraEdicion
      ? this.api.actualizarRutina(this.rutinaEditandoId, datos)
      : this.api.crearRutina(datos);
    req.subscribe({
      next: r => {
        this.guardandoRutina = false;
        const id = Number(r?.id_rutina || this.rutinaEditandoId || 0);
        // La respuesta 201 confirma un borrador registrado en MySQL.
        // Mostrarlo mientras actualizamos la lista evita un paso 2 vacío.
        if (!eraEdicion && id && Number(r?.id_cliente) > 0 && Number(r?.id_entrenador) > 0) {
          this.rutinas = [r, ...this.rutinas.filter(x => Number(x.id_rutina) !== id)];
        }
        this.cancelarEdicionRutina();
        if (id) this.detalleForm.id_rutina = id;
        this.ok(eraEdicion ? 'Cambios de la rutina guardados en MySQL' : 'Borrador guardado. Los ejercicios se asignan desde Dashboard; aquí podrás revisar su cumplimiento.');
        if(id)this.rutinaGestionAbiertaId=id;
        this.cargar();
        // No abrir el formulario de registrar ejercicios desde el entrenador.
      },
      error: e => { this.guardandoRutina = false; this.error = this.err(e); }
    });
  }

  /** Abrir la misma ventana de registro, precargada con un ejercicio real de Dashboard. */
  abrirVerificacionRutina(r:any):void {
    const propia=this.rutinas.find(x=>Number(x.id_rutina)===Number(r?.id_rutina||0)
      && Number(x.id_entrenador)===Number(this.resumen?.entrenador?.id_entrenador));
    if(!propia){
      this.error='Esta rutina no está asignada a tu cuenta de entrenador.';
      return;
    }
    const detalles=Array.isArray(propia.detalles)?propia.detalles:[];
    if(!detalles.length){
      this.revisarCumplimientoDesdeSocio(propia);
      return;
    }
    // Si el ejercicio tiene el mismo nombre de la rutina, se muestra primero.
    const nombre=String(propia.nombre_rutina||'').trim().toLocaleLowerCase('es');
    const elegido=detalles.find((d:any)=>String(d.ejercicio||'').trim().toLocaleLowerCase('es')===nombre)
      || detalles[0];
    this.abrirVerificacionEjercicio(propia,elegido);
  }
  /** No registra uno nuevo: usa la identidad del ejercicio asignado por Dashboard. */
  abrirVerificacionEjercicio(r:any,d:any):void {
    const idRutina=Number(r?.id_rutina||0);
    const idDetalle=Number(d?.id_detalle_rutina||0);
    const propia=this.rutinas.find(x=>Number(x.id_rutina)===idRutina
      && Number(x.id_entrenador)===Number(this.resumen?.entrenador?.id_entrenador));
    if(!propia || !idDetalle ||
       !propia.detalles?.some((x:any)=>Number(x.id_detalle_rutina)===idDetalle)){
      this.error='El ejercicio seleccionado no pertenece a una rutina asignada a tu cuenta.';
      return;
    }
    this.gestionSocioSelectorAbierto=false;
    this.verificacionRutinaId=idRutina;
    this.verificacionEjercicioId=idDetalle;
    this.errorCumplimiento='';
  }
  seleccionarEjercicioVerificacion(id:number):void {
    const elegido=Number(id||0);
    if(this.rutinaVerificacionActual?.detalles?.some((d:any)=>
         Number(d.id_detalle_rutina)===elegido)){
      this.verificacionEjercicioId=elegido;
      this.errorCumplimiento='';
    }
  }
  cerrarVerificacionEjercicio():void {
    if(this.verificandoEjercicioId)return;
    this.verificacionRutinaId=0;
    this.verificacionEjercicioId=0;
    this.errorCumplimiento='';
  }

  /** El estado Completado procede únicamente de sesiones guardadas en MySQL. */
  ejercicioCumplido(r:any,d:any):boolean {
    const ids=Array.isArray(r?.ejercicios_completados_ids)?r.ejercicios_completados_ids:[];
    return ids.some((id:any)=>Number(id)===Number(d?.id_detalle_rutina));
  }
  totalEjerciciosCompletados(r:any):number {
    return (Array.isArray(r?.detalles)?r.detalles:[])
      .filter((d:any)=>this.ejercicioCumplido(r,d)).length;
  }
  /** Confirmar solamente ejercicios de la rutina activa asignada a este entrenador. */
  marcarEjercicioCompletado(r:any,d:any):void {
    const idRutina=Number(r?.id_rutina||0);
    const idDetalle=Number(d?.id_detalle_rutina||0);
    const propia=this.rutinas.find(x=>Number(x.id_rutina)===idRutina
      && Number(x.id_entrenador)===Number(this.resumen?.entrenador?.id_entrenador));
    if(!propia || propia.estado!=='Activo' || !idDetalle ||
       !propia.detalles?.some((x:any)=>Number(x.id_detalle_rutina)===idDetalle)){
      this.errorCumplimiento='El ejercicio debe pertenecer a una rutina publicada y asignada a tu cuenta.';
      return;
    }
    if(this.verificandoEjercicioId || this.ejercicioCumplido(propia,d))return;
    this.verificandoEjercicioId=idDetalle;
    this.errorCumplimiento='';
    this.api.confirmarCumplimientoEntrenador(idRutina,idDetalle).subscribe({
      next:(resultado:any)=>{
        this.verificandoEjercicioId=0;
        if(!Array.isArray(resultado?.ejercicios_completados_ids)){
          this.errorCumplimiento='No se recibió confirmación del progreso guardado en el servidor.';
          this.sincronizarRutinasAsignadas();
          return;
        }
        this.rutinas=this.rutinas.map(x=>Number(x.id_rutina)===idRutina
          ? {...x,ejercicios_completados_ids:resultado.ejercicios_completados_ids,
               ejercicios_completados:Number(resultado.ejercicios_completados||0)}
          : x);
        this.ok('Ejercicio completado y guardado para el socio. Dashboard podrá consultar el avance.');
        this.sincronizarRutinasAsignadas();
      },
      error:(err:any)=>{
        this.verificandoEjercicioId=0;
        this.errorCumplimiento=Number(err?.status)===404
          ? 'No se pudo guardar: el servidor todavía no tiene publicada la función de cumplimiento.'
          : this.err(err);
      }
    });
  }
  /** Revisar al socio sin abrir el formulario de registrar ejercicios. */
  revisarCumplimientoDesdeSocio(r:any):void {
    const id=Number(r?.id_rutina||0);
    const propia=this.rutinas.find(x=>Number(x.id_rutina)===id
      && Number(x.id_entrenador)===Number(this.resumen?.entrenador?.id_entrenador));
    if(!propia){this.error='Esta rutina no está asignada a tu cuenta.';return;}
    this.gestionSocioSelectorAbierto=false;
    this.filtroRutinas='';
    this.filtroEstadoRutinas='Todas';
    this.gdRutinaDesdeInicioId=id;
    this.gdRutinaDesdeSocioId=0;
    this.cambiar('rutinas');
    this.rutinaGestionAbiertaId=id;
    this.errorCumplimiento='';
    if(Array.isArray(propia.detalles) && propia.detalles.length){
      this.abrirVerificacionRutina(propia);
    }else{
      this.errorCumplimiento='Dashboard todavía no ha asignado ejercicios a este socio.';
    }
  }
  revisarCumplimientoDesdeBiblioteca(e:any):void {
    const id=Number(e?.id_rutina||0);
    const rutina=this.rutinas.find(r=>Number(r.id_rutina)===id);
    if(!rutina){this.error='No se encontró la rutina de este ejercicio.';return;}
    const detalle=rutina.detalles?.find((d:any)=>
      Number(d.id_detalle_rutina)===Number(e?.id_detalle_rutina));
    if(!detalle){this.error='El ejercicio asignado ya no existe. Actualiza los datos.';return;}
    this.abrirVerificacionEjercicio(rutina,detalle);
  }

  abrirGestionRutina(r: any): void {
    const id=Number(r?.id_rutina||0);
    const propia=this.rutinas.find(x=>
      Number(x.id_rutina)===id &&
      Number(x.id_entrenador)===Number(this.resumen?.entrenador?.id_entrenador||0));
    if(!id || !propia){
      this.error='No encontramos esta rutina entre tus registros. Actualiza la lista.';
      return;
    }
    this.rutinaGestionAbiertaId=this.rutinaGestionAbiertaId===id ? 0 : id;
  }

  editarRutina(r: any): void {
    if (!this.validarGestionRutinas()) return;
    this.creandoNuevaRutina=false;
    this.cancelarEdicionEjercicio();
    if (r?.estado === 'Finalizado') {
      this.error='La rutina ya finalizó. Crea un borrador nuevo para continuar con el socio.';
      return;
    }
    this.rutinaEditandoId = Number(r?.id_rutina || 0);
    this.rutinaForm = {
      id_cliente: Number(r?.id_cliente || 0),
      id_entrenador: Number(this.resumen?.entrenador?.id_entrenador || 0),
      nombre_rutina: String(r?.nombre_rutina || ''),
      objetivo: String(r?.objetivo || ''),
      descripcion: String(r?.descripcion || ''),
      fecha_inicio: String(r?.fecha_inicio || '').slice(0, 10),
      fecha_fin: r?.fecha_fin ? String(r.fecha_fin).slice(0, 10) : '',
      estado: String(r?.estado || 'Activo')
    };
    this.cambiar('rutinas');
    this.enfocarPasoRutina();
  }

  cancelarEdicionRutina(): void {
    this.creandoNuevaRutina=false;
    this.rutinaEditandoId = 0;
    this.rutinaForm = {
      ...this.nuevaRutina(),
      id_entrenador: Number(this.resumen?.entrenador?.id_entrenador || 0)
    };
  }

  /** La confirmación es parte de la interfaz, no una ventana de localhost. */
  cerrarConfirmacion(): void {
    this.confirmacion = null;
  }

  confirmarOperacion(): void {
    const solicitud = this.confirmacion;
    if (!solicitud) return;
    this.confirmacion = null;
    switch (solicitud.tipo) {
      case 'activar': this.ejecutarCambioEstadoRutina(solicitud.id, 'Activo'); break;
      case 'finalizar': this.ejecutarCambioEstadoRutina(solicitud.id, 'Finalizado'); break;
      case 'eliminar-ejercicio': this.ejecutarEliminarEjercicio(solicitud.id); break;
      case 'asistencia': if (solicitud.estado) this.ejecutarAsistencia(solicitud.id, solicitud.estado); break;
      case 'salir': this.ejecutarCerrarSesion(); break;
      case 'nueva-rutina': this.abrirRutinasEnBlanco(); break;
      case 'preparar-socio': this.ejecutarPrepararRutinaSocio(solicitud.id); break;
      case 'seleccionar-rutina': this.ejecutarSeleccionarRutinaParaEjercicios(solicitud.id); break;
      case 'editar-ejercicio': {
        const ejercicio = this.gdEjerciciosEntrenador.find(d =>
          Number(d.id_detalle_rutina) === solicitud.id);
        if (ejercicio) this.editarEjercicio(ejercicio);
        else this.error = 'El ejercicio cambió o ya no existe. Actualiza las rutinas.';
        break;
      }
    }
  }

  activarRutina(r: any): void {
    const id = Number(r?.id_rutina || 0);
    if (this.confirmacion || !this.validarGestionRutinas() || !id) return;
    if (!this.rutinas.some(x => Number(x.id_rutina) === id &&
      Number(x.id_entrenador) === Number(this.resumen?.entrenador?.id_entrenador))) {
      this.error = 'La rutina no está asignada a tu cuenta de entrenador.';
      return;
    }
    if (r.estado === 'Activo') return;
    if (r.estado === 'Finalizado') {
      this.error = 'Una rutina finalizada es historial. Crea un nuevo borrador para el socio.';
      return;
    }
    if (!Array.isArray(r.detalles) || !r.detalles.length) {
      this.error = 'Primero añade al menos un ejercicio para activar esta rutina.';
      return;
    }
    this.confirmacion = {
      tipo: 'activar', id,
      titulo: 'Activar rutina para el socio',
      detalle: 'Publicarás «' + (r.nombre_rutina || 'esta rutina') +
        '» para ' + this.nombre(r.cliente) +
        '. Si tiene otra rutina activa, el sistema la reemplazará y conservará su historial.',
      boton: 'Sí, activar rutina'
    };
  }

  finalizarRutina(r: any): void {
    if (this.confirmacion || !this.validarGestionRutinas() || !r?.id_rutina || r?.estado !== 'Activo') return;
    if (!this.rutinas.some(x => Number(x.id_rutina) === Number(r.id_rutina)
      && Number(x.id_entrenador) === Number(this.resumen?.entrenador?.id_entrenador))) {
      this.error = 'La rutina no pertenece a tu cuenta.';
      return;
    }
    this.confirmacion = {
      tipo: 'finalizar', id: Number(r.id_rutina),
      titulo: 'Finalizar rutina',
      detalle: 'La rutina «' + (r.nombre_rutina || 'seleccionada') +
        '» dejará de estar activa. Sus ejercicios quedarán en el historial del socio.',
      boton: 'Sí, finalizar', peligro: true
    };
  }

  private ejecutarCambioEstadoRutina(id: number, estado: 'Activo' | 'Finalizado'): void {
    if (!this.validarGestionRutinas()) return;
    const rutina = this.rutinas.find(r => Number(r.id_rutina) === id
      && Number(r.id_entrenador) === Number(this.resumen?.entrenador?.id_entrenador));
    if (!rutina || (estado === 'Activo'
      ? rutina.estado !== 'Inactivo' || !Array.isArray(rutina.detalles) || !rutina.detalles.length
      : rutina.estado !== 'Activo')) {
      this.error = 'La rutina cambió o ya no está disponible. Pulsa Actualizar datos.';
      return;
    }
    this.guardandoRutina = true;
    this.error = '';
    this.api.actualizarRutina(id, { estado }).subscribe({
      next: () => {
        this.guardandoRutina = false;
        // Sólo cambiar el estado después de la confirmación de MySQL.
        this.rutinas = this.rutinas.map(r => Number(r.id_rutina) === id ? { ...r, estado } : r);
        if (this.rutinaEditandoId === id) this.cancelarEdicionRutina();
        if (estado === 'Finalizado' && Number(this.detalleForm.id_rutina) === id) this.cancelarEdicionEjercicio();
        this.ok(estado === 'Activo'
          ? 'Rutina activada. El socio ya puede verla en Mis rutinas.'
          : 'Rutina finalizada y conservada en el historial.');
        this.cargar();
      },
      error: e => { this.guardandoRutina = false; this.error = this.err(e); }
    });
  }

  agregarEjercicio(): void {
    if (!this.validarGestionRutinas()) return;
    const datos = {
      id_rutina: Number(this.detalleForm.id_rutina || 0),
      ejercicio: String(this.detalleForm.ejercicio || '').trim(),
      series: Number(this.detalleForm.series),
      repeticiones: Number(this.detalleForm.repeticiones),
      peso_recomendado: this.detalleForm.peso_recomendado === '' ||
        this.detalleForm.peso_recomendado === null ? null : Number(this.detalleForm.peso_recomendado),
      descanso_segundos: Number(this.detalleForm.descanso_segundos),
      observaciones: String(this.detalleForm.observaciones || '').trim(),
      dia_entrenamiento: String(this.detalleForm.dia_entrenamiento || '').trim()
    };
    const rutinaDestino=this.rutinas.find(r=>Number(r.id_rutina)===datos.id_rutina
      && Number(r.id_entrenador)===Number(this.resumen?.entrenador?.id_entrenador));
    if (!rutinaDestino) {
      this.error = 'Selecciona una rutina que esté registrada y sea tuya.';
      return;
    }
    if (rutinaDestino.estado==='Finalizado') {
      this.error='Esta rutina ya finalizó. Sus ejercicios forman parte del historial.';
      return;
    }
    if (!datos.ejercicio || datos.ejercicio.length > 150
      || !Number.isInteger(datos.series) || datos.series < 1 || datos.series > 20
      || !Number.isInteger(datos.repeticiones) || datos.repeticiones < 1 || datos.repeticiones > 200
      || (datos.peso_recomendado !== null && (!Number.isFinite(datos.peso_recomendado) || datos.peso_recomendado < 0))
      || !Number.isInteger(datos.descanso_segundos) || datos.descanso_segundos < 0
      || datos.descanso_segundos > 3600 || datos.observaciones.length > 500
      || !this.diasEntrenamiento.includes(datos.dia_entrenamiento)) {
      this.error = 'Completa el nombre, series (1-20), repeticiones (1-200), descanso (0-3600 s) y día de entrenamiento.';
      return;
    }
    this.guardandoEjercicio = true;
    this.error = '';
    const eraEdicion = this.detalleEditandoId > 0;
    const req = eraEdicion
      ? this.api.actualizarDetalleRutina(this.detalleEditandoId, datos)
      : this.api.crearDetalleRutina(datos);
    const idEditado = this.detalleEditandoId;
    req.subscribe({
      next: guardado => {
        this.guardandoEjercicio = false;
        const idConfirmado = Number(guardado?.id_detalle_rutina || 0);
        // Laravel retorna el registro guardado en MySQL. Mostrarlo en la
        // lista al instante y volver a consultar para sincronizar todo.
        if (idConfirmado > 0 && Number(guardado?.id_rutina) === datos.id_rutina) {
          this.rutinas = this.rutinas.map(r => {
            if (Number(r.id_rutina) !== datos.id_rutina) return r;
            const anteriores: any[] = Array.isArray(r.detalles) ? r.detalles : [];
            const detalles = eraEdicion
              ? anteriores.map(d => Number(d.id_detalle_rutina) === idEditado ? guardado : d)
              : [...anteriores.filter(d => Number(d.id_detalle_rutina) !== idConfirmado), guardado];
            return { ...r, detalles };
          });
        }
        // Mantener la tarjeta compacta: al guardar no se expande el bloque
        // de detalles; el botón Editar rutina vuelve a abrir el modal.
        this.rutinaGestionAbiertaId=0;
        this.cancelarEdicionEjercicio();
        this.ok(eraEdicion ? 'Ejercicio actualizado y guardado' : 'Ejercicio registrado y guardado');
        this.cargar();
      },
      error: e => { this.guardandoEjercicio = false; this.error = this.err(e); }
    });
  }

  editarEjercicio(d: any): void {
    if (!this.validarGestionRutinas()) return;
    this.cancelarEdicionRutina();
    const rutina=this.rutinas.find(r=>Number(r.id_rutina)===Number(d?.id_rutina)
      && Number(r.id_entrenador)===Number(this.resumen?.entrenador?.id_entrenador));
    if (!rutina || rutina.estado==='Finalizado') {
      this.error='No puedes editar ejercicios de una rutina finalizada o ajena.';
      return;
    }
    this.detalleEditandoId = Number(d?.id_detalle_rutina || 0);
    this.detalleForm = {
      id_rutina: Number(d?.id_rutina || 0),
      ejercicio: String(d?.ejercicio || ''),
      series: Number(d?.series ?? 1),
      repeticiones: Number(d?.repeticiones ?? 1),
      peso_recomendado: d?.peso_recomendado ?? null,
      descanso_segundos: Number(d?.descanso_segundos ?? 60),
      observaciones: String(d?.observaciones || ''),
      dia_entrenamiento: String(d?.dia_entrenamiento || '')
    };
    this.cambiar('rutinas');
    this.enfocarPasoEjercicio();
  }

  cerrarModalEjercicio(): void {
    if (this.guardandoEjercicio) return;
    this.error='';
    this.cancelarEdicionEjercicio();
  }

  cancelarEdicionEjercicio(idRutina?: number): void {
    this.detalleEditandoId = 0;
    this.detalleForm = this.nuevoEjercicio(Number(idRutina || 0));
  }

  eliminarEjercicio(d: any): void {
    if (this.confirmacion || !this.validarGestionRutinas() || !d?.id_detalle_rutina) return;
    const rutina = this.rutinas.find(r => Number(r.id_rutina) === Number(d.id_rutina)
      && Number(r.id_entrenador) === Number(this.resumen?.entrenador?.id_entrenador));
    if (!rutina || rutina.estado === 'Finalizado') {
      this.error = 'No puedes eliminar ejercicios de una rutina finalizada o de otro entrenador.';
      return;
    }
    if (rutina.estado === 'Activo' && (rutina.detalles?.length || 0) <= 1) {
      this.error = 'No puedes dejar una rutina activa sin ejercicios. Añade otro o finaliza la rutina primero.';
      return;
    }
    this.confirmacion = {
      tipo: 'eliminar-ejercicio', id: Number(d.id_detalle_rutina),
      titulo: 'Eliminar ejercicio',
      detalle: 'Eliminarás «' + (d.ejercicio || 'el ejercicio') +
        '» de «' + (rutina.nombre_rutina || 'la rutina') + '». La rutina se conservará.',
      boton: 'Sí, eliminar', peligro: true
    };
  }

  private ejecutarEliminarEjercicio(id: number): void {
    if (!this.validarGestionRutinas()) return;
    const rutina = this.rutinas.find(r =>
      Number(r.id_entrenador) === Number(this.resumen?.entrenador?.id_entrenador)
      && Array.isArray(r.detalles)
      && r.detalles.some((d: any) => Number(d.id_detalle_rutina) === id));
    if (!rutina || rutina.estado === 'Finalizado'
      || (rutina.estado === 'Activo' && rutina.detalles.length <= 1)) {
      this.error = 'La rutina cambió. Actualiza los datos antes de eliminar el ejercicio.';
      return;
    }
    this.guardandoEjercicio = true;
    this.error = '';
    this.api.eliminarDetalleRutina(id).subscribe({
      next: () => {
        this.guardandoEjercicio = false;
        this.rutinas = this.rutinas.map(r => Number(r.id_rutina) === Number(rutina.id_rutina)
          ? { ...r, detalles: (r.detalles || []).filter((d: any) => Number(d.id_detalle_rutina) !== id) } : r);
        if (this.detalleEditandoId === id) this.cancelarEdicionEjercicio(Number(rutina.id_rutina));
        this.ok('Ejercicio eliminado. Rutina actualizada.');
        this.cargar();
      },
      error: e => { this.guardandoEjercicio = false; this.error = this.err(e); }
    });
  }

  puedeRegistrarAsistencia(reserva: any, estado: 'Asistio' | 'NoAsistio'): boolean {
    if (this.cargando || this.erroresModulos.includes('reservas') || this.hayErrorCritico) return false;
    if (!['Reservada', 'Confirmada'].includes(String(reserva?.estado || ''))) return false;
    const fecha = String(reserva?.fecha_clase || '').slice(0, 10);
    const campo = estado === 'Asistio' ? 'hora_inicio' : 'hora_fin';
    const hora = String(reserva?.clase?.[campo] || '').slice(0, 8);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}(:\d{2})?$/.test(hora)) return false;
    const instante = new Date(fecha + 'T' + (hora.length === 5 ? hora + ':00' : hora));
    return !Number.isNaN(instante.getTime()) && Date.now() >= instante.getTime();
  }

  estadoReserva(id: number, estado: 'Asistio' | 'NoAsistio'): void {
    if (this.confirmacion || this.actualizandoReservaId || this.cargando || !id) return;
    if (this.erroresModulos.includes('reservas') || this.hayErrorCritico) {
      this.error = 'No se pudieron verificar las reservas. Actualiza los datos antes de registrar asistencia.';
      return;
    }
    const reserva = this.reservas.find(r => Number(r.id_reserva) === Number(id));
    if (!reserva || !['Reservada', 'Confirmada'].includes(reserva.estado)) {
      this.error = 'Esta reserva ya fue atendida o cancelada. Actualiza la lista.';
      return;
    }
    if (!this.puedeRegistrarAsistencia(reserva, estado)) {
      this.error = estado === 'Asistio'
        ? 'Registra la asistencia cuando haya comenzado la clase.'
        : 'La inasistencia se registra después de finalizar la clase.';
      return;
    }
    this.confirmacion = {
      tipo: 'asistencia', id, estado,
      titulo: estado === 'Asistio' ? 'Confirmar asistencia' : 'Registrar inasistencia',
      detalle: 'Vas a marcar que ' + this.nombre(reserva.cliente) +
        (estado === 'Asistio' ? ' asistió' : ' no asistió') +
        ' a ' + (reserva.clase?.nombre || 'su clase') + '. Este dato quedará guardado.',
      boton: estado === 'Asistio' ? 'Sí, asistió' : 'Sí, no asistió'
    };
  }

  private ejecutarAsistencia(id: number, estado: 'Asistio' | 'NoAsistio'): void {
    if (this.actualizandoReservaId || this.cargando || this.erroresModulos.includes('reservas')) return;
    const reserva = this.reservas.find(r => Number(r.id_reserva) === id);
    if (!reserva || !this.puedeRegistrarAsistencia(reserva, estado)) {
      this.error = 'La reserva ha cambiado. Pulsa Actualizar datos y verifica la clase.';
      return;
    }
    this.actualizandoReservaId = id;
    this.error = '';
    this.api.cambiarEstadoReserva(id, estado).subscribe({
      next: () => {
        this.actualizandoReservaId = 0;
        this.reservas = this.reservas.map(r => Number(r.id_reserva) === id ? { ...r, estado } : r);
        this.ok('Asistencia guardada y actualizada.');
        this.cargar();
      },
      error: e => { this.actualizandoReservaId = 0; this.error = this.err(e); }
    });
  }

  cerrarSesion(): void {
    if (this.cerrandoSesion || this.confirmacion || this.cargando || this.guardandoRutina
      || this.guardandoEjercicio || this.actualizandoReservaId) return;
    if (this.vistaMovilEntrenador) this.menuContraido = true;
    this.gdMenuCuentaAbierto = false;
    this.confirmacion = {
      tipo: 'salir', id: 0,
      titulo: 'Cerrar sesión',
      detalle: 'Salirás de tu panel de entrenador. Podrás volver a ingresar con tu cuenta.',
      boton: 'Sí, cerrar sesión'
    };
  }

  private ejecutarCerrarSesion(): void {
    if (this.cerrandoSesion) return;
    this.cerrandoSesion = true;
    this.auth.logout().subscribe({
      next: () => { this.auth.limpiarSesion(); this.router.navigate(['/login']); },
      error: () => { this.auth.limpiarSesion(); this.router.navigate(['/login']); }
    });
  }

  nombre(p: any): string {
    return p ? `${p.nombres || ''} ${p.apellidos || ''}`.trim() || '-' : '-';
  }

  fechaCorta(v: unknown): string {
    const fecha = String(v || '').slice(0, 10);
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
    return match ? `${match[3]}/${match[2]}/${match[1]}` : (fecha || '-');
  }

  horaCorta(v: unknown): string {
    return String(v || '').slice(0, 5) || '--:--';
  }

  ok(m: string): void {
    this.error = '';
    this.toast = '✓ ' + m;
  }

  err(e: any): string {
    if (Number(e?.status) === 0) return 'No hay conexión con Laravel. Revisa el servidor y vuelve a intentar.';
    if (Number(e?.status) === 401) return 'Tu sesión ha vencido. Inicia sesión otra vez.';
    if (Number(e?.status) === 403) return 'Tu cuenta no tiene permiso para realizar esta operación.';
    if (Number(e?.status) === 404) return 'Tu cuenta no está vinculada a un entrenador activo o la información solicitada ya no existe. Comunícalo al administrador.';
    const errores = e?.error?.errors;
    if (errores && typeof errores === 'object') {
      const primero = Object.values(errores)[0];
      if (Array.isArray(primero) && primero.length) return String(primero[0]);
    }
    const mensaje = String(e?.error?.mensaje || e?.error?.message || '');
    if (mensaje && !/SQLSTATE|QueryException|stack trace|SQL syntax/i.test(mensaje)) return mensaje;
    return 'No se pudo completar la operación. Comprueba la información y la conexión MySQL.';
  }
}
