-- Idempotent demo fixtures for Football, Cricket, and Basketball.
-- Existing sports, teams, schedules, results, balances, and transactions are not overwritten.
-- These fixtures are virtual simulation data, not live schedules or official scores.

START TRANSACTION;

INSERT IGNORE INTO sports (name, slug, description, is_active)
VALUES
  ('Football', 'football', 'Association football matches and teams.', TRUE),
  ('Basketball', 'basketball', 'Basketball matches and teams.', TRUE),
  ('Cricket', 'cricket', 'Cricket matches and teams.', TRUE);

INSERT IGNORE INTO teams (sport_id, name, short_name, country, is_active)
SELECT sports.id, sample.name, sample.short_name, sample.country, TRUE
FROM (
  SELECT 'football' AS sport_slug, 'Arsenal' AS name, 'ARS' AS short_name, 'England' AS country
  UNION ALL SELECT 'football', 'Manchester City', 'MCI', 'England'
  UNION ALL SELECT 'football', 'Liverpool', 'LIV', 'England'
  UNION ALL SELECT 'football', 'Chelsea', 'CHE', 'England'
  UNION ALL SELECT 'basketball', 'Los Angeles Lakers', 'LAL', 'United States'
  UNION ALL SELECT 'basketball', 'Golden State Warriors', 'GSW', 'United States'
  UNION ALL SELECT 'basketball', 'Boston Celtics', 'BOS', 'United States'
  UNION ALL SELECT 'cricket', 'Mumbai Indians', 'MI', 'India'
  UNION ALL SELECT 'cricket', 'Chennai Super Kings', 'CSK', 'India'
  UNION ALL SELECT 'cricket', 'Royal Challengers Bengaluru', 'RCB', 'India'
) AS sample
INNER JOIN sports ON sports.slug = sample.sport_slug;

INSERT INTO matches
  (sport_id, home_team_id, away_team_id, scheduled_at, status, venue, details, created_by)
SELECT
  sports.id,
  home_team.id,
  away_team.id,
  CASE
    WHEN fixture.match_status = 'scheduled'
      THEN DATE_ADD(UTC_TIMESTAMP(), INTERVAL fixture.day_offset DAY)
    ELSE DATE_SUB(UTC_TIMESTAMP(), INTERVAL fixture.day_offset DAY)
  END,
  fixture.match_status,
  fixture.venue,
  fixture.details,
  NULL
FROM (
  SELECT 'football' AS sport_slug, 'Arsenal' AS home_name, 'Manchester City' AS away_name,
    'scheduled' AS match_status, 2 AS day_offset, 'Emirates Stadium' AS venue,
    'Demo fixture key: football-upcoming-arsenal-manchester-city.' AS details
  UNION ALL SELECT 'football', 'Liverpool', 'Chelsea', 'scheduled', 4, 'Anfield',
    'Demo fixture key: football-upcoming-liverpool-chelsea.'
  UNION ALL SELECT 'football', 'Arsenal', 'Liverpool', 'completed', 7, 'Emirates Stadium',
    'Demo fixture key: football-completed-arsenal-liverpool.'
  UNION ALL SELECT 'football', 'Manchester City', 'Chelsea', 'completed', 9, 'Etihad Stadium',
    'Demo fixture key: football-completed-manchester-city-chelsea.'
  UNION ALL SELECT 'cricket', 'Mumbai Indians', 'Chennai Super Kings', 'scheduled', 2, 'Wankhede Stadium',
    'Demo fixture key: cricket-upcoming-mumbai-indians-chennai-super-kings.'
  UNION ALL SELECT 'cricket', 'Chennai Super Kings', 'Royal Challengers Bengaluru', 'scheduled', 5, 'M. A. Chidambaram Stadium',
    'Demo fixture key: cricket-upcoming-chennai-super-kings-royal-challengers-bengaluru.'
  UNION ALL SELECT 'cricket', 'Mumbai Indians', 'Royal Challengers Bengaluru', 'completed', 6, 'Wankhede Stadium',
    'Demo fixture key: cricket-completed-mumbai-indians-royal-challengers-bengaluru.'
  UNION ALL SELECT 'cricket', 'Chennai Super Kings', 'Mumbai Indians', 'completed', 8, 'M. A. Chidambaram Stadium',
    'Demo fixture key: cricket-completed-chennai-super-kings-mumbai-indians.'
  UNION ALL SELECT 'basketball', 'Los Angeles Lakers', 'Golden State Warriors', 'scheduled', 3, 'Crypto.com Arena',
    'Demo fixture key: basketball-upcoming-los-angeles-lakers-golden-state-warriors.'
  UNION ALL SELECT 'basketball', 'Boston Celtics', 'Los Angeles Lakers', 'scheduled', 6, 'TD Garden',
    'Demo fixture key: basketball-upcoming-boston-celtics-los-angeles-lakers.'
  UNION ALL SELECT 'basketball', 'Los Angeles Lakers', 'Boston Celtics', 'completed', 7, 'Crypto.com Arena',
    'Demo fixture key: basketball-completed-los-angeles-lakers-boston-celtics.'
  UNION ALL SELECT 'basketball', 'Golden State Warriors', 'Los Angeles Lakers', 'completed', 10, 'Chase Center',
    'Demo fixture key: basketball-completed-golden-state-warriors-los-angeles-lakers.'
) AS fixture
INNER JOIN sports ON sports.slug = fixture.sport_slug
INNER JOIN teams AS home_team
  ON home_team.sport_id = sports.id AND home_team.name = fixture.home_name
INNER JOIN teams AS away_team
  ON away_team.sport_id = sports.id AND away_team.name = fixture.away_name
WHERE NOT EXISTS (
  SELECT 1 FROM matches existing WHERE existing.details = fixture.details
);

INSERT INTO results (match_id, winning_team_id, home_score, away_score, recorded_by)
SELECT
  match_row.id,
  CASE
    WHEN fixture.home_score > fixture.away_score THEN match_row.home_team_id
    WHEN fixture.away_score > fixture.home_score THEN match_row.away_team_id
    ELSE NULL
  END,
  fixture.home_score,
  fixture.away_score,
  NULL
FROM (
  SELECT 'football-completed-arsenal-liverpool' AS demo_key, 2.00 AS home_score, 1.00 AS away_score
  UNION ALL SELECT 'football-completed-manchester-city-chelsea', 3.00, 1.00
  UNION ALL SELECT 'cricket-completed-mumbai-indians-royal-challengers-bengaluru', 185.00, 176.00
  UNION ALL SELECT 'cricket-completed-chennai-super-kings-mumbai-indians', 168.00, 171.00
  UNION ALL SELECT 'basketball-completed-los-angeles-lakers-boston-celtics', 112.00, 108.00
  UNION ALL SELECT 'basketball-completed-golden-state-warriors-los-angeles-lakers', 101.00, 96.00
) AS fixture
INNER JOIN matches AS match_row
  ON match_row.details = CONCAT('Demo fixture key: ', fixture.demo_key, '.')
WHERE match_row.status = 'completed'
  AND NOT EXISTS (
    SELECT 1 FROM results existing WHERE existing.match_id = match_row.id
  );

COMMIT;
