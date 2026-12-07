<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Redis;

class SendTunnelUrls extends Command
{
    protected $signature = 'app:send-tunnels {backend_url} {frontend_url=N/A}';
    protected $description = 'Synchronizes the Cloudflare backend URL with Redis and Vercel';

    public function handle(): int
    {
        $backend = rtrim(trim((string) $this->argument('backend_url')), '/');
        $frontend = trim((string) $this->argument('frontend_url'));
        $frontend = $frontend === '' || $frontend === 'N/A' ? '' : rtrim($frontend, '/');

        $config = [
            'baseUrl' => $backend,
            'frontendUrl' => $frontend,
            'updated_at' => now()->toIso8601String(),
        ];

        try {
            Redis::connection('tunnel_config')->set('garabito-shop-rd-database-garabito_shop:full_config', json_encode($config));
            $this->info('[OK] Redis updated.');
        } catch (\Throwable) {
            $this->warn('[WARN] Redis update failed; verify GARABITO_REDIS_URL for this project.');
        }

        file_put_contents(
            public_path('api-config.json'),
            json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
        );

        if ($frontend !== '') {
            $syncToken = (string) config('services.garabito.config_sync_token');
            if ($syncToken === '') {
                $this->warn('[WARN] Vercel sync token missing; update was not posted.');
                return self::SUCCESS;
            }

            try {
                $response = Http::withToken($syncToken)->timeout(10)->post($frontend . '/api/config-url', $config);
                if ($response->successful()) {
                    $this->info('[OK] Vercel notified.');
                } else {
                    $this->warn('[WARN] Vercel rejected the update: ' . $response->status());
                }
            } catch (\Throwable $exception) {
                $this->warn('[WARN] Vercel unavailable: ' . $exception->getMessage());
            }
        }

        return self::SUCCESS;
    }
}
