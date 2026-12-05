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
            Redis::connection()->set('garabito_shop:full_config', json_encode($config));
            $this->info('[OK] Redis updated.');
        } catch (\Throwable $exception) {
            $this->warn('[WARN] Redis unavailable: ' . $exception->getMessage());
        }

        file_put_contents(
            public_path('api-config.json'),
            json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
        );

        if ($frontend !== '') {
            try {
                $response = Http::timeout(10)->post($frontend . '/api/config-url', $config);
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
