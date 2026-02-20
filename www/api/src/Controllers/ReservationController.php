<?php
declare(strict_types=1);
namespace App\Controllers;

use App\Core\{Database, JWT, Response};
use App\Exceptions\{BusinessException, NotFoundException};

class ReservationController
{
    private \PDO $db;
    public function __construct() { $this->db = Database::connect(); }

    public function index(): void
    {
        $payload = JWT::fromRequest();
        $isAdmin = $payload['role'] === 'ADMIN';
        $sql     = 'SELECT r.id, r.start_date, r.end_date, r.total_amount, r.status, r.created_at, u.name as user_name FROM reservations r JOIN users u ON r.user_id = u.id';
        $params  = [];
        if (!$isAdmin) { $sql .= ' WHERE r.user_id = ?'; $params[] = $payload['sub']; }
        $sql .= ' ORDER BY r.created_at DESC';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        Response::success($stmt->fetchAll());
    }

    public function show(int $id): void
    {
        $payload = JWT::fromRequest();
        $stmt    = $this->db->prepare('SELECT r.*, u.name as user_name, u.email as user_email FROM reservations r JOIN users u ON r.user_id = u.id WHERE r.id = ?');
        $stmt->execute([$id]);
        $reservation = $stmt->fetch();
        if (!$reservation) throw new NotFoundException('Reserva no encontrada');
        if ($payload['role'] !== 'ADMIN' && (int)$reservation['user_id'] !== $payload['sub']) throw new NotFoundException('Reserva no encontrada');
        $stmt = $this->db->prepare('SELECT ri.*, it.name as item_name, ri.quantity * ri.price_per_day * (DATEDIFF(ri.end_date, ri.start_date)+1) AS subtotal FROM reservation_items ri JOIN rental_items it ON ri.rental_item_id = it.id WHERE ri.reservation_id = ?');
        $stmt->execute([$id]);
        $reservation['items'] = $stmt->fetchAll();
        $stmt = $this->db->prepare('SELECT id, amount, type, method, status, reference_code, expires_at, paid_at FROM payments WHERE reservation_id = ?');
        $stmt->execute([$id]);
        $reservation['payments'] = $stmt->fetchAll();
        Response::success($reservation);
    }

    public function store(): void
    {
        $userId = JWT::fromRequest()['sub'];
        $stmt   = $this->db->prepare('SELECT id FROM carts WHERE user_id = ? AND status = "ACTIVE" LIMIT 1');
        $stmt->execute([$userId]);
        $cart = $stmt->fetch();
        if (!$cart) throw new BusinessException('No tienes un carrito activo');
        $stmt = $this->db->prepare('CALL sp_create_reservation(?)');
        $stmt->execute([$cart['id']]);
        $result = $stmt->fetch();
        if (!$result) throw new BusinessException('Error al crear la reserva');
        $this->show((int)$result['reservation_id']);
    }

    public function cancel(int $id): void
    {
        $payload = JWT::fromRequest();
        $stmt    = $this->db->prepare('SELECT id, user_id, status FROM reservations WHERE id = ?');
        $stmt->execute([$id]);
        $reservation = $stmt->fetch();
        if (!$reservation) throw new NotFoundException('Reserva no encontrada');
        if ($payload['role'] !== 'ADMIN' && (int)$reservation['user_id'] !== $payload['sub']) throw new NotFoundException('Reserva no encontrada');
        if (!in_array($reservation['status'], ['PENDING', 'CONFIRMED'], true)) throw new BusinessException('Esta reserva no puede cancelarse');
        $this->db->prepare('UPDATE reservations SET status = "CANCELLED" WHERE id = ?')->execute([$id]);
        Response::success(null, 'Reserva cancelada');
    }
}