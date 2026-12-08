<?php
// Arquivo de exemplo de configuração do banco de dados.
// Renomeie para config.php e preencha com suas credenciais reais.

$host     = 'localhost';
$dbname   = 'gerenciador_tarefas';
$username = 'root';
$password = '';
$charset  = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$dbname;charset=$charset";

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
    $pdo = new PDO($dsn, $username, $password, $options);
} catch (PDOException $e) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'sucesso' => false,
        'erro'    => 'Falha ao conectar com o banco de dados.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}