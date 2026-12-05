1 - crear backend
composer create-project laravel/laravel backend
cd backend
php artisan install:api

2 - borra 
vite.config.js
package.json
package-lock.json
carpeta resources/css o resources/js

3 - crear frontend react vite tailwind ts
npm create vite@latest frontend -- --template react-ts

INSTALAR TAILWIND Y DEPENDENCIAS
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init -p

configurar el tailwind.config.js en  
content: ["./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",],

4 - Conexión Frontend -> Backend

npm install axios
php artisan config:publish cors

php artisan tinker

App\Models\User::create([
    'name' => 'Admin',
    'email' => 'garabitoShopRD@gmail.com',
    'phone' => '8498810114',
    'password' => Hash::make('Garabito'),
    'role' => 'admin',
    'is_active' => true,
]);

sh
php artisan storage:link


sh
php artisan db:seed

php artisan migrate:fresh

git add .

git commit -m "Actualizacion 16/7/2026 8:57"

php artisan serve --host=0.0.0.0 --port=8000

## Geolocalización en la red local

Los navegadores solo permiten acceder a la ubicación del dispositivo en un origen seguro. Sin certificados, puedes probar en el mismo equipo con `http://localhost:5178`; una IP de red por HTTP no permite geolocalización. Para usar la opción «Mi ubicación» desde otro dispositivo, sirve Vite por HTTPS:

1. Instala `mkcert` en el equipo de desarrollo y ejecuta `mkcert -install`.
2. Desde la raíz del proyecto, genera un certificado con la IP LAN del equipo:

   ```powershell
   New-Item -ItemType Directory -Force frontend\certs
   mkcert -cert-file frontend\certs\dev.pem -key-file frontend\certs\dev-key.pem 10.0.0.117 10.0.0.119 localhost 127.0.0.1
   ```

3. Reinicia el proyecto y abre `https://10.0.0.117:5178` (o la IP incluida en el certificado). Vite detectará ambos archivos automáticamente.
4. En un teléfono u otro dispositivo, instala y confía la CA raíz de mkcert (`mkcert -CAROOT`) para que el navegador acepte el certificado. La primera vez, concede permiso de ubicación al sitio.

Los certificados y la llave privada se mantienen fuera del control de versiones en `frontend\certs`.

## Instalar la aplicación

La tienda incluye un service worker, un manifest con iconos de 192×192 y 512×512, y un aviso de instalación en navegadores compatibles. La instalación requiere un origen seguro: usa producción con HTTPS, `http://localhost:5178` en el mismo equipo o configura los certificados locales anteriores para acceder desde otro dispositivo. En HTTP por IP el navegador no ofrecerá instalar la PWA.

En Android y navegadores compatibles, pulsa «Instalar» cuando aparezca el aviso. En iPhone o iPad, abre el menú Compartir de Safari y selecciona «Añadir a pantalla de inicio».