UPDATE `members`
SET `baptism_status` = CASE
      WHEN lower(`full_name`) IN (lower('Douglas'), lower('Estela')) THEN 'nao_batizado'
      ELSE 'batizado'
    END,
    `notes` = trim(
      replace(
        replace(`notes`, 'Batismo, não tenho registro.', ''),
        'bairro e situação de batismo pendentes.',
        'bairro pendentes.'
      )
    );
