import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import jwt from 'jsonwebtoken'
import { test } from 'node:test'
import { app } from '../src/app.js'
import { pool } from '../src/config/database.js'
import { env } from '../src/config/env.js'

test('sports, teams, and matches APIs enforce validation and admin access', async () => {
  const suffix = randomUUID()
  const adminEmail = `management-admin-${suffix}@example.test`
  const userEmail = `management-user-${suffix}@example.test`
  const sportSlug = `management-${suffix}`
  const otherSportSlug = `management-other-${suffix}`
  let adminId
  let userId

  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const baseUrl = `http://127.0.0.1:${server.address().port}`

  const request = async (path, { method = 'GET', body, token } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
    return {
      response,
      data: response.status === 204 ? null : await response.json(),
    }
  }

  const makeToken = (id) =>
    jwt.sign({}, env.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '5m',
      subject: String(id),
    })

  try {
    const [adminResult] = await pool.execute(
      `INSERT INTO users (email, password_hash, display_name, role, virtual_credits)
       VALUES (?, 'test-only-not-a-password-hash', 'Management Test Admin', 'admin', 0.00)`,
      [adminEmail],
    )
    adminId = adminResult.insertId
    const [userResult] = await pool.execute(
      `INSERT INTO users (email, password_hash, display_name, role, virtual_credits)
       VALUES (?, 'test-only-not-a-password-hash', 'Management Test User', 'user', 0.00)`,
      [userEmail],
    )
    userId = userResult.insertId
    const adminToken = makeToken(adminId)
    const userToken = makeToken(userId)

    const publicSports = await request('/api/sports?page=1&limit=2')
    assert.equal(publicSports.response.status, 200)
    assert.equal(publicSports.data.items.length, 2)
    assert.equal(publicSports.data.pagination.limit, 2)
    assert.equal((await request('/api/sports/0')).response.status, 400)
    assert.equal((await request('/api/sports/999999999')).response.status, 404)

    const unauthenticatedCreate = await request('/api/admin/sports', {
      method: 'POST',
      body: { name: `Management ${suffix}`, slug: sportSlug },
    })
    assert.equal(unauthenticatedCreate.response.status, 401)
    const userCreate = await request('/api/admin/sports', {
      method: 'POST',
      token: userToken,
      body: { name: `Management ${suffix}`, slug: sportSlug },
    })
    assert.equal(userCreate.response.status, 403)

    const createdSport = await request('/api/admin/sports', {
      method: 'POST',
      token: adminToken,
      body: {
        name: `Management ${suffix}`,
        slug: sportSlug,
        description: 'Integration test sport',
      },
    })
    assert.equal(createdSport.response.status, 201)
    const sportId = createdSport.data.sport.id
    assert.equal(createdSport.data.sport.slug, sportSlug)

    const createdOtherSport = await request('/api/admin/sports', {
      method: 'POST',
      token: adminToken,
      body: { name: `Management Other ${suffix}`, slug: otherSportSlug },
    })
    assert.equal(createdOtherSport.response.status, 201)
    const otherSportId = createdOtherSport.data.sport.id

    const updatedSport = await request(`/api/admin/sports/${sportId}`, {
      method: 'PUT',
      token: adminToken,
      body: { description: 'Updated integration test sport' },
    })
    assert.equal(updatedSport.response.status, 200)
    assert.equal(updatedSport.data.sport.description, 'Updated integration test sport')
    assert.equal((await request(`/api/sports/${sportId}`)).data.sport.teamCount, 0)

    const sportDeleteConflict = await request(`/api/admin/sports/${sportId}`, {
      method: 'DELETE',
      token: adminToken,
    })
    assert.equal(sportDeleteConflict.response.status, 204)

    const createdSportAgain = await request('/api/admin/sports', {
      method: 'POST',
      token: adminToken,
      body: {
        name: `Management ${suffix}`,
        slug: sportSlug,
        description: 'Integration test sport',
      },
    })
    assert.equal(createdSportAgain.response.status, 201)
    const recreatedSportId = createdSportAgain.data.sport.id

    const createTeam = (sport, name, shortName) =>
      request('/api/admin/teams', {
        method: 'POST',
        token: adminToken,
        body: { sportId: sport, name, shortName },
      })
    const homeTeam = await createTeam(
      recreatedSportId,
      `Home ${suffix}`,
      `H${suffix.slice(0, 7)}`,
    )
    const awayTeam = await createTeam(
      recreatedSportId,
      `Away ${suffix}`,
      `A${suffix.slice(0, 7)}`,
    )
    const otherTeam = await createTeam(
      otherSportId,
      `Other ${suffix}`,
      `O${suffix.slice(0, 7)}`,
    )
    assert.equal(homeTeam.response.status, 201)
    assert.equal(awayTeam.response.status, 201)
    assert.equal(otherTeam.response.status, 201)
    const homeTeamId = homeTeam.data.team.id
    const awayTeamId = awayTeam.data.team.id
    const otherTeamId = otherTeam.data.team.id

    const teamList = await request(`/api/teams?sportId=${recreatedSportId}&limit=10`)
    assert.equal(teamList.response.status, 200)
    assert.equal(teamList.data.items.length, 2)
    assert.equal((await request(`/api/teams/${homeTeamId}`)).data.team.sportId, recreatedSportId)

    const updatedTeam = await request(`/api/admin/teams/${homeTeamId}`, {
      method: 'PUT',
      token: adminToken,
      body: { country: 'Test Country' },
    })
    assert.equal(updatedTeam.response.status, 200)
    assert.equal(updatedTeam.data.team.country, 'Test Country')

    const invalidMatch = await request('/api/admin/matches', {
      method: 'POST',
      token: adminToken,
      body: {
        sportId: recreatedSportId,
        homeTeamId,
        awayTeamId: otherTeamId,
        scheduledAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      },
    })
    assert.equal(invalidMatch.response.status, 422)

    const selfMatch = await request('/api/admin/matches', {
      method: 'POST',
      token: adminToken,
      body: {
        sportId: recreatedSportId,
        homeTeamId,
        awayTeamId: homeTeamId,
        scheduledAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      },
    })
    assert.equal(selfMatch.response.status, 400)

    const pastMatch = await request('/api/admin/matches', {
      method: 'POST',
      token: adminToken,
      body: {
        sportId: recreatedSportId,
        homeTeamId,
        awayTeamId,
        scheduledAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      },
    })
    assert.equal(pastMatch.response.status, 400)

    const scheduledAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
    const createdMatch = await request('/api/admin/matches', {
      method: 'POST',
      token: adminToken,
      body: {
        sportId: recreatedSportId,
        homeTeamId,
        awayTeamId,
        scheduledAt,
        venue: 'Test Arena',
      },
    })
    assert.equal(createdMatch.response.status, 201)
    const matchId = createdMatch.data.match.id
    assert.equal(createdMatch.data.match.status, 'scheduled')

    const allMatches = await request(`/api/matches?sportId=${recreatedSportId}`)
    assert.equal(allMatches.response.status, 200)
    assert.equal(allMatches.data.items.length, 1)
    const upcoming = await request(`/api/matches/upcoming?sportId=${recreatedSportId}`)
    assert.equal(upcoming.response.status, 200)
    assert.equal(upcoming.data.items[0].id, matchId)
    assert.equal((await request(`/api/matches/${matchId}`)).data.match.homeTeamId, homeTeamId)

    const invalidTeamUpdate = await request(`/api/admin/matches/${matchId}`, {
      method: 'PUT',
      token: adminToken,
      body: { awayTeamId: otherTeamId },
    })
    assert.equal(invalidTeamUpdate.response.status, 422)

    const rescheduledAt = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString()
    const updatedMatch = await request(`/api/admin/matches/${matchId}`, {
      method: 'PUT',
      token: adminToken,
      body: { scheduledAt: rescheduledAt, venue: 'Updated Test Arena' },
    })
    assert.equal(updatedMatch.response.status, 200)
    assert.equal(updatedMatch.data.match.venue, 'Updated Test Arena')

    const invalidStatus = await request(`/api/admin/matches/${matchId}/status`, {
      method: 'PUT',
      token: adminToken,
      body: { status: 'invalid' },
    })
    assert.equal(invalidStatus.response.status, 400)

    const forbiddenStatus = await request(`/api/admin/matches/${matchId}/status`, {
      method: 'PUT',
      token: userToken,
      body: { status: 'live' },
    })
    assert.equal(forbiddenStatus.response.status, 403)

    const liveStatus = await request(`/api/admin/matches/${matchId}/status`, {
      method: 'PUT',
      token: adminToken,
      body: { status: 'live' },
    })
    assert.equal(liveStatus.response.status, 200)
    assert.equal(liveStatus.data.match.status, 'live')
    const completedStatus = await request(`/api/admin/matches/${matchId}/status`, {
      method: 'PUT',
      token: adminToken,
      body: { status: 'completed' },
    })
    assert.equal(completedStatus.response.status, 200)
    const completedMatches = await request(
      `/api/matches/completed?sportId=${recreatedSportId}`,
    )
    assert.equal(completedMatches.response.status, 200)
    assert.equal(completedMatches.data.items[0].id, matchId)

    const teamDeleteConflict = await request(`/api/admin/teams/${homeTeamId}`, {
      method: 'DELETE',
      token: adminToken,
    })
    assert.equal(teamDeleteConflict.response.status, 409)
    const sportDeleteWithTeams = await request(
      `/api/admin/sports/${recreatedSportId}`,
      { method: 'DELETE', token: adminToken },
    )
    assert.equal(sportDeleteWithTeams.response.status, 409)

    const safeTeamDelete = await request(`/api/admin/teams/${otherTeamId}`, {
      method: 'DELETE',
      token: adminToken,
    })
    assert.equal(safeTeamDelete.response.status, 204)
  } finally {
    try {
      if (adminId !== undefined) {
        const [matches] = await pool.execute(
          'SELECT id FROM matches WHERE created_by = ?',
          [adminId],
        )
        for (const match of matches) {
          await pool.execute('DELETE FROM results WHERE match_id = ?', [match.id])
          await pool.execute('DELETE FROM predictions WHERE match_id = ?', [match.id])
          await pool.execute('DELETE FROM matches WHERE id = ?', [match.id])
        }
      }

      const [sports] = await pool.execute(
        'SELECT id FROM sports WHERE slug IN (?, ?)',
        [sportSlug, otherSportSlug],
      )
      for (const sport of sports) {
        await pool.execute('DELETE FROM teams WHERE sport_id = ?', [sport.id])
        await pool.execute('DELETE FROM sports WHERE id = ?', [sport.id])
      }
      if (adminId !== undefined) {
        await pool.execute('DELETE FROM users WHERE id = ?', [adminId])
      }
      if (userId !== undefined) {
        await pool.execute('DELETE FROM users WHERE id = ?', [userId])
      }
    } finally {
      await Promise.all([
        new Promise((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()))
        }),
        pool.end(),
      ])
    }
  }
})
