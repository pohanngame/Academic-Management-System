import test from 'node:test'
import assert from 'node:assert/strict'

import {
  EMPTY_PAPER_FILTER,
  applyPaperQuery,
  filterPapers,
  hasActivePaperFilter,
  matchesPaperKeyword,
  sortPaperRecords
} from '../src/views/achievements/achievementFilterRules.js'

const papers = [
  { id: 1, title: 'Graph Neural Networks for Text', authors: '张三，李四', publicationName: 'IEEE TKDE', keywords: 'graph; NLP', venueType: 'JOURNAL', jcrQuartile: 'Q2', publishYear: 2021, journalImpactFactor: 3.5 },
  { id: 2, title: 'A Study of Scheduling', authors: '王五', publicationName: 'ICSE', keywords: 'scheduling', venueType: 'CONFERENCE', jcrQuartile: null, publishYear: 2024, journalImpactFactor: null },
  { id: 3, title: 'Metric Learning Survey', authors: '李四', publicationName: 'Pattern Recognition', keywords: 'survey', venueType: 'JOURNAL', jcrQuartile: 'Q1', publishYear: 2023, journalImpactFactor: 9.1 },
  { id: 4, title: 'Untitled Draft', authors: '', publicationName: '', keywords: '', venueType: 'JOURNAL', jcrQuartile: 'Q1', publishYear: null, journalImpactFactor: null }
]

test('an untouched filter is not considered active', () => {
  assert.equal(hasActivePaperFilter(EMPTY_PAPER_FILTER), false)
  assert.equal(hasActivePaperFilter(null), false)
  assert.equal(hasActivePaperFilter({ ...EMPTY_PAPER_FILTER, venueType: 'JOURNAL' }), true)
  assert.equal(hasActivePaperFilter({ ...EMPTY_PAPER_FILTER, yearFrom: 2020 }), true)
})

test('an untouched filter returns the original list untouched', () => {
  assert.equal(filterPapers(papers, EMPTY_PAPER_FILTER), papers)
})

test('filters combine venue type, quartile and year range', () => {
  assert.deepEqual(
    filterPapers(papers, { ...EMPTY_PAPER_FILTER, venueType: 'JOURNAL' }).map((p) => p.id),
    [1, 3, 4]
  )
  assert.deepEqual(
    filterPapers(papers, { ...EMPTY_PAPER_FILTER, venueType: 'JOURNAL', jcrQuartile: 'Q1' }).map((p) => p.id),
    [3, 4]
  )
  assert.deepEqual(
    filterPapers(papers, { ...EMPTY_PAPER_FILTER, yearFrom: 2021, yearTo: 2023 }).map((p) => p.id),
    [1, 3]
  )
})

test('records without a publish year drop out once a year range is set', () => {
  assert.deepEqual(
    filterPapers(papers, { ...EMPTY_PAPER_FILTER, yearFrom: 2000 }).map((p) => p.id),
    [1, 2, 3]
  )
})

test('sorting by year puts empty years last in both directions', () => {
  assert.deepEqual(
    sortPaperRecords(papers, { prop: 'publishYear', order: 'ascending' }).map((p) => p.id),
    [1, 3, 2, 4]
  )
  assert.deepEqual(
    sortPaperRecords(papers, { prop: 'publishYear', order: 'descending' }).map((p) => p.id),
    [2, 3, 1, 4]
  )
})

test('impact factor and quartile sort numerically and lexically', () => {
  assert.deepEqual(
    sortPaperRecords(papers, { prop: 'journalImpactFactor', order: 'descending' }).map((p) => p.id),
    [3, 1, 2, 4]
  )
  assert.deepEqual(
    sortPaperRecords(papers, { prop: 'jcrQuartile', order: 'ascending' }).map((p) => p.id),
    [3, 4, 1, 2]
  )
})

test('no sort state leaves the order unchanged and does not mutate input', () => {
  assert.equal(sortPaperRecords(papers, { prop: '', order: '' }), papers)
  const sorted = sortPaperRecords(papers, { prop: 'publishYear', order: 'ascending' })
  assert.notEqual(sorted, papers)
  assert.deepEqual(papers.map((p) => p.id), [1, 2, 3, 4])
})

test('keyword search matches title, authors, venue and keywords case-insensitively', () => {
  assert.deepEqual(
    filterPapers(papers, { ...EMPTY_PAPER_FILTER, keyword: 'graph' }).map((p) => p.id),
    [1]
  )
  assert.deepEqual(
    filterPapers(papers, { ...EMPTY_PAPER_FILTER, keyword: '李四' }).map((p) => p.id),
    [1, 3]
  )
  assert.deepEqual(
    filterPapers(papers, { ...EMPTY_PAPER_FILTER, keyword: '  icse  ' }).map((p) => p.id),
    [2]
  )
})

test('multiple keyword terms must all match somewhere in the record', () => {
  assert.equal(matchesPaperKeyword(papers[0], 'graph nlp'), true)
  assert.equal(matchesPaperKeyword(papers[0], 'graph icse'), false)
  assert.equal(matchesPaperKeyword(papers[0], '   '), true)
  assert.deepEqual(
    applyPaperQuery(papers, { ...EMPTY_PAPER_FILTER, keyword: '李四' }, { prop: 'publishYear', order: 'descending' })
      .map((p) => p.id),
    [3, 1]
  )
})

test('a keyword alone counts as an active filter', () => {
  assert.equal(hasActivePaperFilter({ ...EMPTY_PAPER_FILTER, keyword: 'graph' }), true)
  assert.equal(hasActivePaperFilter({ ...EMPTY_PAPER_FILTER, keyword: '   ' }), false)
})

test('filter and sort compose', () => {
  assert.deepEqual(
    applyPaperQuery(papers, { ...EMPTY_PAPER_FILTER, venueType: 'JOURNAL' }, { prop: 'publishYear', order: 'descending' })
      .map((p) => p.id),
    [3, 1, 4]
  )
})
