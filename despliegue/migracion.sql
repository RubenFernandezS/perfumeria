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

-- 4. IVA de cada artículo vendido. Los precios ya lo incluyen: solo sirve para el desglose.
--    Se crea admitiendo nulos para rellenar una sola vez las ventas viejas, sin pisar tasas ya guardadas.
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns
               WHERE table_schema = DATABASE() AND table_name = 'concepto' AND column_name = 'iva') = 0,
              'ALTER TABLE concepto ADD iva decimal(3,2) NULL', 'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;
UPDATE concepto c LEFT JOIN perfume p ON p.id = c.idPerfume
SET c.iva = COALESCE(p.iva, 0)
WHERE c.iva IS NULL;
ALTER TABLE concepto MODIFY iva decimal(3,2) NOT NULL DEFAULT 0;

-- 5. Las fotos pasan de su alojamiento externo al servidor. Se compara en binario: las
--    mayúsculas y los acentos distinguen un archivo de otro.
UPDATE perfume p
JOIN (
  SELECT 'imagenes%2FAcqua-di-Gio-Giorgio-Armani.jpg' AS objeto, 'acqua-di-gio-giorgio-armani-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FEros%20Eau%20de%20Parfum%20Versace.png' AS objeto, 'eros-eau-de-parfum-versace-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FVoyage.jpeg' AS objeto, 'voyage-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FAcqua%20Di%20Gio%20Parfam.jpeg' AS objeto, 'acqua-di-gio-parfam-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2F212%20VIP%20Black.jpeg' AS objeto, '212-vip-black-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FClub%20de%20Nuit%20Intense%20Man.png' AS objeto, 'club-de-nuit-intense-man-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FHalloween%20Man%20X.png' AS objeto, 'halloween-man-x-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FL%27Imperatrice%203.png' AS objeto, 'limperatrice-3-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FS%C3%AC%20Passione%20Giorgio%20Armani.png' AS objeto, 'si-passione-giorgio-armani-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FLe%20Beau%20Le%20Parfum%20Jean%20Paul%20Gaultier.png' AS objeto, 'le-beau-le-parfum-jean-paul-gaultier-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FLa%20Belle%20Jean%20Paul%20Gaultier.png' AS objeto, 'la-belle-jean-paul-gaultier-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FEros%20Flame%20Versace.png' AS objeto, 'eros-flame-versace-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FToy%202%20Bubble%20Gum.png' AS objeto, 'toy-2-bubble-gum-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FTonkaColaMancera.jpg' AS objeto, 'tonkacolamancera-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FBade''e%20Al%20Oud%20Oud%20For%20Glory.webp' AS objeto, 'badee-al-oud-oud-for-glory-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2Fsallion53.jpg' AS objeto, 'sallion53-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FDevotion.webp' AS objeto, 'devotion-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FYara.jpeg' AS objeto, 'yara-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FLe%20Male%20Elixir.webp' AS objeto, 'le-male-elixir-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2F9%20pm.jpeg' AS objeto, '9-pm-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FVery%20Good%20Girl%20Glam.jpeg' AS objeto, 'very-good-girl-glam-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FCloud.jpeg' AS objeto, 'cloud-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FGood%20Girl%20L%C3%A9g%C3%A8re.jpeg' AS objeto, 'good-girl-legere-frasco.webp' AS archivo UNION ALL
  SELECT 'imagenes%2FStronger%20With%20You%20Intensely.jpeg' AS objeto, 'stronger-with-you-intensely-frasco.webp' AS archivo
) f ON LOCATE(CAST(CONCAT('/o/', f.objeto, '?') AS BINARY), CAST(p.rutaImagen AS BINARY)) > 0
SET p.rutaImagen = CONCAT('/perfumeria-fotos/', f.archivo)
WHERE p.rutaImagen LIKE 'https://firebasestorage.googleapis.com/%';

-- 6. Precio mal digitado. Solo se corrige ese valor: un cambio posterior no se pisa.
UPDATE perfume SET precioVenta = 27000 WHERE nombre = 'Halloween Man X' AND precioVenta = 422000;

-- 7. Familia olfativa, color y notas de cada perfume. Admiten nulo: los que ya existen quedan sin ellos.
SET @sql = IF((SELECT COUNT(*) FROM information_schema.columns
               WHERE table_schema = DATABASE() AND table_name = 'perfume' AND column_name = 'familia') = 0,
              'ALTER TABLE perfume ADD familia varchar(20) NULL, ADD color char(7) NULL, ADD notasSalida varchar(150) NULL, ADD notasFondo varchar(150) NULL',
              'DO 0');
PREPARE paso FROM @sql; EXECUTE paso; DEALLOCATE PREPARE paso;
