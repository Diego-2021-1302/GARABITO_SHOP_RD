<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Redis;

class TunnelConfigController extends Controller
{
    private const REDIS_KEY = 'garabito_shop:full_config';

    public function show(): JsonResponse
    {
        try {
            $saved = Redis::connection()->get(self::REDIS_KEY);
            if ($saved) {
                return response()->json(json_decode($saved, true));
            }
        } catch (\Throwable) {
            // Use the local fallback when Redis is unavailable.
        }

        $path = public_path('api-config.json');
        if (is_file($path)) {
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

        try {
            Redis::connection()->set(self::REDIS_KEY, json_encode($config));
        } catch (\Throwable) {
            // A local file is still useful without Redis.
        }

        file_put_contents(
            public_path('api-config.json'),
            json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
        );

        return response()->json(['success' => true, 'config' => $config]);
    }
}
