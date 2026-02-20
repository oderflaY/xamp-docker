<?php
declare(strict_types=1);
namespace App\Core;

class Request
{
    private static ?array $body = null;

    public static function body(): array
    {
        if (self::$body === null) {
            $raw = file_get_contents('php://input');
            self::$body = json_decode($raw ?: '', true) ?? [];
        }
        return self::$body;
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        return self::body()[$key] ?? $_GET[$key] ?? $default;
    }

    public static function query(string $key, mixed $default = null): mixed
    {
        return $_GET[$key] ?? $default;
    }

    public static function only(array $keys): array
    {
        return array_intersect_key(self::body(), array_flip($keys));
    }
}