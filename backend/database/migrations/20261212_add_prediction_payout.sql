-- Apply once to an existing sports_prediction_app database.
-- Adds a distinct virtual-credit payout ledger type; no tables or columns change.

ALTER TABLE credit_transactions
  DROP CHECK chk_credit_transactions_type_direction;

ALTER TABLE credit_transactions
  DROP CHECK chk_credit_transactions_prediction_link;

ALTER TABLE credit_transactions
  MODIFY COLUMN transaction_type ENUM(
    'initial_credit',
    'prediction_stake',
    'admin_adjustment',
    'prediction_refund',
    'prediction_payout'
  ) NOT NULL,
  ADD CONSTRAINT chk_credit_transactions_type_direction CHECK (
    (transaction_type IN ('initial_credit', 'prediction_refund', 'prediction_payout')
      AND direction = 'credit')
    OR (transaction_type = 'prediction_stake' AND direction = 'debit')
    OR transaction_type = 'admin_adjustment'
  ),
  ADD CONSTRAINT chk_credit_transactions_prediction_link CHECK (
    (transaction_type IN ('prediction_stake', 'prediction_refund', 'prediction_payout')
      AND prediction_id IS NOT NULL)
    OR (transaction_type IN ('initial_credit', 'admin_adjustment') AND prediction_id IS NULL)
  );
