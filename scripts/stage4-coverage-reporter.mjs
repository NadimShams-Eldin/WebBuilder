import { Transform } from 'node:stream'

const floors = {
  lines: Number(process.env.STAGE4_MIN_LINES ?? '97.24'),
  branches: Number(process.env.STAGE4_MIN_BRANCHES ?? '85.13'),
  functions: Number(process.env.STAGE4_MIN_FUNCTIONS ?? '94.73'),
}
const minimumTests = Number(process.env.STAGE4_MIN_UNIT_TESTS ?? '550')

function roundPercent(value) {
  return Number(Number(value).toFixed(2))
}

export function evaluateCoverage(summary, totals) {
  const counts = summary?.counts ?? {}
  const measured = {
    lines: roundPercent(totals?.coveredLinePercent ?? 0),
    branches: roundPercent(totals?.coveredBranchPercent ?? 0),
    functions: roundPercent(totals?.coveredFunctionPercent ?? 0),
  }
  const failures = []

  for (const [metric, floor] of Object.entries(floors)) {
    if (!Number.isFinite(measured[metric]) || measured[metric] < floor) {
      failures.push(`${metric}=${measured[metric]} is below ${floor}`)
    }
  }
  if ((counts.tests ?? 0) < minimumTests) {
    failures.push(`tests=${counts.tests ?? 0} is below ${minimumTests}`)
  }
  if ((counts.passed ?? 0) < minimumTests) {
    failures.push(`passed=${counts.passed ?? 0} is below ${minimumTests}`)
  }
  for (const key of ['failed', 'cancelled', 'skipped', 'todo']) {
    if ((counts[key] ?? 0) !== 0) {
      failures.push(`${key}=${counts[key] ?? 0} is not zero`)
    }
  }

  return {
    gate: failures.length === 0 ? 'PASS' : 'FAIL',
    measured,
    counts,
    floors: { ...floors, unitTests: minimumTests },
    failures,
  }
}

export default new Transform({
  objectMode: true,
  transform(event, _encoding, callback) {
    if (event.type === 'test:summary') this.summary = event.data
    if (event.type === 'test:coverage') this.coverage = event.data.summary?.totals
    callback()
  },
  flush(callback) {
    const result = evaluateCoverage(this.summary, this.coverage)
    console.error(`STAGE4_COVERAGE_GATE_${result.gate} ${JSON.stringify(result)}`)
    if (result.gate !== 'PASS') process.exitCode = 1
    callback()
  },
})
