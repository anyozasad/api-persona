<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class CatalogoMarcasVerificadasSeeder extends Seeder
{
    /**
     * 30 artículos existentes en catálogos reales de marcas/tiendas.
     * Son REFERENCIAS, NO inventario confirmado de Mallqui Gym.
     * Fotos de productos auténticos, almacenadas en Wix Media.
     * No asigna precios, existencias, ofertas ni permisos de compra ficticios.
     */
    public function run(): void
    {
        if (!Schema::hasTable('productos') || !Schema::hasTable('categorias')) return;
        $legacy = Schema::hasColumn('productos', 'id')
            && Schema::hasColumn('productos', 'categoria_id')
            && Schema::hasColumn('productos', 'codigo')
            && Schema::hasColumn('productos', 'nombre');
        $codigoCol = $legacy ? 'codigo' : 'codigo_producto';
        $nombreCol = $legacy ? 'nombre' : 'nombre_producto';
        $idCategoriaCol = $legacy ? 'categoria_id' : 'id_categoria';
        $catClave = $legacy ? 'id' : 'id_categoria';
        $catNombre = $legacy ? 'nombre' : 'nombre_categoria';
        $categorias = [];
        foreach (DB::table('categorias')->get([$catClave,$catNombre]) as $cat) {
            $categorias[mb_strtolower(trim((string)$cat->{$catNombre}), 'UTF-8')] = (int)$cat->{$catClave};
        }
        // [nombre real verificado, categoría, descripción general, fotografía real].
        $productos = [
            ['Optimum Nutrition Gold Standard 100% Whey - Chocolate', 'Suplementos', 'Proteína de suero para complementar el consumo diario de proteínas y preparar batidos.', 'https://static.wixstatic.com/media/9eb74e_2105ec436abb4e93b89badf37714a23b~mv2.jpg'],
            ['Optimum Nutrition Micronized Creatine Powder - 300 g', 'Suplementos', 'Creatina monohidrato para complementar la dieta de personas que realizan ejercicios intensos.', 'https://static.wixstatic.com/media/9eb74e_e4e663b198ce4d54a1c478fd822b445e~mv2.png'],
            ['Cellucor C4 Original - Orange Burst', 'Suplementos', 'Preentreno con estimulantes; consultar dosis, advertencias y cafeína en la etiqueta.', 'https://static.wixstatic.com/media/9eb74e_9adc35aad24648db920994a44da67607~mv2.jpg'],
            ['Optimum Nutrition Serious Mass - Chocolate', 'Suplementos', 'Suplemento hipercalórico con proteínas y carbohidratos para complementar la alimentación.', 'https://static.wixstatic.com/media/9eb74e_9b1e11cc6bbb4d7cac2c52e54bd95f50~mv2.jpeg'],
            ['Optimum Nutrition Essential Amin.O. Energy - Naranja', 'Suplementos', 'Bebida para preparar con aminoácidos y cafeína; consultar las advertencias del fabricante.', 'https://static.wixstatic.com/media/9eb74e_e12034d5332a48729998de5240eb87f6~mv2.jpg'],
            ['BSN Syntha-6 - Chocolate Milkshake', 'Suplementos', 'Mezcla de proteínas para complementar la ingesta proteica y preparar batidos.', 'https://static.wixstatic.com/media/9eb74e_044ca170663847748b06c6b9575496bf~mv2.jpg'],
            ['Dymatize ISO100 - Orange Ice Cream', 'Suplementos', 'Proteína hidrolizada de suero para complementar la alimentación.', 'https://static.wixstatic.com/media/9eb74e_4d84d6b746ea4c55b92444f784f6e510~mv2.jpg'],
            ['Optimum Nutrition Gold Standard 100% Casein - Chocolate', 'Suplementos', 'Proteína de caseína de digestión lenta para complementar la dieta.', 'https://static.wixstatic.com/media/9eb74e_74d742ab94124cd382bb25041ad0a35b~mv2.jpg'],
            ['Optimum Nutrition Gold Standard 100% Isolate - Vanilla', 'Suplementos', 'Proteína aislada de suero para complementar la ingesta diaria de proteínas.', 'https://static.wixstatic.com/media/9eb74e_29421b239bb04af9a6d6ec296998ed2d~mv2.jpg'],
            ['Myprotein Creatine Monohydrate - Sin sabor', 'Suplementos', 'Creatina monohidrato en polvo para complementar ejercicios de alta intensidad.', 'https://static.wixstatic.com/media/9eb74e_1fd17a1b95d94fbe99fa2abcd45cd867~mv2.jpg'],
            ['Myprotein Impact Whey Isolate - Vanilla', 'Suplementos', 'Proteína aislada de suero para preparar batidos y complementar la dieta.', 'https://static.wixstatic.com/media/9eb74e_8e415f3f40914d5ea66aca02df4dd7f5~mv2.jpg'],
            ['Dymatize Elite 100% Whey - Rich Chocolate', 'Suplementos', 'Mezcla de proteínas de suero para apoyar la ingesta proteica diaria.', 'https://static.wixstatic.com/media/9eb74e_20bbf86db5d24489b1de2bdd3ca9973a~mv2.jpg'],
            ['Optimum Nutrition Platinum HydroWhey - Turbo Chocolate', 'Suplementos', 'Proteína hidrolizada de suero para preparar bebidas proteicas.', 'https://static.wixstatic.com/media/9eb74e_e27d03562bfb4fbe8f5a192357b9d7cd~mv2.jpg'],
            ['Dymatize Super Mass Gainer - Rich Chocolate', 'Suplementos', 'Mezcla de proteínas y carbohidratos para complementar la ingesta de energía.', 'https://static.wixstatic.com/media/9eb74e_b9afae4e6eb0413c8451dc9c2361bb0c~mv2.jpg'],
            ['MuscleTech Nitro-Tech Whey Gold - Chocolate', 'Suplementos', 'Suplemento proteico de suero para preparar batidos y complementar la alimentación.', 'https://static.wixstatic.com/media/9eb74e_a55b3296b43c4edcb6218d32c15163ce~mv2.jpg'],
            ['BSN Amino X - Blue Raspberry', 'Suplementos', 'Mezcla de aminoácidos para preparar bebidas; revisar ingredientes de la etiqueta.', 'https://static.wixstatic.com/media/9eb74e_d6c94a433af74ccfbf360edcdb1e1214~mv2.png'],
            ['Cellucor C4 Ultimate - Cherry Limeade', 'Suplementos', 'Producto preentreno con estimulantes; revisar cafeína y advertencias del fabricante.', 'https://static.wixstatic.com/media/9eb74e_38e8e4d4d3ea46efb228ea90872d758e~mv2.jpg'],
            ['BSN N.O.-Xplode - Fruit Punch', 'Suplementos', 'Preentreno con cafeína y otros ingredientes; consultar las precauciones del envase.', 'https://static.wixstatic.com/media/9eb74e_9fbbb31bc5004fddaad91137d21aea4a~mv2.jpg'],
            ['Animal 100% Pure Creatine Monohydrate', 'Suplementos', 'Creatina monohidrato para complementar la alimentación de deportistas.', 'https://static.wixstatic.com/media/9eb74e_73fa04eb7a394228b5c1e0c42d22aed3~mv2.jpg'],
            ['MuscleTech Platinum 100% Creatine - Sin sabor', 'Suplementos', 'Creatina monohidrato en polvo para complementar la rutina de entrenamiento.', 'https://static.wixstatic.com/media/9eb74e_9184237bb14a47e3850ed2154d254646~mv2.jpg'],
            ['Animal Whey - Chocolate', 'Suplementos', 'Suplemento proteico de suero para complementar el aporte dietético de proteínas.', 'https://static.wixstatic.com/media/9eb74e_486cdabb381f40af98b0a2aebe7a564f~mv2.jpg'],
            ['Animal Flex Powder - Orange', 'Suplementos', 'Complemento para el cuidado articular según los ingredientes y recomendaciones del envase.', 'https://static.wixstatic.com/media/9eb74e_dfc6d08b594d4e1c8e360ac8581921b7~mv2.png'],
            ['BlenderBottle Classic - Azul', 'Accesorios', 'Vaso mezclador deportivo para preparar y transportar batidos.', 'https://static.wixstatic.com/media/9eb74e_f075f36ca8544d3b926f4b4954db5867~mv2.jpg'],
            ['Harbinger Pro WristWrap Gloves - Negro', 'Accesorios', 'Guantes con soporte de muñeca para entrenamientos de fuerza y ejercicios con pesas.', 'https://static.wixstatic.com/media/9eb74e_dd1a89b980cb412580b4178a01cd71e7~mv2.jpg'],
            ['Animal Pak - 44 Packs', 'Suplementos', 'Complemento multivitamínico en sobres; seguir la etiqueta y consultar advertencias.', 'https://static.wixstatic.com/media/9eb74e_01a30ba8325048d9999df7dce604500a~mv2.jpg'],
            ['Harbinger Padded Cotton Lifting Straps - Negro', 'Accesorios', 'Correas acolchadas para mejorar la sujeción en ejercicios con barras.', 'https://static.wixstatic.com/media/9eb74e_d4511ca1f0234ba69f668c178da4c237~mv2.jpg'],
            ['Optimum Nutrition Glutamine Powder - Sin sabor', 'Suplementos', 'Glutamina en polvo para complementar la ingesta dietética de aminoácidos.', 'https://static.wixstatic.com/media/9eb74e_b07daef5c2b54b23ad1a08549a3f26b9~mv2.png'],
            ['Optimum Nutrition Opti-Men - 90 tabletas', 'Suplementos', 'Complemento multivitamínico formulado para adultos; consultar instrucciones de etiqueta.', 'https://static.wixstatic.com/media/9eb74e_f2b9c812568643ee8fca9603f8cde64e~mv2.png'],
            ['Myprotein Vegan Protein Blend', 'Suplementos', 'Mezcla de proteínas vegetales para preparar batidos y complementar la alimentación.', 'https://static.wixstatic.com/media/9eb74e_ca1ec1d979ed4a929eb6699b4d78a98c~mv2.png'],
            ['BlenderBottle Strada Stainless Steel - Negro', 'Accesorios', 'Vaso mezclador de acero inoxidable para llevar bebidas y batidos.', 'https://static.wixstatic.com/media/9eb74e_bf53a0113b6d434281105ed280ff9df0~mv2.jpg'],
        ];


        // Reparación limitada a cuatro enlaces de imagen que fallaron.
        // No altera títulos, categoría, descripción, precio, stock, ni fotos
        // editadas por el administrador posteriormente.
        $reemplazosFotos = [
            'MG-RV-07' => [
                'https://static.wixstatic.com/media/9eb74e_c5bb256d9d6649d8be30c6efae73247a~mv2.jpg',
                'https://static.wixstatic.com/media/9eb74e_4d84d6b746ea4c55b92444f784f6e510~mv2.jpg'
            ],
            'MG-RV-08' => [
                'https://static.wixstatic.com/media/9eb74e_abe5d622592b4913839fe919551031b6~mv2.jpg',
                'https://static.wixstatic.com/media/9eb74e_74d742ab94124cd382bb25041ad0a35b~mv2.jpg'
            ],
            'MG-RV-27' => [
                'https://static.wixstatic.com/media/9eb74e_fc5d65fb72c64df1963e56aee9c3b93e~mv2.webp',
                'https://static.wixstatic.com/media/9eb74e_b07daef5c2b54b23ad1a08549a3f26b9~mv2.png'
            ],
            'MG-RV-28' => [
                'https://static.wixstatic.com/media/9eb74e_f9219a4f89a94212968da38658e12511~mv2.jpg',
                'https://static.wixstatic.com/media/9eb74e_f2b9c812568643ee8fca9603f8cde64e~mv2.png'
            ],
        ];
        foreach($reemplazosFotos as $clave=>$urls) {
            DB::table('productos')->where($codigoCol,$clave)
                ->where('foto',$urls[0])->where('precio_venta',0)->where('stock',0)
                ->update(['foto'=>$urls[1]]);
        }

        $agregados = 0; $existentes = 0; $sinCategoria = 0;
        DB::transaction(function() use ($productos, $categorias, $codigoCol,
            $nombreCol, $idCategoriaCol, $legacy, &$agregados, &$existentes, &$sinCategoria) {
            foreach ($productos as $indice => [$nombre,$categoria,$uso,$foto]) {
                $codigo = sprintf('MG-RV-%02d', $indice + 1);
                // No renombrar ni tocar los productos propios del gimnasio.
                if(DB::table('productos')->where($codigoCol,$codigo)->exists()
                    || DB::table('productos')->where($nombreCol,$nombre)->exists()) {
                    $existentes++;
                    continue;
                }
                $categoriaId = $categorias[mb_strtolower($categoria,'UTF-8')] ?? null;
                if (!$categoriaId) { $sinCategoria++; continue; }
                $descripcion = $uso.' Producto de referencia de una marca real; precio y existencia sin confirmar en Mallqui Gym.';
                $nuevo = $legacy ? [
                    'categoria_id'=>$categoriaId,
                    'codigo'=>$codigo,
                    'nombre'=>$nombre,
                    'descripcion'=>$descripcion,
                    'foto'=>$foto,
                    'precio_compra'=>0,
                    'precio_venta'=>0,
                    'stock'=>0,
                    'stock_minimo'=>0,
                    'unidad_medida'=>'Unidad',
                    'estado'=>'activo',
                ] : [
                    'id_categoria'=>$categoriaId,
                    'codigo_producto'=>$codigo,
                    'nombre_producto'=>$nombre,
                    'descripcion'=>$descripcion,
                    'foto'=>$foto,
                    'precio_compra'=>0,
                    'precio_venta'=>0,
                    'stock'=>0,
                    'stock_minimo'=>0,
                    'unidad_medida'=>'Unidad',
                    'fecha_registro'=>now(),
                    'estado'=>'Activo',
                ];
                DB::table('productos')->insert($nuevo);
                $agregados++;
            }
        });
        $this->command?->info("Mallqui Gym: {$agregados} artículos reales de referencia registrados, {$existentes} ya existentes, {$sinCategoria} sin categoría.");
    }
}
