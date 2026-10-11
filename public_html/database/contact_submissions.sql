CREATE TABLE IF NOT EXISTS contact_submissions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id CHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NULL,
  scope VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  source_page VARCHAR(255) NOT NULL DEFAULT '/',
  status VARCHAR(32) NOT NULL DEFAULT 'new',
  ip_hash CHAR(64) NOT NULL,
  user_agent VARCHAR(500) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notified_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_contact_public_id (public_id),
  KEY idx_contact_created_at (created_at),
  KEY idx_contact_status_created (status, created_at),
  KEY idx_contact_rate_limit (ip_hash, created_at)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
