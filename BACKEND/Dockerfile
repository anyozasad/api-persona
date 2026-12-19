FROM php:8.3-apache

# Laravel 12 con MySQL: extensiones de PHP necesarias para el sistema Mallqui Gym.
RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip ca-certificates libzip-dev libpng-dev libjpeg62-turbo-dev libfreetype6-dev libicu-dev libonig-dev libxml2-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) pdo_mysql mbstring bcmath exif gd intl zip soap opcache \
    && a2enmod rewrite headers \
    && sed -i 's/Listen 80/Listen 10000/' /etc/apache2/ports.conf \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

WORKDIR /var/www/html

COPY composer.json composer.lock ./
RUN COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-scripts --no-interaction --prefer-dist --no-progress --optimize-autoloader

COPY . .
RUN COMPOSER_ALLOW_SUPERUSER=1 composer dump-autoload --no-dev --optimize \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chmod -R ug+rwX storage bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && ln -sfn ../storage/app/public public/storage

COPY deploy/apache-render.conf /etc/apache2/sites-available/000-default.conf
COPY deploy/start-render.sh /usr/local/bin/start-mallqui-gym
RUN chmod 755 /usr/local/bin/start-mallqui-gym
# Habilitar vídeos de ejercicios de hasta 50 MB (multipart HTTP).
RUN { echo 'upload_max_filesize=50M'; echo 'post_max_size=55M'; echo 'max_file_uploads=10'; } > /usr/local/etc/php/conf.d/mallqui-media.ini

ENV APP_ENV=production \
    APP_DEBUG=false \
    PORT=10000

EXPOSE 10000
CMD ["/usr/local/bin/start-mallqui-gym"]
