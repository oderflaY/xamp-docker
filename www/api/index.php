<?php
declare(strict_types=1);

require_once __DIR__ . '/config/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$uri    = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri    = rtrim(str_replace('/api', '', $uri), '/');

try {
    match(true) {
        $uri === '/auth/register' && $method === 'POST'
            => (new App\Controllers\AuthController())->register(),
        $uri === '/auth/login' && $method === 'POST'
            => (new App\Controllers\AuthController())->login(),
        $uri === '/auth/me' && $method === 'GET'
            => (new App\Controllers\AuthController())->me(),

        $uri === '/categories' && $method === 'GET'
            => (new App\Controllers\CategoryController())->index(),

        $uri === '/items' && $method === 'GET'
            => (new App\Controllers\ItemController())->index(),
        preg_match('#^/items/(\d+)$#', $uri, $m) && $method === 'GET'
            => (new App\Controllers\ItemController())->show((int)$m[1]),
        $uri === '/items' && $method === 'POST'
            => (new App\Controllers\ItemController())->store(),
        preg_match('#^/items/(\d+)$#', $uri, $m) && $method === 'PUT'
            => (new App\Controllers\ItemController())->update((int)$m[1]),
        preg_match('#^/items/(\d+)$#', $uri, $m) && $method === 'DELETE'
            => (new App\Controllers\ItemController())->destroy((int)$m[1]),

        $uri === '/cart' && $method === 'GET'
            => (new App\Controllers\CartController())->index(),
        $uri === '/cart' && $method === 'POST'
            => (new App\Controllers\CartController())->addItem(),
        preg_match('#^/cart/(\d+)$#', $uri, $m) && $method === 'PUT'
            => (new App\Controllers\CartController())->updateItem((int)$m[1]),
        preg_match('#^/cart/(\d+)$#', $uri, $m) && $method === 'DELETE'
            => (new App\Controllers\CartController())->removeItem((int)$m[1]),

        $uri === '/reservations' && $method === 'GET'
            => (new App\Controllers\ReservationController())->index(),
        $uri === '/reservations' && $method === 'POST'
            => (new App\Controllers\ReservationController())->store(),
        preg_match('#^/reservations/(\d+)$#', $uri, $m) && $method === 'GET'
            => (new App\Controllers\ReservationController())->show((int)$m[1]),
        preg_match('#^/reservations/(\d+)/cancel$#', $uri, $m) && $method === 'PUT'
            => (new App\Controllers\ReservationController())->cancel((int)$m[1]),

        $uri === '/payments' && $method === 'POST'
            => (new App\Controllers\PaymentController())->store(),
        preg_match('#^/payments/(\d+)/confirm$#', $uri, $m) && $method === 'PUT'
            => (new App\Controllers\PaymentController())->confirm((int)$m[1]),

        default => App\Core\Response::json(['error' => 'Ruta no encontrada'], 404)
    };
} catch (App\Exceptions\AuthException $e) {
    App\Core\Response::json(['error' => $e->getMessage()], 401);
} catch (App\Exceptions\ValidationException $e) {
    App\Core\Response::json(['error' => $e->getMessage(), 'fields' => $e->getFields()], 422);
} catch (App\Exceptions\NotFoundException $e) {
    App\Core\Response::json(['error' => $e->getMessage()], 404);
} catch (App\Exceptions\BusinessException $e) {
    App\Core\Response::json(['error' => $e->getMessage()], 409);
} catch (Throwable $e) {
    error_log($e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    App\Core\Response::json(['error' => 'Error interno del servidor'], 500);
}