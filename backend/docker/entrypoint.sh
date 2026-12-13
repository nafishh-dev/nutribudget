#!/bin/sh
set -eu

export PORT="${PORT:-80}"

php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan migrate --force

USER_COUNT=$(php -r '
require "vendor/autoload.php";
$app = require "bootstrap/app.php";
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
echo Illuminate\Support\Facades\DB::table("users")->count();
')

case "$USER_COUNT" in
    ''|*[!0-9]*)
        echo "Unable to determine the users table row count." >&2
        exit 1
        ;;
esac

if [ "$USER_COUNT" -eq 0 ]; then
    php artisan db:seed --force
fi

exec apache2-foreground
