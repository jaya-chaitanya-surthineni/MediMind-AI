-- MediMind AI - MySQL 8 schema (mirrors the JPA entities; Hibernate ddl-auto=update only adds what is missing).
-- Demo data is created by the backend on first start (SEED_DEMO=true); see database/README.md.
CREATE DATABASE IF NOT EXISTS medimind CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE medimind;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'PATIENT',
  ai_processing_consent BIT NOT NULL DEFAULT 0,
  consent_accepted_at DATETIME(6) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT uk_users_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS patient_profiles (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE,
  date_of_birth DATE NULL,
  sex VARCHAR(30) NULL,
  medical_history VARCHAR(4000) NULL,
  medications VARCHAR(4000) NULL,
  allergies VARCHAR(2000) NULL,
  emergency_contact_name VARCHAR(120) NULL,
  emergency_contact_phone VARCHAR(40) NULL,
  updated_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS medical_documents (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(200) NOT NULL,
  doc_type VARCHAR(30) NOT NULL,
  original_filename VARCHAR(200) NULL,
  stored_filename VARCHAR(100) NULL,
  content_type VARCHAR(100) NULL,
  size_bytes BIGINT NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL,
  status_message VARCHAR(300) NULL,
  report_date DATE NULL,
  page_count INT NULL,
  uploaded_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_docs_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_docs_user (user_id),
  INDEX idx_docs_user_date (user_id, report_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS extracted_medical_data (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  document_id BIGINT NOT NULL UNIQUE,
  raw_text LONGTEXT NOT NULL,
  extraction_method VARCHAR(30) NOT NULL,
  page_count INT NOT NULL DEFAULT 0,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_extracted_doc FOREIGN KEY (document_id) REFERENCES medical_documents(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS health_parameters (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  document_id BIGINT NOT NULL,
  name VARCHAR(120) NOT NULL,
  normalized_name VARCHAR(120) NOT NULL,
  value_numeric DOUBLE NOT NULL,
  unit VARCHAR(40) NULL,
  ref_low DOUBLE NULL,
  ref_high DOUBLE NULL,
  status VARCHAR(10) NOT NULL,
  page_number INT NOT NULL DEFAULT 0,
  source_line VARCHAR(500) NULL,
  measured_on DATE NOT NULL,
  CONSTRAINT fk_params_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_params_doc FOREIGN KEY (document_id) REFERENCES medical_documents(id),
  INDEX idx_params_user_name_date (user_id, normalized_name, measured_on),
  INDEX idx_params_document (document_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ai_summaries (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  document_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  summary_text LONGTEXT NOT NULL,
  terms_json LONGTEXT NULL,
  abnormal_json LONGTEXT NULL,
  uncertainty LONGTEXT NULL,
  source VARCHAR(20) NOT NULL,
  model VARCHAR(80) NULL,
  fallback_reason VARCHAR(250) NULL,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_summaries_doc FOREIGN KEY (document_id) REFERENCES medical_documents(id),
  CONSTRAINT fk_summaries_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_summaries_user (user_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chat_sessions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(200) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_sessions_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  session_id BIGINT NOT NULL,
  role VARCHAR(12) NOT NULL,
  content LONGTEXT NOT NULL,
  sources_json LONGTEXT NULL,
  simulated BIT NOT NULL DEFAULT 0,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_messages_session FOREIGN KEY (session_id) REFERENCES chat_sessions(id),
  INDEX idx_messages_session (session_id)
) ENGINE=InnoDB;

-- user_id intentionally has no FK so audit history survives independent of user rows (it is erased on account deletion by the app).
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NULL,
  action VARCHAR(60) NOT NULL,
  entity_type VARCHAR(60) NULL,
  entity_id BIGINT NULL,
  detail VARCHAR(300) NULL,
  created_at DATETIME(6) NOT NULL,
  INDEX idx_audit_user (user_id, created_at)
) ENGINE=InnoDB;
