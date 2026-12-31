-- Prepara la base para la API nueva. Se puede repetir.
-- Las contraseñas en texto plano se BORRAN: la API solo acepta contraseñas con hash.

-- 1. Un correo, un cliente. Si está repetido lo conserva la cuenta administradora o, si no hay, la de
--    cédula menor. Las demás no se borran: su correo queda como repetido-<cédula>@invalid.
UPDATE cliente c
JOIN (SELECT idcliente, ROW_NUMBER() OVER (PARTITION BY email ORDER BY rol = 'admin' DESC, idcliente) AS n
      FROM cliente) r ON r.idcliente = c.idcliente
SET c.email = CONCAT('repetido-', c.idcliente, '@invalid')
WHERE r.n > 1;
SET @sql = IF((SELECT COUNT(*) FROM information_schema.statistics
               WHERE table_schema = DATABASE() AND table_name = 'cliente' AND index_name = 'email_unico') = 0,
              'ALTER TABLE cliente ADD UNIQUE KEY email_unico (email)', 'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;

-- 2. El hash no cabe en varchar(50)
ALTER TABLE cliente MODIFY contrasenia varchar(255) NOT NULL;
UPDATE cliente SET contrasenia = '' WHERE contrasenia NOT LIKE 'AQAAAA%';

-- 3. Tabla que usa el catálogo paginado y que faltaba en edu-final.sql
CREATE TABLE IF NOT EXISTS imagenes (
  id int NOT NULL AUTO_INCREMENT,
  perfumeId int NOT NULL,
  ruta varchar(300) NOT NULL,
  estado varchar(10) NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (id),
  KEY perfumeId_idx (perfumeId),
  CONSTRAINT imagenes_perfume FOREIGN KEY (perfumeId) REFERENCES perfume (id)
) ENGINE=InnoDB;
