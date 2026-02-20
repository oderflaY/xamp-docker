<?php
declare(strict_types=1);
namespace App\Controllers;

use App\Core\{Database, JWT, Request, Response, Validator};
use App\Exceptions\{AuthException, ValidationException};

class AuthController
{
    private \PDO $db;
    public function __construct() { $this->db = Database::connect(); }

    public function register(): void
    {
        $data = (new Validator())->validate(Request::body(), [
            'name'     => 'required|max:100',
            'email'    => 'required|email|max:150',
            'password' => 'required|min:6',
            'phone'    => 'max:20',
        ]);

        $stmt = $this->db->prepare('SELECT id FROM users WHERE email = ?');
        $stmt->execute([$data['email']]);
        if ($stmt->fetch()) throw new ValidationException('Email ya registrado', ['email' => ['En uso']]);

        $stmt = $this->db->prepare('INSERT INTO users (role_id, name, email, password, phone) VALUES (2,?,?,?,?)');
        $stmt->execute([$data['name'], $data['email'], password_hash($data['password'], PASSWORD_BCRYPT), $data['phone'] ?? null]);

        $userId = (int) $this->db->lastInsertId();
        $token  = JWT::encode(['sub' => $userId, 'role' => 'USER']);
        Response::success(['token' => $token, 'user' => ['id' => $userId, 'name' => $data['name'], 'email' => $data['email'], 'role' => 'USER']], 'Registro exitoso', 201);
    }

    public function login(): void
    {
        $data = (new Validator())->validate(Request::body(), ['email' => 'required|email', 'password' => 'required']);
        $stmt = $this->db->prepare('SELECT u.id, u.name, u.email, u.password, r.name as role FROM users u JOIN roles r ON u.role_id = r.id WHERE u.email = ? AND u.is_active = 1');
        $stmt->execute([$data['email']]);
        $user = $stmt->fetch();
        if (!$user || !password_verify($data['password'], $user['password'])) throw new AuthException('Credenciales incorrectas');
        $token = JWT::encode(['sub' => $user['id'], 'role' => $user['role']]);
        unset($user['password']);
        Response::success(['token' => $token, 'user' => $user], 'Login exitoso');
    }

    public function me(): void
    {
        $payload = JWT::fromRequest();
        $stmt = $this->db->prepare('SELECT u.id, u.name, u.email, u.phone, r.name as role, u.created_at FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ? AND u.is_active = 1');
        $stmt->execute([$payload['sub']]);
        $user = $stmt->fetch();
        if (!$user) throw new AuthException('Usuario no encontrado');
        Response::success($user);
    }
}