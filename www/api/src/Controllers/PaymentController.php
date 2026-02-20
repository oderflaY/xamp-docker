<?php
declare(strict_types=1);
namespace App\Controllers;

use App\Core\{Database, JWT, Request, Response, Validator};
use App\Exceptions\{AuthException, BusinessException, NotFoundException};

class PaymentController
{
    private \PDO $db;
    public function __construct() { $this->db = Database::connect(); }

    public function store(): void
    {
        $userId = JWT::fromRequest()['sub'];
        $data   = (new Validator())->validate(Request::body(), ['reservation_id' => 'required|numeric', 'amount' => 'required|numeric', 'type' => 'required|in:ANTICIPO,TOTAL', 'method' => 'required|in:OXXO,CARD,TRANSFER']);
        $stmt = $this->db->prepare('SELECT id, total_amount, status FROM reservations WHERE id = ? AND user_id = ?');
        $stmt->execute([$data['reservation_id'], $userId]);
        $reservation = $stmt->fetch();
        if (!$reservation) throw new NotFoundException('Reserva no encontrada');
        if ($reservation['status'] !== 'PENDING') throw new BusinessException('La reserva no está en PENDING');
        $stmt = $this->db->prepare('SELECT id FROM payments WHERE reservation_id = ? AND status = "PENDING"');
        $stmt->execute([$data['reservation_id']]);
        if ($stmt->fetch()) throw new BusinessException('Ya hay un pago pendiente');
        $ref = strtoupper(uniqid('REF-', true));
        $exp = date('Y-m-d H:i:s', strtotime('+48 hours'));
        $this->db->prepare('INSERT INTO payments (reservation_id, amount, type, method, reference_code, expires_at) VALUES (?,?,?,?,?,?)')
                 ->execute([$data['reservation_id'], $data['amount'], $data['type'], $data['method'], $ref, $exp]);
        Response::success(['payment_id' => (int)$this->db->lastInsertId(), 'reference_code' => $ref, 'amount' => $data['amount'], 'method' => $data['method'], 'type' => $data['type'], 'expires_at' => $exp, 'status' => 'PENDING'], 'Pago generado', 201);
    }

    public function confirm(int $paymentId): void
    {
        $payload = JWT::fromRequest();
        if ($payload['role'] !== 'ADMIN') throw new AuthException('Acceso denegado');
        $this->db->prepare('CALL sp_confirm_payment(?)')->execute([$paymentId]);
        Response::success(null, 'Pago confirmado');
    }
}