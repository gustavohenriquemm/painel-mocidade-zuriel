UPDATE `members`
SET `role` = 'Regente'
WHERE lower(`full_name`) IN (
  lower('Renata Matheus'),
  lower('Yasmin Gabrielly'),
  lower('Beatriz Dantas')
);
--> statement-breakpoint
UPDATE `members`
SET `role` = 'Líder'
WHERE lower(`full_name`) IN (
  lower('Mayara'),
  lower('Michele'),
  lower('Victor'),
  lower('Matheus')
);
--> statement-breakpoint
UPDATE `members`
SET `baptism_status` = 'batizado',
    `notes` = CASE
      WHEN `notes` = 'Data de nascimento, telefone, bairro e situação de batismo pendentes.'
        THEN 'Data de nascimento, telefone e bairro pendentes.'
      ELSE trim(replace(`notes`, 'Batismo, não tenho registro.', ''))
    END
WHERE lower(`full_name`) IN (
  lower('Yasmin Gabrielly'),
  lower('Ygor'),
  lower('Victor'),
  lower('Gustavo Henrique'),
  lower('Thais'),
  lower('Adrieli')
);
