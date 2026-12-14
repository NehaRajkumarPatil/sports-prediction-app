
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

const columns = `
  id,
  name,
  slug,
  description,
  is_active AS isActive,
  created_at AS createdAt,
  updated_at AS updatedAt
`

export async function listSports(query) {
  const filters = []
  const values = []

  if (query.isActive !== undefined) {
    filters.push('is_active = ?')
    values.push(query.isActive)
  }

  const where = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : ''
  const { page, limit, offset } = getSafePagination(query)

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM sports ${where}`,
    values,
  )

  const [sports] = await pool.execute(
    `SELECT ${columns} FROM sports ${where}
     ORDER BY name ASC, id ASC LIMIT ${limit} OFFSET ${offset}`,
    values,
  )

  const total = Number(countRows[0].total)

  return {
    items: sports,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export async function getSport(id) {
  const [rows] = await pool.execute(
    `SELECT ${columns} FROM sports WHERE id = ? LIMIT 1`,
    [id],
  )

  const sport = rows[0]

  if (!sport) {
    throw new HttpError(404, 'Sport not found')
  }

  const [teamCounts] = await pool.execute(
    'SELECT COUNT(*) AS teamCount FROM teams WHERE sport_id = ?',
    [id],
  )

  return { ...sport, teamCount: Number(teamCounts[0].teamCount) }
}

export async function createSport(sport) {
  try {
    const [result] = await pool.execute(
      `INSERT INTO sports (name, slug, description, is_active)
       VALUES (?, ?, ?, ?)`,
      [sport.name, sport.slug, sport.description ?? null, sport.isActive],
    )

    return getSport(result.insertId)
  } catch (error) {
    throwDatabaseConstraintError(error, {
      duplicate: 'A sport with this name or slug already exists',
    })
  }
}

export async function updateSport(id, updates) {
  const current = await findSport(id)

  if (!current) {
    throw new HttpError(404, 'Sport not found')
  }

  const fields = []
  const values = []

  const columnsByField = {
    name: 'name',
    slug: 'slug',
    description: 'description',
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
      `UPDATE sports SET ${fields.join(', ')} WHERE id = ?`,
      values,
    )

    return getSport(id)
  } catch (error) {
    throwDatabaseConstraintError(error, {
      duplicate: 'A sport with this name or slug already exists',
    })
  }
}

export async function deleteSport(id) {
  try {
    const [result] = await pool.execute(
      'DELETE FROM sports WHERE id = ?',
      [id],
    )

    if (result.affectedRows === 0) {
      throw new HttpError(404, 'Sport not found')
    }
  } catch (error) {
    if (error instanceof HttpError) {
      throw error
    }

    throwDatabaseConstraintError(error, {
      referenced: 'Sport cannot be deleted while it has teams or matches',
    })
  }
}

async function findSport(id) {
  const [rows] = await pool.execute(
    `SELECT ${columns} FROM sports WHERE id = ? LIMIT 1`,
    [id],
  )

  return rows[0]
}
