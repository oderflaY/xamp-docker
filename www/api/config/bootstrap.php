<?php
declare(strict_types=1);

spl_autoload_register(function (string $class): void {
    $base = __DIR__ . '/../';
    $file = $base . str_replace(['App\\', '\\'], ['src/', '/'], $class) . '.php';
    if (file_exists($file)) require_once $file;
});

require_once __DIR__ . '/database.php';
require_once __DIR__ . '/jwt.php';