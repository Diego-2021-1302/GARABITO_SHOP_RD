<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;

class TunnelConfigController extends Controller
{
    private const REDIS_KEY = 'garabito-shop-rd-database-garabito_shop:full_config';

    public function show(): JsonResponse
    {
        try {
            $saved = Redis::connection('tunnel_config')->get(self::REDIS_KEY);
            if ($saved) {
                $config = is_string($saved) ? json_decode($saved, true) : $saved;
                if (is_array($config)) {
                    return response()->json($config);
                }
            }
        } catch (\Throwable $exception) {
            Log::warning('Redis tunnel configuration read failed.', [
                'exception_type' => get_class($exception),
            ]);
        }

        $path = public_path('api-config.json');
        if (app()->environment('local') && is_file($path)) {
            $config = json_decode(file_get_contents($path), true);
            if (is_array($config)) {
                return response()->json($config);
            }
        }

        return response()->json([
            'baseUrl' => '',
            'frontendUrl' => '',
            'updated_at' => null,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $expectedToken = (string) config('services.garabito.config_sync_token');
        $providedToken = (string) $request->bearerToken();
        if ($expectedToken === '') {
            return response()->json(['error' => 'Config sync is not configured'], 503);
        }
        if ($providedToken === '' || !hash_equals($expectedToken, $providedToken)) {
            return response()->json(['error' => 'Authorized config sync is required'], 401);
        }

        $validated = $request->validate([
            'baseUrl' => ['required', 'string'],
            'frontendUrl' => ['nullable', 'string'],
        ]);

        $config = [
            'baseUrl' => rtrim(trim($validated['baseUrl']), '/'),
            'frontendUrl' => isset($validated['frontendUrl'])
                ? rtrim(trim($validated['frontendUrl']), '/')
                : '',
            'updated_at' => now()->toIso8601String(),
        ];

        $redisStored = false;
        try {
            Redis::connection('tunnel_config')->set(self::REDIS_KEY, json_encode($config));
            $redisStored = true;
        } catch (\Throwable $exception) {
            Log::warning('Redis tunnel configuration write failed.', [
                'exception_type' => get_class($exception),
            ]);
        }

        $fileStored = file_put_contents(
            public_path('api-config.json'),
            json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
        ) !== false;

        return response()->json([
            'success' => $redisStored,
            'redisStored' => $redisStored,
            'localFallbackStored' => $fileStored,
            'config' => $config,
        ], $redisStored ? 200 : 503);
    }
}
