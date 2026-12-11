CREATE TABLE IF NOT EXISTS portfolio_inquiry_details (
  public_id CHAR(36) PRIMARY KEY,
  project_id VARCHAR(100) NOT NULL DEFAULT '',
  requirements TEXT NOT NULL,
  timeline VARCHAR(64) NOT NULL DEFAULT '',
  budget VARCHAR(64) NOT NULL DEFAULT '',
  notes TEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS portfolio_testimonials (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  project_id VARCHAR(100) NOT NULL,
  quote TEXT NOT NULL,
  attribution VARCHAR(190) NOT NULL,
  evidence_note VARCHAR(500) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  permission_recorded TINYINT NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY testimonial_public (status, permission_recorded)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
