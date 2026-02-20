<?php
declare(strict_types=1);
namespace App\Exceptions;

class AuthException extends \RuntimeException {}
class NotFoundException extends \RuntimeException {}
class BusinessException extends \RuntimeException {}

class ValidationException extends \RuntimeException
{
    private array $fields;
    public function __construct(string $message, array $fields = [])
    {
        parent::__construct($message);
        $this->fields = $fields;
    }
    public function getFields(): array { return $this->fields; }
}