import test from 'node:test'
import assert from 'node:assert/strict'

import {
  configuredTone,
  statusTone,
  visibilityTone,
  TONE_AMBER,
  TONE_CELADON,
  TONE_DANGER,
  TONE_SLATE
} from '../src/utils/statusTone.js'

test('settled statuses read as celadon', () => {
  for (const status of ['SUCCEEDED', 'CONFIRMED', 'PARSED', 'IMPORTED', 'USER_CONFIRMED', 'ACTIVE', 'APPROVED', 'AVAILABLE']) {
    assert.equal(statusTone(status), TONE_CELADON, status)
  }
})

test('statuses that still need a human read as amber', () => {
  for (const status of ['PENDING', 'QUEUED', 'RUNNING', 'PARSING', 'SUGGESTED', 'DRAFT', 'POSSIBLE']) {
    assert.equal(statusTone(status), TONE_AMBER, status)
  }
})

test('neutral facts and unknown values stay slate instead of guessing', () => {
  for (const status of ['MANUAL', 'IGNORED', 'NONE', 'IDLE', 'CANCELLED', 'UNAVAILABLE', 'SOMETHING_NEW', null, undefined, '']) {
    assert.equal(statusTone(status), TONE_SLATE, String(status))
  }
})

test('failure keeps the danger tone so it is not read as ordinary state', () => {
  for (const status of ['FAILED', 'ERROR', 'REJECTED']) {
    assert.equal(statusTone(status), TONE_DANGER, status)
  }
})

test('cancelling is a closed neutral state, not a failure', () => {
  assert.equal(statusTone('CANCELLED'), TONE_SLATE)
})

test('status matching ignores case and surrounding spaces', () => {
  assert.equal(statusTone(' succeeded '), TONE_CELADON)
  assert.equal(statusTone('running'), TONE_AMBER)
})

test('visibility and configured only use celadon or slate', () => {
  assert.equal(visibilityTone(true), TONE_CELADON)
  assert.equal(visibilityTone(false), TONE_SLATE)
  assert.equal(configuredTone(true), TONE_CELADON)
  assert.equal(configuredTone(false), TONE_SLATE)
})
