<?php
declare(strict_types=1);
namespace App\Controllers;

use App\Core\{Database, JWT, Request, Response, Validator};
use App\Exceptions\{BusinessException, NotFoundException};

class CartController
{
    private \PDO $db;
    public function __construct() { $this->db = Database::connect(); }

    public function index(): void
    {
        $userId = JWT::fromRequest()['sub'];
        $cart   = $this->getOrCreateCart($userId);
        $stmt   = $this->db->prepare('SELECT ci.id, ci.quantity, ci.start_date, ci.end_date, ci.price_per_day, DATEDIFF(ci.end_date, ci.start_date)+1 AS days, ci.quantity * ci.price_per_day * (DATEDIFF(ci.end_date, ci.start_date)+1) AS subtotal, ri.id as item_id, ri.name as item_name FROM cart_items ci JOIN rental_items ri ON ci.rental_item_id = ri.id WHERE ci.cart_id = ?');
        $stmt->execute([$cart['id']]);
        $items = $stmt->fetchAll();
        Response::success(['cart_id' => $cart['id'], 'items' => $items, 'total' => round(array_sum(array_column($items, 'subtotal')), 2)]);
    }

    public function addItem(): void
    {
        $userId = JWT::fromRequest()['sub'];
        $data   = (new Validator())->validate(Request::body(), ['item_id' => 'required|numeric', 'quantity' => 'required|numeric', 'start_date' => 'required|date', 'end_date' => 'required|date']);
        if ($data['start_date'] > $data['end_date']) throw new BusinessException('Fecha inicio mayor a fecha fin');
        if ($data['start_date'] < date('Y-m-d'))     throw new BusinessException('La fecha no puede ser en el pasado');
        $stmt = $this->db->prepare('SELECT id, price_per_day, total_stock FROM rental_items WHERE id = ? AND is_active = 1');
        $stmt->execute([$data['item_id']]);
        $item = $stmt->fetch();
        if (!$item) throw new NotFoundException('Artículo no encontrado');
        $available = $this->getAvailability((int)$data['item_id'], $data['start_date'], $data['end_date'], (int)$item['total_stock']);
        if ($available < (int)$data['quantity']) throw new BusinessException("Solo hay $available unidades disponibles");
        $cart = $this->getOrCreateCart($userId);
        $this->db->prepare('INSERT INTO cart_items (cart_id, rental_item_id, quantity, start_date, end_date, price_per_day) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)')
                 ->execute([$cart['id'], $data['item_id'], $data['quantity'], $data['start_date'], $data['end_date'], $item['price_per_day']]);
        $this->index();
    }

    public function updateItem(int $cartItemId): void
    {
        $userId = JWT::fromRequest()['sub'];
        $data   = (new Validator())->validate(Request::body(), ['quantity' => 'required|numeric']);
        $stmt   = $this->db->prepare('SELECT ci.id, ci.rental_item_id, ci.start_date, ci.end_date, ri.total_stock FROM cart_items ci JOIN carts c ON ci.cart_id = c.id JOIN rental_items ri ON ci.rental_item_id = ri.id WHERE ci.id = ? AND c.user_id = ? AND c.status = "ACTIVE"');
        $stmt->execute([$cartItemId, $userId]);
        $cartItem = $stmt->fetch();
        if (!$cartItem) throw new NotFoundException('Item no encontrado');
        $available = $this->getAvailability((int)$cartItem['rental_item_id'], $cartItem['start_date'], $cartItem['end_date'], (int)$cartItem['total_stock']);
        if ($available < (int)$data['quantity']) throw new BusinessException("Solo hay $available unidades disponibles");
        $this->db->prepare('UPDATE cart_items SET quantity = ? WHERE id = ?')->execute([$data['quantity'], $cartItemId]);
        $this->index();
    }

    public function removeItem(int $cartItemId): void
    {
        $userId = JWT::fromRequest()['sub'];
        $stmt   = $this->db->prepare('DELETE ci FROM cart_items ci JOIN carts c ON ci.cart_id = c.id WHERE ci.id = ? AND c.user_id = ? AND c.status = "ACTIVE"');
        $stmt->execute([$cartItemId, $userId]);
        if ($stmt->rowCount() === 0) throw new NotFoundException('Item no encontrado');
        $this->index();
    }

    private function getOrCreateCart(int $userId): array
    {
        $stmt = $this->db->prepare('SELECT id FROM carts WHERE user_id = ? AND status = "ACTIVE" LIMIT 1');
        $stmt->execute([$userId]);
        $cart = $stmt->fetch();
        if (!$cart) {
            $this->db->prepare('INSERT INTO carts (user_id) VALUES (?)')->execute([$userId]);
            $cart = ['id' => (int) $this->db->lastInsertId()];
        }
        return $cart;
    }

    private function getAvailability(int $itemId, string $start, string $end, int $totalStock): int
    {
        $stmt = $this->db->prepare("SELECT IFNULL(SUM(ri.quantity),0) FROM reservation_items ri JOIN reservations r ON ri.reservation_id = r.id WHERE ri.rental_item_id = ? AND r.status IN ('CONFIRMED','PENDING') AND (? BETWEEN ri.start_date AND ri.end_date OR ? BETWEEN ri.start_date AND ri.end_date OR ri.start_date BETWEEN ? AND ?)");
        $stmt->execute([$itemId, $start, $end, $start, $end]);
        return max(0, $totalStock - (int)$stmt->fetchColumn());
    }
}