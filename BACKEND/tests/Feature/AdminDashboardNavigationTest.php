<?php

namespace Tests\Feature;

use Tests\TestCase;

class AdminDashboardNavigationTest extends TestCase
{
    public function test_dashboard_profesional_conecta_todas_las_areas_administrativas(): void
    {
        $path = base_path('../FRONTEND/suma-angular/src/app/component/pages/admin/admin-integrado.component.ts');
        $this->assertFileExists($path);

        $source = (string) file_get_contents($path);

        $this->assertStringContainsString('class="mg-dashboard mg-efsrt-dashboard"', $source);
        $this->assertStringNotContainsString('class="wixdash-page"', $source);
        $this->assertStringContainsString('buscarEnPanel(): void', $source);
        $this->assertStringContainsString('<app-admin-dashboard-tools', $source);

        $secciones = [
            'clientes','membresias','pagos',
            'clases','reservas','entrenador',
            'caja','ventas','historial-ventas','gastos',
            'inventario','compras','proveedores','kardex','categorias',
            'soporte','opiniones','comunicacion',
            'reportes-admin','reporte-asistencias',
            'usuarios','auditoria','configuracion',
        ];

        $this->assertCount(23, $secciones);

        // Figma GymDash muestra siete botones. El panel mantiene las áreas
        // históricas bajo Mi cuenta > Otras funciones, sin perder sus rutas.
        $inicio = strpos($source, '<nav class="admin-main-nav mg-clear-navigation mg-focus-sidebar gd-figma-nav"');
        $this->assertNotFalse($inicio);
        $fin = strpos($source, '</nav>', $inicio);
        $this->assertNotFalse($fin);
        $menu = substr($source, $inicio, $fin - $inicio);
        $this->assertStringContainsString('*ngFor="let item of gdMenuPrincipal"', $menu);
        $this->assertStringContainsString('(click)="cambiarSegcion(item.destino)"', $menu);
        $this->assertStringNotContainsString('mg-simple-group', $menu);
        $this->assertStringContainsString('readonly gdMenuPrincipal = [', $source);
        foreach (['Dashboard','Usuarios','Ejercicios','Rutinas','Estadísticas','Notificaciones','Configuración'] as $nombre) {
            $this->assertStringContainsString("nombre:'".$nombre."'", $source);
        }
        $this->assertStringContainsString('readonly areasPanelAdmin:', $source);
        $this->assertStringContainsString('class="mg-focus-task-tabs"', $source);
        $this->assertStringContainsString('(click)="gdOtrasAreasAbiertas=false;cambiarSegcion(tarea.id)"', $source);
        foreach ($secciones as $seccion) {
            $this->assertStringContainsString(
                "id:'".$seccion."'",
                $source,
                'El menú no incluye el acceso funcional a: '.$seccion
            );
        }
        foreach (['planes','asistencias','rutinas'] as $retirado) {
            $this->assertStringNotContainsString("{id:'".$retirado."',nombre:'".ucfirst($retirado)."'", $source);
        }
        $this->assertStringContainsString('class="client-editor-workspace"', $source);
        $this->assertStringNotContainsString('class="client-editor-backdrop"', $source);
        $this->assertStringContainsString('admin-claridad.css', $source);
        $this->assertStringContainsString('admin-efsrt-simplificado.css', $source);
        $this->assertStringNotContainsString('Todas las funciones', $source);
        $this->assertStringNotContainsString("id:'apps'", $source);
        $this->assertStringContainsString("id:'socios',nombre:'Socios'", $source);
        $this->assertStringContainsString("id:'entrenamiento',nombre:'Clases y reservas'", $source);
        $this->assertStringContainsString("id:'inventario',nombre:'Productos'", $source);
        $this->assertStringContainsString("id:'ventas',nombre:'Ventas y caja'", $source);
        $this->assertStringContainsString("id:'atencion',nombre:'Atención al socio'", $source);
        $this->assertStringContainsString("id:'administracion',nombre:'Administración'", $source);
        $this->assertStringContainsString("id:'verificacion-efsrt'", $source);
        $this->assertStringContainsString('mostrarGraficosDashboard', $source);
        $this->assertStringNotContainsString('class="mg-module-tabs"', $source);

    }

    public function test_prioridades_abren_el_modulo_correcto(): void
    {
        $path = base_path('../FRONTEND/suma-angular/src/app/component/pages/admin/admin-integrado.component.ts');
        $source = (string) file_get_contents($path);

        $this->assertStringContainsString(
            "if(tipo==='rutinas'){ this.cambiarSegcion('soporte'); return; }",
            $source
        );
        $this->assertStringContainsString(
            "if(tipo==='soporte'){ this.cambiarSegcion('soporte'); return; }",
            $source
        );
        $this->assertStringContainsString(
            "if(tipo==='pagos'){ this.cambiarSegcion('pagos'); return; }",
            $source
        );
    }

    public function test_dashboard_backend_tolera_esquemas_legacy_de_ventas(): void
    {
        $path = base_path('app/Http/Controllers/DashboardController.php');
        $source = (string) file_get_contents($path);

        $this->assertStringContainsString("'app_detalle_venta'", $source);
        $this->assertStringContainsString("'cantidad_producto'", $source);
        $this->assertStringContainsString(
            'Un esquema legacy de detalle de venta no debe bloquear todo el dashboard.',
            $source
        );
    }

    public function test_el_dashboard_usa_identidad_negra_y_plomo_en_ambas_areas(): void
    {
        $panel = (string) file_get_contents(base_path('../FRONTEND/suma-angular/src/app/component/pages/admin/admin-integrado.component.ts'));
        $adminCss = (string) file_get_contents(base_path('../FRONTEND/suma-angular/src/app/component/pages/admin/styles/admin-carbon-premium.css'));
        $trainer = (string) file_get_contents(base_path('../FRONTEND/suma-angular/src/app/component/pages/panel-entrenador/entrenador-panel.component.ts'));
        $trainerCss = (string) file_get_contents(base_path('../FRONTEND/suma-angular/src/app/component/pages/panel-entrenador/entrenador-carbon-premium.css'));

        $this->assertStringContainsString("acentoDashboard: 'plomo' = 'plomo';", $panel);
        $this->assertStringContainsString("'./styles/admin-carbon-premium.css'", $panel);
        $this->assertStringContainsString("background:#161b23!important;", $adminCss);
        $this->assertStringContainsString("'./entrenador-carbon-premium.css'", $trainer);
        $this->assertStringContainsString("background:#242b34!important;", $trainerCss);
    }

}
