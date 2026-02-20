<?php
declare(strict_types=1);
namespace App\Core;

use App\Exceptions\ValidationException;

class Validator
{
    private array $errors = [];

    public function validate(array $data, array $rules): array
    {
        $this->errors = [];
        foreach ($rules as $field => $ruleSet) {
            $value = $data[$field] ?? null;
            foreach (explode('|', $ruleSet) as $rule) {
                [$ruleName, $param] = array_pad(explode(':', $rule, 2), 2, null);
                match($ruleName) {
                    'required' => $this->required($field, $value),
                    'email'    => $this->email($field, $value),
                    'min'      => $this->min($field, $value, (int)$param),
                    'max'      => $this->max($field, $value, (int)$param),
                    'numeric'  => $this->numeric($field, $value),
                    'date'     => $this->date($field, $value),
                    'in'       => $this->inList($field, $value, explode(',', $param ?? '')),
                    default    => null
                };
            }
        }
        if (!empty($this->errors)) throw new ValidationException('Error de validación', $this->errors);
        return $data;
    }

    private function required(string $f, mixed $v): void { if ($v === null || $v === '') $this->errors[$f][] = "El campo $f es requerido"; }
    private function email(string $f, mixed $v): void { if ($v && !filter_var($v, FILTER_VALIDATE_EMAIL)) $this->errors[$f][] = "Email inválido"; }
    private function min(string $f, mixed $v, int $min): void { if ($v !== null && strlen((string)$v) < $min) $this->errors[$f][] = "Mínimo $min caracteres"; }
    private function max(string $f, mixed $v, int $max): void { if ($v !== null && strlen((string)$v) > $max) $this->errors[$f][] = "Máximo $max caracteres"; }
    private function numeric(string $f, mixed $v): void { if ($v !== null && !is_numeric($v)) $this->errors[$f][] = "Debe ser numérico"; }
    private function date(string $f, mixed $v): void { if ($v && !\DateTime::createFromFormat('Y-m-d', $v)) $this->errors[$f][] = "Formato YYYY-MM-DD"; }
    private function inList(string $f, mixed $v, array $list): void { if ($v !== null && !in_array($v, $list, true)) $this->errors[$f][] = "Debe ser: " . implode(', ', $list); }
}