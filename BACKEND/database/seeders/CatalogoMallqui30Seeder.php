<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class CatalogoMallqui30Seeder extends Seeder
{
    /** Catálogo propuesto: ningún precio ni stock se inventa. */
    public function run(): void
    {
        if (!Schema::hasTable('productos') || !Schema::hasTable('categorias')) {
            $this->command?->warn('Mallqui Gym: faltan productos o categorias.');
            return;
        }
        $legacy = Schema::hasColumn('productos','id')
            && Schema::hasColumn('productos','categoria_id')
            && Schema::hasColumn('productos','codigo')
            && Schema::hasColumn('productos','nombre');
        $codigoCol = $legacy ? 'codigo' : 'codigo_producto';
        $nombreCol = $legacy ? 'nombre' : 'nombre_producto';
        $idCategoriaCol = $legacy ? 'categoria_id' : 'id_categoria';
        $catClave = $legacy ? 'id' : 'id_categoria';
        $catNombre = $legacy ? 'nombre' : 'nombre_categoria';
        $categorias = [];
        foreach (DB::table('categorias')->get([$catClave,$catNombre]) as $c) {
            $categorias[mb_strtolower(trim((string)$c->{$catNombre}),'UTF-8')] = (int)$c->{$catClave};
        }
        // [nombre, categoría, para qué sirve].
        $catalogo = [
            ['Proteína Whey Vainilla - 1 kg','Nutrición','Complemento de proteínas para apoyar el aporte proteico diario en combinación con la alimentación.'],
            ['Proteína Whey Chocolate - 1 kg','Nutrición','Proteína en polvo para preparar batidos y complementar la ingesta diaria de proteínas.'],
            ['Proteína Vegetal Chocolate - 900 g','Nutrición','Alternativa proteica de origen vegetal para mezclar con agua o bebida vegetal.'],
            ['Creatina Monohidratada - 300 g','Suplementos','Suplemento de creatina para complementar el entrenamiento de fuerza y esfuerzos intensos.'],
            ['Glutamina en Polvo - 300 g','Suplementos','Complemento de aminoácidos para quien desee aumentar su ingesta dietética de glutamina.'],
            ['BCAA en Polvo - 250 g','Suplementos','Aporta aminoácidos de cadena ramificada como complemento a la alimentación.'],
            ['Colágeno Hidrolizado - 300 g','Nutrición','Complemento alimenticio de colágeno hidrolizado. Consultar ingredientes y porción del envase.'],
            ['Electrolitos Sabor Limón - 20 sobres','Nutrición','Polvo para preparar una bebida con electrolitos, sujeto a las indicaciones de su envase.'],
            ['Barra Proteica Chocolate - 60 g','Nutrición','Snack práctico para complementar la alimentación después o entre entrenamientos.'],
            ['Barra Proteica Maní - 60 g','Nutrición','Barra de alimento para consumir como snack, verificando alérgenos e ingredientes.'],
            ['Bebida Isotónica Naranja - 500 ml','Bebidas','Bebida diseñada para aportar líquido y electrolitos durante la actividad física.'],
            ['Agua Mineral - 600 ml','Bebidas','Agua para hidratación cotidiana y durante el ejercicio.'],
            ['Bebida Energética Sin Azúcar - 250 ml','Energizantes','Bebida estimulante sin azúcar. Revisar cafeína y advertencias del fabricante.'],
            ['Shaker Deportivo Negro - 700 ml','Accesorios','Vaso mezclador reutilizable para preparar y llevar batidos o suplementos.'],
            ['Botella Deportiva - 750 ml','Accesorios','Botella reutilizable para transportar agua durante las sesiones de entrenamiento.'],
            ['Termo de Acero - 1 litro','Accesorios','Recipiente térmico reutilizable para transportar bebidas.'],
            ['Guantes de Entrenamiento - Talla M','Accesorios','Ayudan a proteger las palmas y mejorar la comodidad al sujetar equipo de gimnasio.'],
            ['Guantes de Entrenamiento - Talla L','Accesorios','Accesorio para proteger las manos durante ejercicios con pesas o aparatos.'],
            ['Correas de Agarre Negras - Par','Accesorios','Permiten reforzar el agarre de la barra en ejercicios de tracción o levantamiento.'],
            ['Cinturón de Levantamiento - Talla M','Accesorios','Cinturón de soporte para algunos ejercicios de fuerza; usar con técnica adecuada.'],
            ['Muñequeras Deportivas - Par','Accesorios','Brindan soporte adicional a las muñecas durante ejercicios específicos.'],
            ['Rodilleras de Neopreno - Par','Accesorios','Proporcionan sujeción y comodidad para ejercicios que implican flexión de rodillas.'],
            ['Banda Elástica Ligera - Roja','Accesorios','Resistencia ligera para movilidad, activación muscular y ejercicios controlados.'],
            ['Banda Elástica Media - Gris','Accesorios','Banda de resistencia media para ejercicios de fuerza y movilidad.'],
            ['Banda Elástica Fuerte - Negra','Accesorios','Banda de resistencia alta para ejercicios de fuerza según el nivel del usuario.'],
            ['Cuerda para Saltar - Velocidad','Accesorios','Cuerda para ejercicios cardiovasculares y coordinación.'],
            ['Colchoneta de Yoga - Negra','Accesorios','Superficie acolchada para estiramientos, trabajo en el suelo y movilidad.'],
            ['Rodillo de Espuma - 45 cm','Accesorios','Accesorio para automasaje de músculos y ejercicios de movilidad.'],
            ['Rueda Abdominal - Doble','Accesorios','Rueda para ejercicios de estabilidad del tronco y fortalecimiento abdominal.'],
            ['Set de Bandas con Asas - 5 piezas','Accesorios','Juego de bandas para entrenar fuerza con diferentes niveles de resistencia.'],
        ];

        $agregados=0; $omitidos=0;
        DB::transaction(function() use ($catalogo,$categorias,$legacy,$codigoCol,$nombreCol,$idCategoriaCol,&$agregados,&$omitidos) {
            foreach ($catalogo as $indice=>$producto) {
                [$nombre,$categoria,$uso]=$producto;
                $codigo=sprintf('MG-N30-%02d',$indice+1);
                if (DB::table('productos')->where($codigoCol,$codigo)->exists()
                    || DB::table('productos')->where($nombreCol,$nombre)->exists()) {
                    $omitidos++;
                    continue;
                }
                $idCat=$categorias[mb_strtolower($categoria,'UTF-8')]??null;
                if (!$idCat) {
                    $this->command?->warn('Categoría no encontrada: '.$categoria);
                    $omitidos++;
                    continue;
                }
                $foto='/assets/mallqui/catalogo-ampliado/'.strtolower($codigo).'.svg';
                $descripcion=$uso.' Imagen ilustrativa de catálogo. Precio y disponibilidad sujetos a confirmación.';
                if ($legacy) {
                    $datos=[
                        'categoria_id'=>$idCat,'codigo'=>$codigo,'nombre'=>$nombre,
                        'descripcion'=>$descripcion,'foto'=>$foto,
                        'precio_compra'=>0,'precio_venta'=>0,'stock'=>0,
                        'stock_minimo'=>0,'unidad_medida'=>'Unidad','estado'=>'activo',
                    ];
                } else {
                    $datos=[
                        'id_categoria'=>$idCat,'codigo_producto'=>$codigo,'nombre_producto'=>$nombre,
                        'descripcion'=>$descripcion,'foto'=>$foto,
                        'precio_compra'=>0,'precio_venta'=>0,'stock'=>0,
                        'stock_minimo'=>0,'unidad_medida'=>'Unidad',
                        'fecha_registro'=>now(),'estado'=>'Activo',
                    ];
                }
                DB::table('productos')->insert($datos);
                $agregados++;
            }
        });
        $this->command?->info("Mallqui Gym: {$agregados} productos nuevos; {$omitidos} existentes u omitidos. Precio y stock pendientes de confirmar.");
    }
}
