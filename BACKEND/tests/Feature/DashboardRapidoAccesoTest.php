<?php

namespace Tests\Feature;

use Tests\TestCase;

class DashboardRapidoAccesoTest extends TestCase
{
    public function test_resumen_rapido_sin_autenticacion_devuelve_401_y_no_500(): void
    {
        // Sin cabecera Accept: application/json: una API no debe redirigir
        // a la ruta inexistente 'login' ni exponer el resumen administrativo.
        $this->get('/api/dashboard/rapido')
            ->assertStatus(401)
            ->assertJsonPath('codigo', 'SESION_NO_AUTENTICADA');
    }

    public function test_resumen_completo_sin_autenticacion_tambien_devuelve_401(): void
    {
        $this->get('/api/dashboard/resumen')
            ->assertStatus(401)
            ->assertJsonPath('codigo', 'SESION_NO_AUTENTICADA');
    }
}
