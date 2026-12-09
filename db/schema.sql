CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  senha_hash VARCHAR(100) NOT NULL,
  papel ENUM('solicitante', 'tecnico') NOT NULL DEFAULT 'solicitante',
  setor VARCHAR(80) NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categorias (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS chamados (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(160) NOT NULL,
  descricao TEXT NOT NULL,
  status ENUM('aberto', 'em_andamento', 'aguardando', 'resolvido', 'fechado') NOT NULL DEFAULT 'aberto',
  prioridade ENUM('baixa', 'media', 'alta', 'critica') NOT NULL DEFAULT 'media',
  categoria_id INT UNSIGNED NOT NULL,
  solicitante_id INT UNSIGNED NOT NULL,
  tecnico_id INT UNSIGNED NULL,
  criado_em DATETIME NOT NULL,
  atualizado_em DATETIME NOT NULL,
  prazo_em DATETIME NOT NULL,
  resolvido_em DATETIME NULL,
  CONSTRAINT fk_chamado_categoria FOREIGN KEY (categoria_id) REFERENCES categorias (id),
  CONSTRAINT fk_chamado_solicitante FOREIGN KEY (solicitante_id) REFERENCES usuarios (id),
  CONSTRAINT fk_chamado_tecnico FOREIGN KEY (tecnico_id) REFERENCES usuarios (id),
  INDEX idx_chamados_status (status, prioridade),
  INDEX idx_chamados_solicitante (solicitante_id),
  INDEX idx_chamados_tecnico (tecnico_id)
);

CREATE TABLE IF NOT EXISTS interacoes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chamado_id INT UNSIGNED NOT NULL,
  autor_id INT UNSIGNED NOT NULL,
  tipo ENUM('comentario', 'nota_interna', 'evento') NOT NULL,
  texto TEXT NOT NULL,
  criado_em DATETIME NOT NULL,
  CONSTRAINT fk_interacao_chamado FOREIGN KEY (chamado_id) REFERENCES chamados (id) ON DELETE CASCADE,
  CONSTRAINT fk_interacao_autor FOREIGN KEY (autor_id) REFERENCES usuarios (id),
  INDEX idx_interacoes_chamado (chamado_id, criado_em)
);
