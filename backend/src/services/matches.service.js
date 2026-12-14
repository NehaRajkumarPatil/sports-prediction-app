
import { pool } from '../config/database.js'
import { HttpError } from '../utils/http-error.js'
import { throwDatabaseConstraintError } from '../utils/database-errors.js'

function getSafePagination(query) {
  const parsedPage = Number(query.page)
  const parsedLimit = Number(query.limit)

  const page =
    Number.isSafeInteger(parsedPage) && parsedPage > 0
      ? parsedPage
      : 1

  const limit =
    Number.isSafeInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 100)
      : 10

  return { page, limit, offset: (page - 1) * limit }
}

const matchColumns = `
  m.id,
  m.sport_id AS sportId,
  s.name AS sportName,
  s.slug AS sportSlug,
  m.home_team_id AS homeTeamId,
  home.name AS homeTeamName,
  home.short_name AS homeTeamShortName,
  m.away_team_id AS awayTeamId,
  away.name AS awayTeamName,
  away.short_name AS awayTeamShortName,
  DATE_FORMAT(m.scheduled_at, '%Y-%m-%dT%H:%i:%sZ') AS scheduledAt,
  m.status,
  m.venue,
  m.details,
  m.created_by AS createdBy,
  m.created_at AS createdAt,
  m.updated_at AS updatedAt,
  result.home_score AS homeScore,
  result.away_score AS awayScore,
  result.winning_team_id AS winningTeamId
`

export async function listMatches(query, mode = 'all') {
  const filters = []
  const values = []

  if (mode === 'upcoming') {
    filters.push("m.status = 'scheduled'", 'm.scheduled_at >= UTC_TIMESTAMP()')
  } else if (mode === 'completed') {
    filters.push("m.status = 'completed'")
  }

  if (query.sportId !== undefined) {
    filters.push('m.sport_id = ?')
    values.push(query.sportId)
  }

  if (mode === 'all' && query.status !== undefined) {
    filters.push('m.status = ?')
    values.push(query.status)
  }

  const where = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : ''
  const { page, limit, offset } = getSafePagination(query)

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM matches m ${where}`,
    values,
  )

  const [matches] = await pool.execute(
    `SELECT ${matchColumns}
     FROM matches m
     INNER JOIN sports s ON s.id = m.sport_id
     INNER JOIN teams home ON home.id = m.home_team_id
     INNER JOIN teams away ON away.id = m.away_team_id
     LEFT JOIN results result ON result.match_id = m.id
     ${where}
     ORDER BY m.scheduled_at ${mode === 'upcoming' ? 'ASC' : 'DESC'}, m.id DESC
     LIMIT ${limit} OFFSET ${offset}`,
    values,
  )

  const total = Number(countRows[0].total)

  return {
    items: matches,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export async function getMatch(id) {
  const [rows] = await pool.execute(
    `SELECT ${matchColumns}
     FROM matches m
     INNER JOIN sports s ON s.id = m.sport_id
     INNER JOIN teams home ON home.id = m.home_team_id
     INNER JOIN teams away ON away.id = m.away_team_id
     LEFT JOIN results result ON result.match_id = m.id
     WHERE m.id = ? LIMIT 1`,
    [id],
  )

  if (!rows[0]) {
    throw new HttpError(404, 'Match not found')
  }

  return rows[0]
}

export async function createMatch(match, adminId) {
  await validateParticipants(match.sportId, match.homeTeamId, match.awayTeamId)

  try {
    const [result] = await pool.execute(
      `INSERT INTO matches
        (sport_id, home_team_id, away_team_id, scheduled_at, venue, details, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        match.sportId,
        match.homeTeamId,
        match.awayTeamId,
        toMysqlUtc(match.scheduledAt),
        match.venue ?? null,
        match.details ?? null,
        adminId,
      ],
    )

    return getMatch(result.insertId)
  } catch (error) {
    throwDatabaseConstraintError(error, {
      missingReference: 'Sport or participating team does not exist',
    })
  }
}

export async function updateMatch(id, updates) {
  const current = await findMatchForUpdate(id)

  if (!current) {
    throw new HttpError(404, 'Match not found')
  }

  const sportId = String(updates.sportId ?? current.sportId)
  const homeTeamId = String(updates.homeTeamId ?? current.homeTeamId)
  const awayTeamId = String(updates.awayTeamId ?? current.awayTeamId)

  if (homeTeamId === awayTeamId) {
    throw new HttpError(422, 'A team cannot play against itself')
  }

  await validateParticipants(sportId, homeTeamId, awayTeamId)

  const fields = []
  const values = []

  const columnsByField = {
    sportId: ['sport_id', (value) => value],
    homeTeamId: ['home_team_id', (value) => value],
    awayTeamId: ['away_team_id', (value) => value],
    scheduledAt: ['scheduled_at', toMysqlUtc],
    venue: ['venue', (value) => value],
    details: ['details', (value) => value],
  }

  for (const [field, [column, convert]] of Object.entries(columnsByField)) {
    if (updates[field] !== undefined) {
      fields.push(`${column} = ?`)
      values.push(convert(updates[field]))
    }
  }

  values.push(id)

  try {
    await pool.execute(
      `UPDATE matches SET ${fields.join(', ')} WHERE id = ?`,
      values,
    )

    return getMatch(id)
  } catch (error) {
    throwDatabaseConstraintError(error, {
      missingReference: 'Sport or participating team does not exist',
    })
  }
}

export async function updateMatchStatus(id, status) {
  const current = await findMatchForUpdate(id)

  if (!current) {
    throw new HttpError(404, 'Match not found')
  }

  await pool.execute(
    'UPDATE matches SET status = ? WHERE id = ?',
    [status, id],
  )

  return getMatch(id)
}

async function findMatchForUpdate(id) {
  const [rows] = await pool.execute(
    `SELECT id, sport_id AS sportId, home_team_id AS homeTeamId,
            away_team_id AS awayTeamId
     FROM matches WHERE id = ? LIMIT 1`,
    [id],
  )

  return rows[0]
}

async function validateParticipants(sportId, homeTeamId, awayTeamId) {
  if (homeTeamId === awayTeamId) {
    throw new HttpError(422, 'A team cannot play against itself')
  }

  const [teams] = await pool.execute(
    'SELECT id FROM teams WHERE sport_id = ? AND id IN (?, ?)',
    [sportId, homeTeamId, awayTeamId],
  )

  if (teams.length !== 2) {
    throw new HttpError(422, 'Both teams must belong to the selected sport')
  }
}

function toMysqlUtc(value) {
  return new Date(value).toISOString().slice(0, 19).replace('T', ' ')
}
