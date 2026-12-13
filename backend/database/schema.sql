-- Apply while connected to the existing sports_prediction_app database.
-- All balances and transaction amounts are virtual credits only.

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  virtual_credits DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_created_at (role, created_at),
  CONSTRAINT chk_users_virtual_credits_nonnegative CHECK (virtual_credits >= 0.00)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS sports (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(80) NOT NULL,
  description VARCHAR(500) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sports_name (name),
  UNIQUE KEY uq_sports_slug (slug),
  KEY idx_sports_active_name (is_active, name)
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS teams (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sport_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  short_name VARCHAR(24) NOT NULL,
  country VARCHAR(80) NULL,
  logo_url VARCHAR(2048) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_teams_sport_name (sport_id, name),
  UNIQUE KEY uq_teams_sport_short_name (sport_id, short_name),
  UNIQUE KEY uq_teams_sport_id_id (sport_id, id),
  KEY idx_teams_sport_active_name (sport_id, is_active, name),
  CONSTRAINT fk_teams_sport
    FOREIGN KEY (sport_id) REFERENCES sports (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS matches (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sport_id BIGINT UNSIGNED NOT NULL,
  home_team_id BIGINT UNSIGNED NOT NULL,
  away_team_id BIGINT UNSIGNED NOT NULL,
  scheduled_at DATETIME NOT NULL COMMENT 'Stored in UTC',
  status ENUM('scheduled', 'live', 'completed', 'postponed', 'cancelled')
    NOT NULL DEFAULT 'scheduled',
  venue VARCHAR(160) NULL,
  details TEXT NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_matches_id_home_team (id, home_team_id),
  UNIQUE KEY uq_matches_id_away_team (id, away_team_id),
  KEY idx_matches_sport_status_schedule (sport_id, status, scheduled_at),
  KEY idx_matches_status_schedule (status, scheduled_at),
  KEY idx_matches_home_team (home_team_id),
  KEY idx_matches_away_team (away_team_id),
  KEY idx_matches_created_by (created_by),
  CONSTRAINT chk_matches_distinct_teams CHECK (home_team_id <> away_team_id),
  CONSTRAINT fk_matches_sport
    FOREIGN KEY (sport_id) REFERENCES sports (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_matches_home_team
    FOREIGN KEY (sport_id, home_team_id) REFERENCES teams (sport_id, id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_matches_away_team
    FOREIGN KEY (sport_id, away_team_id) REFERENCES teams (sport_id, id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_matches_created_by
    FOREIGN KEY (created_by) REFERENCES users (id)
    ON UPDATE RESTRICT ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS predictions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  match_id BIGINT UNSIGNED NOT NULL,
  selected_team_id BIGINT UNSIGNED NOT NULL,
  credits_used DECIMAL(12, 2) NOT NULL,
  status ENUM('pending', 'won', 'lost', 'void') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_predictions_user_match (user_id, match_id),
  UNIQUE KEY uq_predictions_id_user (id, user_id),
  KEY idx_predictions_match_status (match_id, status),
  KEY idx_predictions_user_created_at (user_id, created_at),
  KEY idx_predictions_selected_team (selected_team_id),
  CONSTRAINT chk_predictions_credits_positive CHECK (credits_used > 0.00),
  CONSTRAINT fk_predictions_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_predictions_match
    FOREIGN KEY (match_id) REFERENCES matches (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_predictions_selected_team
    FOREIGN KEY (selected_team_id) REFERENCES teams (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS credit_transactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  prediction_id BIGINT UNSIGNED NULL,
  performed_by_user_id BIGINT UNSIGNED NULL,
  transaction_type ENUM(
    'initial_credit',
    'prediction_stake',
    'admin_adjustment',
    'prediction_refund',
    'prediction_payout'
  ) NOT NULL,
  direction ENUM('credit', 'debit') NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  balance_before DECIMAL(12, 2) NOT NULL,
  balance_after DECIMAL(12, 2) NOT NULL,
  reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_credit_transactions_prediction_type (prediction_id, transaction_type),
  KEY idx_credit_transactions_user_created_at (user_id, created_at),
  KEY idx_credit_transactions_performed_by (performed_by_user_id),
  CONSTRAINT chk_credit_transactions_amount_positive CHECK (amount > 0.00),
  CONSTRAINT chk_credit_transactions_balances_nonnegative
    CHECK (balance_before >= 0.00 AND balance_after >= 0.00),
  CONSTRAINT chk_credit_transactions_balance_delta CHECK (
    (direction = 'credit' AND balance_after = balance_before + amount)
    OR (direction = 'debit' AND balance_after = balance_before - amount)
  ),
  CONSTRAINT chk_credit_transactions_type_direction CHECK (
    (transaction_type IN ('initial_credit', 'prediction_refund', 'prediction_payout')
      AND direction = 'credit')
    OR (transaction_type = 'prediction_stake' AND direction = 'debit')
    OR transaction_type = 'admin_adjustment'
  ),
  CONSTRAINT chk_credit_transactions_prediction_link CHECK (
    (transaction_type IN ('prediction_stake', 'prediction_refund', 'prediction_payout')
      AND prediction_id IS NOT NULL)
    OR (transaction_type IN ('initial_credit', 'admin_adjustment') AND prediction_id IS NULL)
  ),
  CONSTRAINT fk_credit_transactions_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_credit_transactions_prediction_owner
    FOREIGN KEY (prediction_id, user_id) REFERENCES predictions (id, user_id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_credit_transactions_performed_by
    FOREIGN KEY (performed_by_user_id) REFERENCES users (id)
    ON UPDATE RESTRICT ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS results (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  match_id BIGINT UNSIGNED NOT NULL,
  winning_team_id BIGINT UNSIGNED NULL COMMENT 'NULL when the final score is a draw',
  home_score DECIMAL(8, 2) NOT NULL,
  away_score DECIMAL(8, 2) NOT NULL,
  recorded_by BIGINT UNSIGNED NULL,
  finalized_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_results_match (match_id),
  KEY idx_results_winning_team (winning_team_id),
  KEY idx_results_recorded_by (recorded_by),
  CONSTRAINT chk_results_scores_nonnegative
    CHECK (home_score >= 0.00 AND away_score >= 0.00),
  CONSTRAINT chk_results_winner_matches_scores CHECK (
    (home_score = away_score AND winning_team_id IS NULL)
    OR (home_score > away_score AND winning_team_id IS NOT NULL)
    OR (away_score > home_score AND winning_team_id IS NOT NULL)
  ),
  CONSTRAINT fk_results_match
    FOREIGN KEY (match_id) REFERENCES matches (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_results_winning_team
    FOREIGN KEY (winning_team_id) REFERENCES teams (id)
    ON UPDATE RESTRICT ON DELETE RESTRICT,
  CONSTRAINT fk_results_recorded_by
    FOREIGN KEY (recorded_by) REFERENCES users (id)
    ON UPDATE RESTRICT ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
