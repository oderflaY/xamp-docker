<?php
declare(strict_types=1);
namespace App\Controllers;

use App\Core\{Database, JWT, Request, Response, Validator};
use App\Exceptions\{AuthException, NotFoundException};

class ItemController
{
    private \PDO $db;
    public function __construct() { $this->db = Database::connect(); }

    public function index(): void
    {
        $category  = Request::query('category');
        $startDate = Request::query('start_date');
        $endDate   = Request::query('end_date');
        $page      = max(1, (int) Request::query('page', 1));
        $perPage   = 12;
        $offset    = ($page - 1) * $perPage;
        $where     = ['ri.is_active = 1'];
        $params    = [];

        if ($category) { $where[] = 'ri.category_id = ?'; $params[] = $category; }

        $whereSQL = implode(' AND ', $where);
        $availabilitySQL = $startDate && $endDate
            ? "(ri.total_stock - IFNULL((SELECT SUM(res_i.quantity) FROM reservation_items res_i JOIN reservations r ON res_i.reservation_id = r.id WHERE res_i.rental_item_id = ri.id AND r.status IN ('CONFIRMED','PENDING') AND (? BETWEEN res_i.start_date AND res_i.end_date OR ? BETWEEN res_i.start_date AND res_i.end_date OR res_i.start_date BETWEEN ? AND ?)), 0))"
            : 'ri.total_stock';

        $countStmt = $this->db->prepare("SELECT COUNT(*) FROM rental_items ri WHERE $whereSQL");
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $listParams = $startDate && $endDate
            ? array_merge([$startDate, $endDate, $startDate, $endDate], $params)
            : $params;
        $listParams[] = $perPage;
        $listParams[] = $offset;

        $stmt = $this->db->prepare(
            "SELECT ri.id, ri.name, ri.description, ri.total_stock, ri.price_per_day, ri.created_at,
                    c.id as category_id, c.name as category_name, $availabilitySQL AS available_stock
             FROM rental_items ri
             LEFT JOIN categories c ON ri.category_id = c.id
             WHERE $whereSQL ORDER BY ri.name LIMIT ? OFFSET ?"
        );
        $stmt->execute($listParams);
        Response::paginated($stmt->fetchAll(), $total, $page, $perPage);
    }

    public function show(int $id): void
    {
        $stmt = $this->db->prepare('SELECT ri.id, ri.name, ri.description, ri.total_stock, ri.price_per_day, ri.created_at, c.id as category_id, c.name as category_name FROM rental_items ri LEFT JOIN categories c ON ri.category_id = c.id WHERE ri.id = ? AND ri.is_active = 1');
        $stmt->execute([$id]);
        $item = $stmt->fetch();
        if (!$item) throw new NotFoundException('Artículo no encontrado');
        Response::success($item);
    }

    public function store(): void
    {
        $this->requireAdmin();
        $data = (new Validator())->validate(Request::body(), ['name' => 'required|max:150', 'price_per_day' => 'required|numeric', 'total_stock' => 'required|numeric']);
        $stmt = $this->db->prepare('INSERT INTO rental_items (category_id, name, description, total_stock, price_per_day) VALUES (?,?,?,?,?)');
        $stmt->execute([$data['category_id'] ?? null, $data['name'], $data['description'] ?? null, (int)$data['total_stock'], (float)$data['price_per_day']]);
        $this->show((int) $this->db->lastInsertId());
    }

    public function update(int $id): void
    {
        $this->requireAdmin();
        $data = Request::only(['name', 'description', 'price_per_day', 'total_stock', 'category_id', 'is_active']);
        if (empty($data)) throw new \App\Exceptions\ValidationException('Sin datos para actualizar');
        $sets = []; $params = [];
        foreach ($data as $k => $v) { $sets[] = "$k = ?"; $params[] = $v; }
        $params[] = $id;
        $this->db->prepare('UPDATE rental_items SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($params);
        $this->show($id);
    }

    public function destroy(int $id): void
    {
        $this->requireAdmin();
        $this->db->prepare('UPDATE rental_items SET is_active = 0 WHERE id = ?')->execute([$id]);
        Response::success(null, 'Artículo desactivado');
    }

    private function requireAdmin(): void
    {
        $payload = JWT::fromRequest();
        if ($payload['role'] !== 'ADMIN') throw new AuthException('Acceso denegado');
    }
}