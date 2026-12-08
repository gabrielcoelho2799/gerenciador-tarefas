# Gerenciador de Tarefas (Firebase Auth + PHP/PDO + MySQL)

Aplicação web desenvolvida como trabalho final de Desenvolvimento Web, integrando dois bancos de dados distintos com comunicação assíncrona via AJAX (`fetch`).

## Acesso Online
- **Site publicado:** https://gerenciador-tarefas.infinityfreeapp.com/

## Arquitetura e Tecnologias
- **Interface (Front-end):** HTML5, CSS3 puro (com suporte a modo claro/escuro e layout responsivo) e JavaScript ES6+.
- **Banco 1 — Firebase Authentication:** Executado diretamente no cliente via SDK modular JavaScript para cadastro, login, logout e geração do identificador único (`uid`) de cada usuário.
- **Back-end:** PHP 8+ estruturado como API RESTful retornando respostas em JSON.
- **Banco 2 — MySQL (via PDO):** Acessado exclusivamente pelo PHP utilizando *prepared statements* para armazenar e filtrar as tarefas vinculadas ao `uid` do usuário autenticado.

## Requisitos Funcionais Implementados
- **RF01:** Cadastro de novas tarefas (título, descrição e prioridade).
- **RF02:** Listagem isolada das tarefas do usuário logado.
- **RF03:** Edição, alteração de status (concluída/pendente) e exclusão de tarefas.
- **RF04:** Cadastro e login de usuários via Firebase Authentication.
- **RF05:** Filtragem dinâmica por status e prioridade sem recarregamento de página.

## Como executar localmente
1. Importe o arquivo `database.sql` no phpMyAdmin (XAMPP).
2. Copie `api/config.example.php` para `api/config.php` e ajuste as credenciais do MySQL.
3. Inicie o Apache e o MySQL no XAMPP e acesse `http://localhost/gerenciador-tarefas/`.