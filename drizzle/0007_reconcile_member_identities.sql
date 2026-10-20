INSERT INTO `members` (`id`, `owner_id`, `full_name`, `birth_date`, `phone`, `neighborhood`, `role`, `baptism_status`, `notes`, `created_at`)
SELECT 'manual-gustavo-henrique', COALESCE((SELECT `owner_id` FROM `members` LIMIT 1), 'importacao-jovens-2026-10-16'), 'Gustavo Henrique', '1900-01-01', 'Não informado', 'Não informado', 'Membro', 'sem_registro', 'Data de nascimento, telefone, bairro e situação de batismo pendentes.', 1792447200001
WHERE NOT EXISTS (SELECT 1 FROM `members` WHERE lower(`full_name`) = lower('Gustavo Henrique'));
--> statement-breakpoint
INSERT INTO `members` (`id`, `owner_id`, `full_name`, `birth_date`, `phone`, `neighborhood`, `role`, `baptism_status`, `notes`, `created_at`)
SELECT 'manual-victor', COALESCE((SELECT `owner_id` FROM `members` LIMIT 1), 'importacao-jovens-2026-10-16'), 'Victor', '1900-01-01', 'Não informado', 'Não informado', 'Líder', 'sem_registro', 'Data de nascimento, telefone, bairro e situação de batismo pendentes.', 1792447200002
WHERE NOT EXISTS (SELECT 1 FROM `members` WHERE lower(`full_name`) = lower('Victor'));
--> statement-breakpoint
INSERT INTO `members` (`id`, `owner_id`, `full_name`, `birth_date`, `phone`, `neighborhood`, `role`, `baptism_status`, `notes`, `created_at`)
SELECT 'manual-douglas', COALESCE((SELECT `owner_id` FROM `members` LIMIT 1), 'importacao-jovens-2026-10-16'), 'Douglas', '1900-01-01', 'Não informado', 'Não informado', 'Membro', 'sem_registro', 'Novo membro. Data de nascimento, telefone, bairro e situação de batismo pendentes.', 1792447200003
WHERE NOT EXISTS (SELECT 1 FROM `members` WHERE lower(`full_name`) = lower('Douglas'));
--> statement-breakpoint
INSERT INTO `members` (`id`, `owner_id`, `full_name`, `birth_date`, `phone`, `neighborhood`, `role`, `baptism_status`, `notes`, `created_at`)
SELECT 'manual-ygor', COALESCE((SELECT `owner_id` FROM `members` LIMIT 1), 'importacao-jovens-2026-10-16'), 'Ygor', '1900-01-01', 'Não informado', 'Não informado', 'Membro', 'sem_registro', 'Data de nascimento, telefone, bairro e situação de batismo pendentes.', 1792447200004
WHERE NOT EXISTS (SELECT 1 FROM `members` WHERE lower(`full_name`) = lower('Ygor'));
--> statement-breakpoint
INSERT INTO `members` (`id`, `owner_id`, `full_name`, `birth_date`, `phone`, `neighborhood`, `role`, `baptism_status`, `notes`, `created_at`)
SELECT 'manual-yasmin-gabrielly', COALESCE((SELECT `owner_id` FROM `members` LIMIT 1), 'importacao-jovens-2026-10-16'), 'Yasmin Gabrielly', '1900-01-01', 'Não informado', 'Não informado', 'Regente', 'sem_registro', 'Data de nascimento, telefone, bairro e situação de batismo pendentes.', 1792447200005
WHERE NOT EXISTS (SELECT 1 FROM `members` WHERE lower(`full_name`) = lower('Yasmin Gabrielly'));
--> statement-breakpoint
UPDATE `members` SET `role` = 'Líder' WHERE lower(`full_name`) = lower('Victor');
--> statement-breakpoint
UPDATE `members` SET `role` = 'Regente' WHERE lower(`full_name`) = lower('Yasmin Gabrielly');
