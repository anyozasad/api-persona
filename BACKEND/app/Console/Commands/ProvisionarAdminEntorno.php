<?php

namespace App\Console\Commands;

use App\Models\Usuario;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

/**
 * Optional, one-time administrator bootstrap for cloud deployments without
 * interactive shell access. All credentials must be set privately in the
 * hosting provider; never commit them to the repository.
 */
class ProvisionarAdminEntorno extends Command
{
    protected $signature = 'admin:bootstrap-env';

    protected $description = 'Crea el primer administrador si no existe, usando credenciales privadas del servidor';

    public function handle(): int
    {
        $correo = mb_strtolower(trim((string) getenv('ADMIN_BOOTSTRAP_EMAIL')));
        $password = (string) getenv('ADMIN_BOOTSTRAP_PASSWORD');
        $dni = trim((string) getenv('ADMIN_BOOTSTRAP_DNI'));

        // Not configured: no default password or implicit privileged account.
        if ($correo === '' || $password === '' || $dni === '') {
            $this->line('Administrador inicial: pendiente de configuración privada.');
            return self::SUCCESS;
        }

        if (!filter_var($correo, FILTER_VALIDATE_EMAIL) || strlen($password) < 12
            || !preg_match('/^[0-9]{8}$/', $dni)) {
            $this->error('Configuración del administrador inicial inválida: revisa email, contraseña y DNI.');
            return self::FAILURE;
        }

        if (!Schema::hasTable('usuarios')) {
            $this->error('La tabla usuarios todavía no existe.');
            return self::FAILURE;
        }

        // Never reset passwords, elevate existing accounts, or overwrite users.
        if (Usuario::whereRaw('LOWER(rol) = ?', ['administrador'])->exists()) {
            $this->line('Administrador inicial: ya existe una cuenta administradora.');
            return self::SUCCESS;
        }

        if (Usuario::where('correo', $correo)
            ->orWhere('dni', $dni)
            ->orWhere('nombre_usuario', 'admin')->exists()) {
            $this->error('La cuenta inicial coincide con una cuenta existente. Se requieren datos distintos.');
            return self::FAILURE;
        }

        Usuario::create([
            'nombre_usuario' => 'admin',
            'contrasena' => Hash::make($password),
            'nombres' => 'Administrador',
            'apellidos' => 'Mallqui Gym',
            'dni' => $dni,
            'correo' => $correo,
            'rol' => 'Administrador',
            'estado' => 'Activo',
            'fecha_registro' => now(),
        ]);

        $this->info('Administrador inicial creado correctamente.');
        return self::SUCCESS;
    }
}
