<?php
header('Content-Type: application/json; charset=utf-8');
require_once 'config.php';

$metodo = $_SERVER['REQUEST_METHOD'];

// =========================================================================
// ROTA GET: LISTAR E FILTRAR TAREFAS DO USUÁRIO LOGADO (RF02 e RF05)
// =========================================================================
if ($metodo === 'GET') {
    $uid_usuario = trim($_GET['uid_usuario'] ?? '');
    $status      = trim($_GET['status'] ?? 'todos');
    $prioridade  = trim($_GET['prioridade'] ?? 'todas');

    if (empty($uid_usuario) || strlen($uid_usuario) > 128) {
        http_response_code(401);
        echo json_encode(['sucesso' => false, 'erro' => 'Usuário não autenticado.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    try {
        // Monta a consulta base garantindo o isolamento pelo uid_usuario
        $sql = "SELECT id, titulo, descricao, prioridade, status, criado_em
                FROM tarefas
                WHERE uid_usuario = :uid_usuario";

        $params = [':uid_usuario' => $uid_usuario];

        // Se o usuário escolheu um status específico válido, adiciona na cláusula WHERE
        if (in_array($status, ['pendente', 'concluida'], true)) {
            $sql .= " AND status = :status";
            $params[':status'] = $status;
        }

        // Se o usuário escolheu uma prioridade específica válida, adiciona na cláusula WHERE
        if (in_array($prioridade, ['baixa', 'media', 'alta'], true)) {
            $sql .= " AND prioridade = :prioridade";
            $params[':prioridade'] = $prioridade;
        }

        $sql .= " ORDER BY criado_em DESC, id DESC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $tarefas = $stmt->fetchAll();

        echo json_encode([
            'sucesso' => true,
            'tarefas' => $tarefas
        ], JSON_UNESCAPED_UNICODE);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode([
            'sucesso' => false,
            'erro'    => 'Erro ao buscar as tarefas no banco de dados.'
        ], JSON_UNESCAPED_UNICODE);
    }
    exit;
}

// =========================================================================
// ROTA POST: CRIAR, EDITAR, ALTERAR STATUS E EXCLUIR TAREFAS (RF01 e RF03)
// =========================================================================
if ($metodo === 'POST') {
    $dados = json_decode(file_get_contents('php://input'), true);

    if (!is_array($dados)) {
        http_response_code(400);
        echo json_encode(['sucesso' => false, 'erro' => 'Formato de dados inválido.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $acao        = trim($dados['acao'] ?? 'criar');
    $uid_usuario = trim($dados['uid_usuario'] ?? '');

    if (empty($uid_usuario) || strlen($uid_usuario) > 128) {
        http_response_code(401);
        echo json_encode(['sucesso' => false, 'erro' => 'Usuário não autenticado.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    try {
        // -----------------------------------------------------------------
        // AÇÃO 1: CADASTRAR NOVA TAREFA
        // -----------------------------------------------------------------
        if ($acao === 'criar') {
            $titulo     = trim($dados['titulo'] ?? '');
            $descricao  = trim($dados['descricao'] ?? '');
            $prioridade = trim($dados['prioridade'] ?? 'media');

            if (empty($titulo)) {
                http_response_code(400);
                echo json_encode(['sucesso' => false, 'erro' => 'O título da tarefa é obrigatório.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            if (mb_strlen($titulo) > 150) {
                http_response_code(400);
                echo json_encode(['sucesso' => false, 'erro' => 'O título pode ter no máximo 150 caracteres.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            if (!in_array($prioridade, ['baixa', 'media', 'alta'], true)) {
                $prioridade = 'media';
            }

            $sql = "INSERT INTO tarefas (uid_usuario, titulo, descricao, prioridade)
                    VALUES (:uid_usuario, :titulo, :descricao, :prioridade)";

            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                ':uid_usuario' => $uid_usuario,
                ':titulo'      => $titulo,
                ':descricao'   => $descricao !== '' ? $descricao : null,
                ':prioridade'  => $prioridade
            ]);

            http_response_code(201);
            echo json_encode([
                'sucesso'  => true,
                'mensagem' => 'Tarefa cadastrada com sucesso!',
                'id'       => $pdo->lastInsertId()
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        // -----------------------------------------------------------------
        // AÇÃO 2: EDITAR TAREFA EXISTENTE
        // -----------------------------------------------------------------
        if ($acao === 'editar') {
            $id         = filter_var($dados['id'] ?? null, FILTER_VALIDATE_INT);
            $titulo     = trim($dados['titulo'] ?? '');
            $descricao  = trim($dados['descricao'] ?? '');
            $prioridade = trim($dados['prioridade'] ?? 'media');

            if (!$id || $id <= 0) {
                http_response_code(400);
                echo json_encode(['sucesso' => false, 'erro' => 'ID da tarefa inválido.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            if (empty($titulo)) {
                http_response_code(400);
                echo json_encode(['sucesso' => false, 'erro' => 'O título da tarefa é obrigatório.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            if (mb_strlen($titulo) > 150) {
                http_response_code(400);
                echo json_encode(['sucesso' => false, 'erro' => 'O título pode ter no máximo 150 caracteres.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            if (!in_array($prioridade, ['baixa', 'media', 'alta'], true)) {
                $prioridade = 'media';
            }

            $sql = "UPDATE tarefas
                    SET titulo = :titulo, descricao = :descricao, prioridade = :prioridade
                    WHERE id = :id AND uid_usuario = :uid_usuario";

            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                ':titulo'      => $titulo,
                ':descricao'   => $descricao !== '' ? $descricao : null,
                ':prioridade'  => $prioridade,
                ':id'          => $id,
                ':uid_usuario' => $uid_usuario
            ]);

            echo json_encode([
                'sucesso'  => true,
                'mensagem' => 'Tarefa atualizada com sucesso!'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        // -----------------------------------------------------------------
        // AÇÃO 3: MARCAR COMO CONCLUÍDA OU REABRIR
        // -----------------------------------------------------------------
        if ($acao === 'status') {
            $id     = filter_var($dados['id'] ?? null, FILTER_VALIDATE_INT);
            $status = trim($dados['status'] ?? '');

            if (!$id || $id <= 0) {
                http_response_code(400);
                echo json_encode(['sucesso' => false, 'erro' => 'ID da tarefa inválido.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            if (!in_array($status, ['pendente', 'concluida'], true)) {
                http_response_code(400);
                echo json_encode(['sucesso' => false, 'erro' => 'Status inválido.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            $sql = "UPDATE tarefas
                    SET status = :status
                    WHERE id = :id AND uid_usuario = :uid_usuario";

            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                ':status'      => $status,
                ':id'          => $id,
                ':uid_usuario' => $uid_usuario
            ]);

            echo json_encode([
                'sucesso'  => true,
                'mensagem' => 'Status da tarefa atualizado!'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        // -----------------------------------------------------------------
        // AÇÃO 4: EXCLUIR TAREFA
        // -----------------------------------------------------------------
        if ($acao === 'excluir') {
            $id = filter_var($dados['id'] ?? null, FILTER_VALIDATE_INT);

            if (!$id || $id <= 0) {
                http_response_code(400);
                echo json_encode(['sucesso' => false, 'erro' => 'ID da tarefa inválido.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            $sql = "DELETE FROM tarefas WHERE id = :id AND uid_usuario = :uid_usuario";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                ':id'          => $id,
                ':uid_usuario' => $uid_usuario
            ]);

            if ($stmt->rowCount() === 0) {
                http_response_code(404);
                echo json_encode(['sucesso' => false, 'erro' => 'Tarefa não encontrada.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            echo json_encode([
                'sucesso'  => true,
                'mensagem' => 'Tarefa excluída com sucesso!'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        http_response_code(400);
        echo json_encode(['sucesso' => false, 'erro' => 'Ação inválida.'], JSON_UNESCAPED_UNICODE);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode([
            'sucesso' => false,
            'erro'    => 'Erro ao processar operação no banco de dados.'
        ], JSON_UNESCAPED_UNICODE);
    }
    exit;
}

http_response_code(405);
echo json_encode(['sucesso' => false, 'erro' => 'Método HTTP não permitido.'], JSON_UNESCAPED_UNICODE);