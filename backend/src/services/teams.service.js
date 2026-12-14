
import { pool } from '../config/database.js'
import { HttpError } from '../utils/http-error.js'
import { throwDatabaseConstraintError } from '../utils/database-errors.js'

const columns = `
  t.id,
  t.sport_id AS sportId,
  s.name AS sportName,
  s.slug AS sportSlug,
  t.name,
  t.short_name AS shortName,
  t.country,
  t.logo_url AS logoUrl,
  t.is_active AS isActive,
  t.created_at AS createdAt,
  t.updated_at AS updatedAt
`

// Validate pagination values before using them in SQL.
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

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  }
}

export async function listTeams(query) {
  const { page, limit, offset } = getSafePagination(query)

  const filters = []
  const values = []

  if (query.sportId !== undefined) {
    filters.push('t.sport_id = ?')
    values.push(query.sportId)
  }

  if (query.isActive !== undefined) {
    filters.push('t.is_active = ?')
    values.push(query.isActive)
  }

  const where =
    filters.length > 0
      ? `WHERE ${filters.join(' AND ')}`
      : ''

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM teams t ${where}`,
    values,
  )

  const [teams] = await pool.execute(
    `SELECT ${columns} FROM teams t
     INNER JOIN sports s ON s.id = t.sport_id
     ${where}
     ORDER BY s.name ASC, t.name ASC, t.id ASC
     LIMIT ${limit} OFFSET ${offset}`,
    values,
  )

  const total = Number(countRows[0].total)

  return {
    items: teams,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export async function getTeam(id) {
  const [rows] = await pool.execute(
    `SELECT ${columns} FROM teams t
     INNER JOIN sports s ON s.id = t.sport_id
     WHERE t.id = ? LIMIT 1`,
    [id],
  )

  if (!rows[0]) {
    throw new HttpError(404, 'Team not found')
  }

  return rows[0]
}

export async function createTeam(team) {
  await ensureSportExists(team.sportId)

  try {
    const [result] = await pool.execute(
      `INSERT INTO teams
        (sport_id, name, short_name, country, logo_url, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        team.sportId,
        team.name,
        team.shortName,
        team.country ?? null,
        team.logoUrl ?? null,
        team.isActive,
      ],
    )

    return getTeam(result.insertId)
  } catch (error) {
    throwDatabaseConstraintError(error, {
      duplicate:
        'A team with this name or short name already exists for the sport',
    })
  }
}

export async function updateTeam(id, updates) {
  const current = await findTeamForUpdate(id)

  if (!current) {
    throw new HttpError(404, 'Team not found')
  }

  const sportId = updates.sportId ?? current.sportId

  if (updates.sportId !== undefined) {
    await ensureSportExists(sportId)
  }

  const fields = []
  const values = []

  const columnsByField = {
    sportId: 'sport_id',
    name: 'name',
    shortName: 'short_name',
    country: 'country',
    logoUrl: 'logo_url',
    isActive: 'is_active',
  }

  for (const [field, column] of Object.entries(columnsByField)) {
    if (updates[field] !== undefined) {
      fields.push(`${column} = ?`)
      values.push(updates[field])
    }
  }

  values.push(id)

  try {
    await pool.execute(
      `UPDATE teams SET ${fields.join(', ')} WHERE id = ?`,
      values,
    )

    return getTeam(id)
  } catch (error) {
    throwDatabaseConstraintError(error, {
      duplicate:
        'A team with this name or short name already exists for the sport',
      referenced:
        'Team sport cannot be changed while it is used in matches',
    })
  }
}

export async function deleteTeam(id) {
  try {
    const [result] = await pool.execute(
      'DELETE FROM teams WHERE id = ?',
      [id],
    )

    if (result.affectedRows === 0) {
      throw new HttpError(404, 'Team not found')
    }
  } catch (error) {
    if (error instanceof HttpError) {
      throw error
    }

    throwDatabaseConstraintError(error, {
      referenced:
        'Team cannot be deleted while it is used by a match, prediction, or result',
    })
  }
}

async function ensureSportExists(sportId) {
  const [rows] = await pool.execute(
    'SELECT id FROM sports WHERE id = ? LIMIT 1',
    [sportId],
  )

  if (rows.length === 0) {
    throw new HttpError(422, 'Sport does not exist')
  }
}

async function findTeamForUpdate(id) {
  const [rows] = await pool.execute(
    'SELECT id, sport_id AS sportId FROM teams WHERE id = ? LIMIT 1',
    [id],
  )

  return rows[0]
}
