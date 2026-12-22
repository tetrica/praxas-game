import test from 'node:test'
import assert from 'node:assert/strict'
import { newWorld, reset, pause, step } from '../src/game.js'

function tick(game, count = 1) {
  for (let i = 0; i < count; i++) step(game, 1 / 120)
}

test('Juliete, glass, double jump and pause', () => {
  const g = newWorld()
  reset(g)
  g.held.add('right')
  tick(g, 190)
  assert.ok(g.glasses)
  assert.ok(g.x < 10)
  g.pressed.add('dash')
  tick(g, 30)
  assert.ok(g.walls[0].broken)
  g.pressed.add('jump')
  tick(g, 35)
  const y = g.y
  g.pressed.add('jump')
  tick(g, 20)
  assert.ok(g.y > y && !g.air)
  pause(g)
  const x = g.x
  tick(g, 45)
  assert.equal(g.x, x)
  assert.equal(g.held.size, 0)
})

test('on-beat turbo recharges earlier, restart preserves the object bindings used by Three', () => {
  const g = newWorld(),
    wall = g.walls[0]
  reset(g, 1)
  g.pressed.add('dash')
  tick(g)
  const quick = g.cool
  assert.equal(g.points, 150)
  wall.broken = true
  reset(g, 1)
  assert.equal(g.walls[0], wall)
  assert.ok(!wall.broken)
  tick(g, 30)
  g.pressed.add('dash')
  tick(g)
  assert.ok(g.cool > quick)
})

test('playthrough using only controls, from Paulista to the third goal and moustache', () => {
  const g = newWorld(),
    hooks = new Set(),
    stages = new Set()
  reset(g)
  let surfed = false
  for (let i = 0; i < 9000 && g.mode === 'play'; i++) {
    stages.add(g.stage)
    if (g.rail) surfed = true
    if (g.glasses && !g.cool && g.walls.some((b) => !b.broken && b.x > g.x && b.x - g.x < 1.25))
      g.pressed.add('dash')
    if (g.latch && g.pull === 1) {
      hooks.add(g.latch)
      g.pressed.add('jump')
    }
    if (g.grounded && [18, 66, 74, 258, 267].some((x) => g.x >= x && g.x < x + 0.5)) {
      g.pressed.add('jump')
      g.held.add('jump')
    }
    if (!g.grounded && g.air && g.vy < 0 && g.y < 1 && g.x < 304) g.pressed.add('jump')
    if (g.enemies.some((b) => !b.dead && b.x - g.x > 0 && b.x - g.x < 2.8) && !g.cool && g.dash <= 0)
      g.pressed.add('dash')
    if (g.boss.mode === 'battle' && g.boss.hp) {
      g.held.delete('right')
      if (g.x > 315) g.held.add('left')
      else g.held.delete('left')
      for (const ball of g.shots) {
        if (!ball.back && ball.x > g.x && ball.x < g.x + (ball.pink ? 2 : 3))
          g.pressed.add(ball.pink ? 'dash' : 'jump')
      }
    } else g.held.add('right')
    tick(g)
  }
  assert.equal(stages.size, 3)
  assert.equal(hooks.size, 4)
  assert.ok(surfed)
  assert.equal(g.boss.hp, 0)
  assert.equal(g.mode, 'won')
  assert.ok(g.best >= g.points)
})
