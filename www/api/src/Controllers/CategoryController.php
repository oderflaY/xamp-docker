<?php
declare(strict_types=1);
namespace App\Controllers;

use App\Core\{Database, Response};

class CategoryController
{
    private \PDO $db;
    public function __construct() { $this->db = Database::connect(); }

    public function index(): void
    {
        $stmt = $this->db->query('SELECT id, name, description FROM categories ORDER BY name');
        Response::success($stmt->fetchAll());
    }
}