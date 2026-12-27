import { buildPuzzleBoxes } from './puzzleCapture.js'
import { analyzePuzzleComparisons } from './puzzleCompare.js'

const METHODS = ['pattern', 'seed-step']
const TRAINING_DRAWS = 20
const TEST_DRAWS = 10
const MIN_TRAINING_DRAWS = 10

function repeatedTailLength(draws) {
  const keys = draws.map(draw => [...draw].sort((a, b) => a - b).join(','))
  for (let size = 2; size <= Math.floor(keys.length / 2); size++) {
    if (keys.slice(-size).every((key, index) => key === keys[keys.length - size * 2 + index])) return size
  }
  return 0
}

export function findSeedStepMatches(boxes, { maxNumber = 45 } = {}) {
  const matches = []
  boxes.forEach((box, position) => {
    const values = box.values.map(item => item.n ?? item.number)
    values.forEach((number, index) => {
      if (!Number.isInteger(number) || number < 1 || number > maxNumber) return
      const count = box.values[index].seedCount
      if (!Number.isInteger(count) || count < 1 || count > 5) return
      const steps = count < 5 ? [count, count * 10] : [count]
      const row = Math.floor(index / 6)
      const column = index % 6
      const neighbors = []
      if (column > 0) neighbors.push(index - 1)
      if (column < 5) neighbors.push(index + 1)
      if (row > 0) neighbors.push(index - 6)
      neighbors.push(index + 6)
      neighbors.forEach(targetIndex => {
        const target = values[targetIndex]
        if (!Number.isInteger(target) || target < 1 || target > maxNumber) return
        steps.forEach(step => {
          for (const sign of [1, -1]) {
            if (number + sign * step !== target) continue
            matches.push({
              number: target, seed: box.seed, position: position + 1, count,
              from: number, step, sign,
              row: row + 1, column: column + 1,
              targetRow: Math.floor(targetIndex / 6) + 1, targetColumn: targetIndex % 6 + 1,
              formula: `${number} ${sign === 1 ? '+' : '-'} ${step} = ${target}`,
            })
          }
        })
      })
    })
  })
  return matches
}

function forms(number, maxNumber = 45) {
  const digits = String(number).split('').map(Number)
  const sum = digits.reduce((a, b) => a + b, 0)
  const inverse = Number(String(number).split('').reverse().join(''))
  const result = [{ value: number, label: String(number) }]
  if (sum !== number) result.push({ value: sum, label: `(${digits.join(' + ')})` })
  if (inverse >= 1 && inverse <= maxNumber && !result.some(form => form.value === inverse)) {
    result.push({ value: inverse, label: `reverse(${number})` })
  }
  return result
}

function neighbors(index, length) {
  const result = []
  if (index % 6 > 0) result.push(index - 1)
  if (index % 6 < 5 && index + 1 < length) result.push(index + 1)
  if (index >= 6) result.push(index - 6)
  if (index + 6 < length) result.push(index + 6)
  return result
}

function diagonalNeighbors(index, length) {
  const result = []
  const row = Math.floor(index / 6)
  const column = index % 6
  for (const [rowOffset, columnOffset] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const nextRow = row + rowOffset
    const nextColumn = column + columnOffset
    if (nextRow < 0 || nextColumn < 0 || nextColumn > 5) continue
    const nextIndex = nextRow * 6 + nextColumn
    if (nextIndex >= 0 && nextIndex < length) result.push(nextIndex)
  }
  return result
}

function bridgeVariants(cell, maxNumber = 45, stepOverride = null) {
  const variants = []
  const base = Number.isInteger(stepOverride)
    ? stepOverride
    : (Number.isInteger(cell.count) && cell.count >= 1 && cell.count <= 5 ? cell.count : null)
  const countSteps = base === null ? [] : base < 5 ? [base, base * 10] : [base]
  const steps = [10, ...countSteps]
  for (const form of forms(cell.number, maxNumber)) {
    for (const step of steps) for (const sign of [1, -1]) {
      const value = form.value + sign * step
      if (value < 1 || value > maxNumber) continue
      const stepLabel = base && step === base ? `${step}s` : String(step)
      variants.push({ value, label: `${form.label} ${sign === 1 ? '+' : '-'} ${stepLabel}` })
    }
  }
  return variants
}

function seedIndexVariants(cell, position, maxNumber = 45) {
  const variants = []
  const steps = [position]
  if (position < 5) steps.push(position * 10)
  for (const form of forms(cell.number, maxNumber)) {
    for (const step of steps) for (const sign of [1, -1]) {
      const value = form.value + sign * step
      if (value < 1 || value > maxNumber) continue
      variants.push({ value, label: `${form.label} ${sign === 1 ? '+' : '-'} ${step}` })
    }
  }
  return variants
}

export function findPuzzlePatternMatches(boxes, { maxNumber = 45 } = {}) {
  const matches = []
  boxes.forEach(box => {
    const cells = box.values.map((item, index) => ({
      number: item.n ?? item.number, count: item.seedCount, index,
      row: Math.floor(index / 6) + 1, column: index % 6 + 1,
    }))
    cells.forEach((left, leftIndex) => {
      for (const rightIndex of neighbors(leftIndex, cells.length).filter(index => index > leftIndex)) {
        const right = cells[rightIndex]
        const targets = new Set([...neighbors(leftIndex, cells.length), ...neighbors(rightIndex, cells.length)])
        targets.delete(leftIndex)
        targets.delete(rightIndex)
        for (const a of forms(left.number, maxNumber)) for (const b of forms(right.number, maxNumber)) {
          const sum = a.value + b.value
          const calculations = [
            { value: sum, formula: `${a.label} + ${b.label} = ${sum}` },
            { value: a.value - b.value, formula: `${a.label} - ${b.label} = ${a.value - b.value}` },
            { value: b.value - a.value, formula: `${b.label} - ${a.label} = ${b.value - a.value}` },
          ]
          if (sum >= 10) {
            const folded = String(sum).split('').reduce((total, digit) => total + Number(digit), 0)
            calculations.push({ value: folded, formula: `${a.label} + ${b.label} = ${sum}; digit sum = ${folded}` })
          }
          for (const calculation of calculations) {
            if (calculation.value < 1 || calculation.value > maxNumber) continue
            for (const targetIndex of targets) {
              const target = cells[targetIndex]
              const targetForms = forms(target.number, maxNumber)
              if (Number.isInteger(target.count) && target.count >= 1 && target.count <= 5) {
                targetForms.push({ value: target.number + target.count, label: `${target.number} + ${target.count}s` })
                targetForms.push({ value: target.number - target.count, label: `${target.number} - ${target.count}s` })
                if (target.count < 5) {
                  targetForms.push({ value: target.number + target.count * 10, label: `${target.number} + ${target.count * 10}s` })
                  targetForms.push({ value: target.number - target.count * 10, label: `${target.number} - ${target.count * 10}s` })
                }
              }
              for (const targetForm of targetForms.filter(form => form.value === calculation.value)) {
                matches.push({
                  number: calculation.value, seed: box.seed,
                  formula: calculation.formula, left, right, target,
                  targetFormula: `${targetForm.label} = ${calculation.value}`,
                })
              }
            }
          }
        }
      }
    })
  })
  return matches
}

export function findDerivedNeighborMatches(boxes, { maxNumber = 45 } = {}) {
  const matches = []
  boxes.forEach(box => {
    const cells = box.values.map((item, index) => ({
      number: item.n ?? item.number, index,
      row: Math.floor(index / 6) + 1, column: index % 6 + 1,
    }))
    cells.forEach((left, leftIndex) => {
      for (const rightIndex of neighbors(leftIndex, cells.length).filter(index => index > leftIndex)) {
        const right = cells[rightIndex]
        for (const a of forms(left.number, maxNumber)) for (const b of forms(right.number, maxNumber)) {
          const sum = a.value + b.value
          const calculations = [
            { value: sum, formula: `${a.label} + ${b.label} = ${sum}` },
            { value: a.value - b.value, formula: `${a.label} - ${b.label} = ${a.value - b.value}` },
            { value: b.value - a.value, formula: `${b.label} - ${a.label} = ${b.value - a.value}` },
          ]
          if (sum >= 10) {
            const folded = String(sum).split('').reduce((total, digit) => total + Number(digit), 0)
            calculations.push({ value: folded, formula: `${a.label} + ${b.label} = ${sum}; digit sum = ${folded}` })
          }
          calculations
            .filter(calculation => calculation.value >= 1 && calculation.value <= maxNumber)
            .forEach(calculation => {
              matches.push({
                number: calculation.value, seed: box.seed, formula: calculation.formula, left, right,
              })
            })
        }
      }
    })
  })
  return matches
}

export function findCountCalculations(boxes, { maxNumber = 45 } = {}) {
  const calculations = []
  boxes.forEach(box => {
    const cells = box.values.map((item, index) => ({
      number: item.n ?? item.number,
      count: item.seedCount,
      index,
      row: Math.floor(index / 6) + 1,
      column: index % 6 + 1,
    }))
    cells.forEach(cell => {
      if (!Number.isInteger(cell.count) || cell.count < 1 || cell.count > 5) return
      const steps = cell.count < 5 ? [cell.count, cell.count * 10] : [cell.count]
      for (const form of forms(cell.number, maxNumber)) for (const step of steps) for (const sign of [1, -1]) {
        const value = form.value + sign * step
        if (value < 1 || value > maxNumber) continue
        const formula = `${form.label} ${sign === 1 ? '+' : '-'} ${step} = ${value}`
        for (const targetIndex of neighbors(cell.index, cells.length)) {
          const target = cells[targetIndex]
          const targetForms = forms(target.number, maxNumber)
          if (Number.isInteger(target.count) && target.count >= 1 && target.count <= 5) {
            targetForms.push({ value: target.number + target.count, label: `${target.number} + ${target.count}s` })
            targetForms.push({ value: target.number - target.count, label: `${target.number} - ${target.count}s` })
            if (target.count < 5) {
              targetForms.push({ value: target.number + target.count * 10, label: `${target.number} + ${target.count * 10}s` })
              targetForms.push({ value: target.number - target.count * 10, label: `${target.number} - ${target.count * 10}s` })
            }
          }
          for (const targetForm of targetForms.filter(candidate => candidate.value === value)) {
            calculations.push({
              number: value,
              seed: box.seed,
              row: cell.row,
              column: cell.column,
              targetRow: target.row,
              targetColumn: target.column,
              targetFormula: `${targetForm.label} = ${value}`,
              formula,
            })
          }
        }
      }
    })
  })
  return calculations
}

export function findTriadBridgeMatches(boxes, { maxNumber = 45 } = {}) {
  const matches = []
  const seen = new Set()
  boxes.forEach(box => {
    const cells = box.values.map((item, index) => ({
      number: item.n ?? item.number,
      count: item.seedCount,
      index,
      row: Math.floor(index / 6) + 1,
      column: index % 6 + 1,
    }))
    cells.forEach(anchor => {
      const immediate = [...new Set([
        ...neighbors(anchor.index, cells.length),
        ...diagonalNeighbors(anchor.index, cells.length),
      ])]
      const twoStep = new Set(immediate)
      immediate.forEach(index => {
        for (const next of [...neighbors(index, cells.length), ...diagonalNeighbors(index, cells.length)]) {
          if (next !== anchor.index) twoStep.add(next)
        }
      })
      const around = [...twoStep]
      for (let i = 0; i < around.length; i++) for (let j = i + 1; j < around.length; j++) {
        const left = cells[around[i]]
        const right = cells[around[j]]
        if (!(immediate.includes(left.index) || immediate.includes(right.index))) continue
        if (!Number.isInteger(left?.number) || !Number.isInteger(right?.number)) continue
        const pairFormulas = [
          { value: left.number + right.number, formula: `${left.number} + ${right.number}` },
          { value: left.number - right.number, formula: `${left.number} - ${right.number}` },
          { value: right.number - left.number, formula: `${right.number} - ${left.number}` },
        ].filter(item => item.value >= 1 && item.value <= maxNumber)
        const variants = bridgeVariants(anchor, maxNumber)
        for (const pair of pairFormulas) for (const bridge of variants) {
          if (pair.value !== bridge.value) continue
          const key = `${box.seed}:${anchor.index}:${left.index}:${right.index}:${pair.formula}:${bridge.label}:${pair.value}`
          if (seen.has(key)) continue
          seen.add(key)
          matches.push({
            number: pair.value,
            seed: box.seed,
            formula: `${pair.formula} = ${pair.value}`,
            targetFormula: `${bridge.label} = ${pair.value}`,
            left,
            right,
            target: anchor,
          })
        }
      }
    })
  })
  return matches
}

// supportStep: undefined = legacy (supporters use their displayed count),
// 'auto' = supporters use the seed position, 1-5 = that step for source and supporters.
export function findSeedIndexedSupportMatches(boxes, { maxNumber = 45, supportStep } = {}) {
  const matches = []
  const seen = new Set()
  boxes.forEach((box, position) => {
    const seedIndex = position + 1
    const sourceStep = Number.isInteger(supportStep) ? supportStep : seedIndex
    const supporterStep = supportStep === 'auto' ? seedIndex : Number.isInteger(supportStep) ? supportStep : null
    const cells = box.values.map((item, index) => ({
      number: item.n ?? item.number,
      count: item.seedCount,
      index,
      row: Math.floor(index / 6) + 1,
      column: index % 6 + 1,
    }))
    cells.forEach(source => {
      if (!Number.isInteger(source.number) || source.number < 1 || source.number > maxNumber) return
      const nearby = [...new Set([
        ...neighbors(source.index, cells.length),
        ...diagonalNeighbors(source.index, cells.length),
      ])]
      const nearbyCells = nearby.map(index => cells[index]).filter(cell => Number.isInteger(cell?.number))
      seedIndexVariants(source, sourceStep, maxNumber).forEach(primary => {
        const supporters = []
        nearbyCells.forEach(cell => {
          if (supporters.some(item => item.cell.index === cell.index)) return
          const support = bridgeVariants(cell, maxNumber, supporterStep).find(candidate => candidate.value === primary.value)
          if (support) supporters.push({ cell, formula: `${support.label} = ${primary.value}` })
        })
        if (supporters.length < 2) return
        const key = `${box.seed}:${sourceStep}:${source.index}:${primary.label}:${primary.value}:${supporters.map(item => item.cell.index).sort((a, b) => a - b).join(',')}`
        if (seen.has(key)) return
        seen.add(key)
        matches.push({
          number: primary.value,
          seed: box.seed,
          seedIndex: sourceStep,
          formula: `${primary.label} = ${primary.value}`,
          targetFormula: supporters.map(item => item.formula).join(' | '),
          source,
          supporters: supporters.map(item => item.cell),
        })
      })
    })
  })
  return matches
}

// Second hop: two touching cells calculate a value that lands on a touching cell
// (15 - (3 + 2) = 10), then that landing cell's own +/- step gives 9 and 11.
// Kept deliberately tight (plain numbers or one digit-sum, no reverse/fold, one step size):
// looser forms make ~25 of 45 numbers "confirmed" in every box.
export function findSecondHopMatches(boxes, { maxNumber = 45, supportStep } = {}) {
  const matches = []
  const seen = new Set()
  const hopForms = number => {
    const digits = String(number).split('').map(Number)
    const sum = digits.reduce((total, digit) => total + digit, 0)
    const result = [{ value: number, label: String(number), digitSum: false }]
    if (sum !== number) result.push({ value: sum, label: `(${digits.join(' + ')})`, digitSum: true })
    return result
  }
  boxes.forEach((box, position) => {
    const cells = box.values.map((item, index) => ({
      number: item.n ?? item.number,
      count: item.seedCount,
      index,
      row: Math.floor(index / 6) + 1,
      column: index % 6 + 1,
    }))
    // Default (no step chosen) follows the landing cell's displayed s-count, like the strict list does.
    const stepFor = target => {
      if (Number.isInteger(supportStep)) return supportStep
      if (supportStep === 'auto') return position + 1
      return Number.isInteger(target.count) && target.count >= 1 && target.count <= 5 ? target.count : position + 1
    }
    cells.forEach((left, leftIndex) => {
      if (!Number.isInteger(left.number)) return
      for (const rightIndex of neighbors(leftIndex, cells.length).filter(index => index > leftIndex)) {
        const right = cells[rightIndex]
        if (!Number.isInteger(right.number)) continue
        const targets = new Set([...neighbors(leftIndex, cells.length), ...neighbors(rightIndex, cells.length)])
        targets.delete(leftIndex)
        targets.delete(rightIndex)
        for (const a of hopForms(left.number)) for (const b of hopForms(right.number)) {
          if (a.digitSum && b.digitSum) continue
          const calculations = [
            { value: a.value + b.value, formula: `${a.label} + ${b.label} = ${a.value + b.value}` },
            { value: a.value - b.value, formula: `${a.label} - ${b.label} = ${a.value - b.value}` },
            { value: b.value - a.value, formula: `${b.label} - ${a.label} = ${b.value - a.value}` },
          ]
          for (const calculation of calculations) {
            if (calculation.value < 1 || calculation.value > maxNumber) continue
            for (const targetIndex of targets) {
              const target = cells[targetIndex]
              if (target.number !== calculation.value) continue
              const step = stepFor(target)
              for (const sign of [1, -1]) {
                const output = target.number + sign * step
                if (output < 1 || output > maxNumber) continue
                const key = `${box.seed}:${output}:${left.index}:${right.index}:${target.index}:${calculation.formula}:${sign}`
                if (seen.has(key)) continue
                seen.add(key)
                matches.push({
                  number: output,
                  seed: box.seed,
                  seedIndex: step,
                  hop: true,
                  formula: calculation.formula,
                  targetFormula: `${target.number} ${sign === 1 ? '+' : '-'} ${step}s = ${output}`,
                  source: target,
                  supporters: [left, right],
                })
              }
            }
          }
        }
      }
    })
  })
  return matches
}

export function findCarryChainMatches(boxes, { maxNumber = 45 } = {}) {
  const matches = []
  boxes.forEach(box => {
    const cells = box.values.map((item, index) => ({
      number: item.n ?? item.number,
      count: item.seedCount,
      index,
      row: Math.floor(index / 6) + 1,
      column: index % 6 + 1,
    }))
    cells.forEach(base => {
      const verticalNeighbors = [base.index - 6, base.index + 6]
        .filter(index => index >= 0 && index < cells.length)
        .map(index => cells[index])
      verticalNeighbors.forEach(anchor => {
        const anchorDigits = String(anchor.number).split('').map(Number)
        const carry = anchorDigits[anchorDigits.length - 1]
        const digitSum = anchorDigits.reduce((sum, digit) => sum + digit, 0)
        const deltas = [
          { value: carry, label: `${carry} (carry of ${anchor.number})` },
          { value: digitSum, label: `${digitSum} (digit sum of ${anchor.number})` },
        ]
        deltas.forEach(delta => {
          for (const sign of [1, -1]) {
            const value = base.number + sign * delta.value
            if (value < 1 || value > maxNumber) continue
            const targets = new Set([...neighbors(base.index, cells.length), ...neighbors(anchor.index, cells.length)])
            targets.delete(base.index)
            targets.delete(anchor.index)
            const formula = `${base.number} ${sign === 1 ? '+' : '-'} ${delta.label} = ${value}`
            targets.forEach(targetIndex => {
              const target = cells[targetIndex]
              const targetForms = forms(target.number, maxNumber)
              if (Number.isInteger(target.count) && target.count >= 1 && target.count <= 5) {
                targetForms.push({ value: target.number + target.count, label: `${target.number} + ${target.count}s` })
                targetForms.push({ value: target.number - target.count, label: `${target.number} - ${target.count}s` })
                if (target.count < 5) {
                  targetForms.push({ value: target.number + target.count * 10, label: `${target.number} + ${target.count * 10}s` })
                  targetForms.push({ value: target.number - target.count * 10, label: `${target.number} - ${target.count * 10}s` })
                }
              }
              for (const targetForm of targetForms.filter(candidate => candidate.value === value)) {
                matches.push({
                  number: value,
                  seed: box.seed,
                  formula,
                  base,
                  anchor,
                  target,
                  targetFormula: `${targetForm.label} = ${value}`,
                })
              }
            })
          }
        })
      })
    })
  })
  return matches
}

function isDirectPatternFormula(formula = '') {
  return !formula.includes('digit sum =') && !formula.includes('(') && !formula.includes('reverse(')
}

function appendCloseFriendProof(entry, text, limit = 4) {
  if (!text || entry.proofs.includes(text) || entry.proofs.length >= limit) return
  entry.proofs.push(text)
}

export function buildPuzzleBoxCloseFriends(boxes, { perNumberProofs = 4, maxNumbersPerSeed = 10, maxNumber = 45 } = {}) {
  const rowsBySeed = new Map()
  boxes.forEach(box => {
    const perNumber = new Map()
    box.values.forEach(item => {
      perNumber.set(item.n ?? item.number, {
        number: item.n ?? item.number,
        proofs: [],
        friends: new Set(),
        strength: 0,
        inBox: true,
      })
    })
    rowsBySeed.set(box.seed, perNumber)
  })

  const cellBySeedRowCol = new Map()
  boxes.forEach(box => {
    const indexMap = new Map()
    box.values.forEach((item, index) => {
      const key = `${Math.floor(index / 6) + 1}:${index % 6 + 1}`
      indexMap.set(key, item.n ?? item.number)
    })
    cellBySeedRowCol.set(box.seed, indexMap)
  })

  const ensure = (seed, number) => {
    if (!Number.isInteger(number) || number < 1 || number > maxNumber) return null
    const perNumber = rowsBySeed.get(seed)
    if (!perNumber) return null
    if (!perNumber.has(number)) {
      perNumber.set(number, { number, proofs: [], friends: new Set(), strength: 0, inBox: false })
    }
    return perNumber.get(number)
  }

  findPuzzlePatternMatches(boxes, { maxNumber }).forEach(match => {
    const entry = ensure(match.seed, match.target.number)
    if (!entry) return
    entry.friends.add(match.left.number)
    entry.friends.add(match.right.number)
    entry.strength += isDirectPatternFormula(String(match.formula || '')) ? 2 : 1
    appendCloseFriendProof(entry, `${match.formula} -> ${match.targetFormula}`, perNumberProofs)
  })

  findSeedStepMatches(boxes, { maxNumber }).forEach(match => {
    const entry = ensure(match.seed, match.number)
    if (!entry) return
    entry.friends.add(match.from)
    entry.strength += 1.6
    appendCloseFriendProof(entry, `${match.formula} (${match.count}s)`, perNumberProofs)
  })

  findDerivedNeighborMatches(boxes, { maxNumber }).forEach(match => {
    const entry = ensure(match.seed, match.number)
    if (!entry) return
    entry.friends.add(match.left.number)
    entry.friends.add(match.right.number)
    entry.strength += 0.6
    appendCloseFriendProof(entry, `${match.formula} (derived)`, perNumberProofs)
  })

  findCarryChainMatches(boxes, { maxNumber }).forEach(match => {
    const entry = ensure(match.seed, match.number)
    if (!entry) return
    entry.friends.add(match.base.number)
    entry.friends.add(match.anchor.number)
    entry.friends.add(match.target.number)
    entry.strength += 1.4
    appendCloseFriendProof(entry, `${match.formula} -> ${match.targetFormula} (chain rule)`, perNumberProofs)
  })

  findCountCalculations(boxes, { maxNumber }).forEach(match => {
    const entry = ensure(match.seed, match.number)
    if (!entry) return
    const sourceNumber = cellBySeedRowCol.get(match.seed)?.get(`${match.row}:${match.column}`)
    const targetNumber = Number.isInteger(match.targetRow) && Number.isInteger(match.targetColumn)
      ? cellBySeedRowCol.get(match.seed)?.get(`${match.targetRow}:${match.targetColumn}`)
      : null
    if (Number.isInteger(sourceNumber)) entry.friends.add(sourceNumber)
    if (Number.isInteger(targetNumber)) entry.friends.add(targetNumber)
    entry.strength += 0.5
    appendCloseFriendProof(entry, `${match.formula} -> ${match.targetFormula} (count rule)`, perNumberProofs)
  })

  findTriadBridgeMatches(boxes, { maxNumber }).forEach(match => {
    const entry = ensure(match.seed, match.number)
    if (!entry) return
    entry.friends.add(match.left.number)
    entry.friends.add(match.right.number)
    entry.friends.add(match.target.number)
    entry.strength += 0.9
    appendCloseFriendProof(entry, `${match.formula} -> ${match.targetFormula} (triad bridge)`, perNumberProofs)
  })

  findSeedIndexedSupportMatches(boxes, { maxNumber }).forEach(match => {
    const entry = ensure(match.seed, match.number)
    if (!entry) return
    entry.friends.add(match.source.number)
    ;(match.supporters || []).forEach(cell => entry.friends.add(cell.number))
    entry.strength += 1.2
    appendCloseFriendProof(entry, `${match.formula} -> ${match.targetFormula} (seed-index bridge)`, perNumberProofs)
  })

  return boxes.map(box => ({
    seed: box.seed,
    items: [...(rowsBySeed.get(box.seed)?.values() || [])]
      .filter(item => item.proofs.length > 0)
      .sort((a, b) => Number(b.inBox) - Number(a.inBox) || b.strength - a.strength || b.proofs.length - a.proofs.length || a.number - b.number)
      .slice(0, maxNumbersPerSeed)
      .map(item => ({ ...item, friends: [...item.friends].sort((a, b) => a - b) })),
  }))
}

export function puzzleBrainEvidence(history, { windowSize = 100, directions, maxNumber = 45, buildBoxes } = {}) {
  if (!history.length || !directions || !Object.values(directions).some(Boolean)) return []
  return analyzePuzzleBoxes(asOfPuzzleBoxes(history, windowSize, directions, buildBoxes), { maxNumber })
}

function asOfPuzzleBoxes(history, windowSize, directions, buildBoxes) {
  if (!history.length) return []
  const window = windowSize === 'ALL' ? history : history.slice(-windowSize)
  const builder = typeof buildBoxes === 'function' ? buildBoxes : buildPuzzleBoxes
  return builder(window, window.length - 1, directions, history.slice(-5))
}

export function analyzePuzzleBoxes(boxes, { maxNumber = 45, supportStep } = {}) {
  const evidence = new Map()
  const entryFor = number => {
    if (!evidence.has(number)) evidence.set(number, {
      number, puzzleSeeds: new Set(), exactSeeds: new Set(), nearSeeds: new Set(),
      outputSeeds: new Set(), stepSeeds: new Set(), stepMatches: [], patternSeeds: new Set(),
      patternMatches: [], derivedSeeds: new Set(), derivedMatches: [], chainSeeds: new Set(), chainMatches: [],
      countSeeds: new Set(), countMatches: [], triadSeeds: new Set(), triadMatches: [],
      seedIndexSeeds: new Set(), seedIndexMatches: [], examples: {},
    })
    return evidence.get(number)
  }
  for (const box of boxes) {
    box.values.forEach(value => {
      if (value.n >= 1 && value.n <= maxNumber) entryFor(value.n).puzzleSeeds.add(box.seed)
    })
    for (const match of analyzePuzzleComparisons(box.values, maxNumber).matches) {
      const entry = entryFor(match.output)
      entry[`${match.status}Seeds`].add(box.seed)
      if (!entry.examples[match.status]) entry.examples[match.status] = {
        seed: box.seed, formula: match.formula, status: match.status,
        targetFormula: match.targetFormula || null, targetNumber: match.target?.number ?? null,
      }
    }
  }
  findSeedStepMatches(boxes, { maxNumber }).forEach(match => {
    const entry = entryFor(match.number)
    entry.stepSeeds.add(match.seed)
    entry.stepMatches.push(match)
  })
  findPuzzlePatternMatches(boxes, { maxNumber }).forEach(match => {
    const entry = entryFor(match.number)
    entry.patternSeeds.add(match.seed)
    if (entry.patternMatches.filter(item => item.seed === match.seed).length < 10) entry.patternMatches.push(match)
  })
  findDerivedNeighborMatches(boxes, { maxNumber }).forEach(match => {
    const entry = entryFor(match.number)
    entry.derivedSeeds.add(match.seed)
    if (entry.derivedMatches.filter(item => item.seed === match.seed).length < 10) entry.derivedMatches.push(match)
  })
  findCarryChainMatches(boxes, { maxNumber }).forEach(match => {
    const entry = entryFor(match.number)
    entry.chainSeeds.add(match.seed)
    if (entry.chainMatches.filter(item => item.seed === match.seed).length < 10) entry.chainMatches.push(match)
  })
  findCountCalculations(boxes, { maxNumber }).forEach(match => {
    const entry = entryFor(match.number)
    entry.countSeeds.add(match.seed)
    if (entry.countMatches.filter(item => item.seed === match.seed).length < 10) entry.countMatches.push(match)
  })
  findTriadBridgeMatches(boxes, { maxNumber }).forEach(match => {
    const entry = entryFor(match.number)
    entry.triadSeeds.add(match.seed)
    if (entry.triadMatches.filter(item => item.seed === match.seed).length < 10) entry.triadMatches.push(match)
  })
  findSeedIndexedSupportMatches(boxes, { maxNumber, supportStep }).forEach(match => {
    const entry = entryFor(match.number)
    entry.seedIndexSeeds.add(match.seed)
    if (entry.seedIndexMatches.filter(item => item.seed === match.seed).length < 10) entry.seedIndexMatches.push(match)
  })
  return [...evidence.values()].map(item => ({
    number: item.number,
    puzzleSeeds: item.puzzleSeeds.size,
    exactSeeds: item.exactSeeds.size,
    nearSeeds: item.nearSeeds.size,
    outputSeeds: item.outputSeeds.size,
    stepSeeds: item.stepSeeds.size,
    stepMatches: item.stepMatches,
    patternSeeds: item.patternSeeds.size,
    patternMatches: item.patternMatches,
    derivedSeeds: item.derivedSeeds.size,
    derivedMatches: item.derivedMatches,
    chainSeeds: item.chainSeeds.size,
    chainMatches: item.chainMatches,
    countSeeds: item.countSeeds.size,
    countMatches: item.countMatches,
    triadSeeds: item.triadSeeds.size,
    triadMatches: item.triadMatches,
    seedIndexSeeds: item.seedIndexSeeds.size,
    seedIndexMatches: item.seedIndexMatches,
    examples: item.examples,
  }))
}

function rank(evidence, method) {
  const score = item => {
    if (method === 'pattern') return item.patternSeeds
    if (method === 'seed-step') return item.stepSeeds
    if (method === 'puzzle') return item.puzzleSeeds
    if (method === 'exact') return item.exactSeeds
    if (method === 'outputs') return item.outputSeeds
    return item.puzzleSeeds + item.exactSeeds + item.outputSeeds
  }
  return evidence.filter(item => score(item) > 0)
    .map(item => ({ ...item, score: score(item) }))
    .sort((a, b) => b.score - a.score || a.number - b.number)
}

function patternFormulaWeight(match) {
  const formula = String(match?.formula || '')
  let weight = 1
  if (formula.includes('digit sum =')) weight *= 0.55
  else if (formula.includes('reverse(')) weight *= 1.1
  else if (formula.includes('(')) weight *= 0.75
  else weight *= 1.25
  if (String(match?.targetFormula || '').includes(' + ') && String(match?.targetFormula || '').includes('s')) weight += 0.1
  return weight
}

export function rankPatternEvidence(evidence) {
  return (evidence || [])
    .map(item => {
      const countBridgeSeedCount = new Set((item.countMatches || [])
        .filter(match => /[+-]\s+\d+s\s+=/.test(String(match.targetFormula || '')))
        .map(match => match.seed)).size
      return { item, countBridgeSeedCount }
    })
    .filter(({ item, countBridgeSeedCount }) => item.patternSeeds > 0 || item.chainSeeds > 0 || countBridgeSeedCount >= 2)
    .map(({ item, countBridgeSeedCount }) => {
      const sourceBySeed = new Map()
      const markSource = (seed, source) => {
        if (!Number.isInteger(seed)) return
        const bucket = sourceBySeed.get(seed) || new Set()
        bucket.add(source)
        sourceBySeed.set(seed, bucket)
      }
      ;(item.patternMatches || []).forEach(match => markSource(match.seed, 'pattern'))
      ;(item.derivedMatches || []).forEach(match => markSource(match.seed, 'derived'))
      ;(item.countMatches || []).forEach(match => markSource(match.seed, 'count'))
      ;(item.stepMatches || []).forEach(match => markSource(match.seed, 'step'))
      ;(item.chainMatches || []).forEach(match => markSource(match.seed, 'chain'))
      ;(item.triadMatches || []).forEach(match => markSource(match.seed, 'triad'))
      ;(item.seedIndexMatches || []).forEach(match => markSource(match.seed, 'seed-index'))
      const consensusSeedCount = [...sourceBySeed.values()].filter(set => set.size >= 2).length

      const bySeed = new Map()
      ;(item.patternMatches || []).forEach(match => {
        const score = patternFormulaWeight(match)
        const seedScores = bySeed.get(match.seed) || []
        seedScores.push(score)
        bySeed.set(match.seed, seedScores)
      })
      const weighted = [...bySeed.values()].reduce((sum, values) => {
        values.sort((a, b) => b - a)
        return sum + values.slice(0, 3).reduce((s, value) => s + value, 0)
      }, 0)
      const directCount = (item.patternMatches || []).filter(match => {
        const formula = String(match.formula || '')
        return isDirectPatternFormula(formula)
      }).length
      const directSeedCount = new Set((item.patternMatches || [])
        .filter(match => isDirectPatternFormula(String(match.formula || '')))
        .map(match => match.seed)).size
      const countAnchoredTarget = (item.patternMatches || []).some(match => {
        const targetFormula = String(match.targetFormula || '')
        return /[+-]\s+\d+s\s+=/.test(targetFormula)
      })
      const countAnchoredSeedCount = new Set((item.patternMatches || [])
        .filter(match => /[+-]\s+\d+s\s+=/.test(String(match.targetFormula || '')))
        .map(match => match.seed)).size
      const chainSeedCount = item.chainSeeds || 0
      const chainMatchCount = (item.chainMatches || []).length
      const triadSeedCount = item.triadSeeds || 0
      const triadMatchCount = (item.triadMatches || []).length
      const seedIndexSeedCount = item.seedIndexSeeds || 0
      const seedIndexMatchCount = (item.seedIndexMatches || []).length
      let score = item.patternSeeds * 5 +
        chainSeedCount * 4.5 +
        triadSeedCount * 3 +
        seedIndexSeedCount * 3.2 +
        item.puzzleSeeds * 4 +
        item.stepSeeds * 2.5 +
        item.derivedSeeds * 0.4 +
        item.countSeeds * 0.6 +
        directCount * 1.2 +
        directSeedCount * 2.4 +
        countAnchoredSeedCount * 3 +
        countBridgeSeedCount * 2.4 +
        chainMatchCount * 0.8 +
        triadMatchCount * 0.6 +
        seedIndexMatchCount * 0.7 +
        consensusSeedCount * 4 +
        weighted
      const chainConsistency = Math.min(chainSeedCount, countBridgeSeedCount) >= 1
      if (chainConsistency) score += 5
      if (consensusSeedCount >= 2) score += 4
      if (item.puzzleSeeds === 0) score *= countAnchoredTarget ? 0.9 : 0.3
      if (item.number <= 14) {
        const strongLowerBand = directSeedCount >= 3 && item.stepSeeds >= 2 && item.puzzleSeeds >= 4
        score *= strongLowerBand ? 0.92 : 0.62
      }
      if (item.number <= 9) {
        const strongSingleDigit = item.patternSeeds >= 5 && item.puzzleSeeds >= 4 && directCount >= 6
        score *= strongSingleDigit ? 0.85 : 0.55
      }
      score = +score.toFixed(3)
      return {
        ...item,
        score,
        weighted: +weighted.toFixed(3),
        directCount,
        directSeedCount,
        countAnchoredSeedCount,
        countBridgeSeedCount,
        chainSeedCount,
        chainMatchCount,
        triadSeedCount,
        triadMatchCount,
        seedIndexSeedCount,
        seedIndexMatchCount,
        consensusSeedCount,
      }
    })
    .sort((a, b) => b.score - a.score || b.patternSeeds - a.patternSeeds || b.stepSeeds - a.stepSeeds || a.number - b.number)
}

export function rankStepEvidence(evidence) {
  return (evidence || [])
    .filter(item => item.stepSeeds > 0)
    .map(item => ({
      ...item,
      score: +(item.stepSeeds * 6 + Math.min(item.stepMatches.length, 20) * 0.5 + item.patternSeeds * 1.5).toFixed(3),
    }))
    .sort((a, b) => b.score - a.score || b.stepSeeds - a.stepSeeds || b.patternSeeds - a.patternSeeds || a.number - b.number)
}

function evaluate(evidence, actual, method, maxNumber = 45) {
  const ordered = orderEvidenceByMethod(evidence, method)
  const picks = ordered.slice(0, 5).map(item => item.number)
  return {
    picks,
    hits: picks.filter(number => actual.includes(number)),
    expected: picks.length * 5 / maxNumber,
  }
}

function orderEvidenceByMethod(evidence, method) {
  if (method === 'pattern') return rankPatternEvidence(evidence)
  if (method === 'seed-step') return rankStepEvidence(evidence)
  return rank(evidence, method)
}

function immediateProofStrength(item) {
  const directPattern = item.directSeedCount || 0
  const step = item.stepSeeds || 0
  const chain = item.chainSeedCount || item.chainSeeds || 0
  const countBridge = item.countBridgeSeedCount || 0
  const triad = item.triadSeedCount || item.triadSeeds || 0
  const seedIndex = item.seedIndexSeedCount || item.seedIndexSeeds || 0
  const consensus = item.consensusSeedCount || 0
  return directPattern * 2 + step * 2 + chain * 2 + triad * 1.5 + seedIndex * 1.8 + countBridge + consensus
}

function filterImmediateRanked(ranked) {
  const strong = (ranked || []).filter(item => immediateProofStrength(item) >= 4)
  if (strong.length >= 5) return strong
  const medium = (ranked || []).filter(item => immediateProofStrength(item) >= 2)
  return medium.length >= 5 ? medium : (ranked || [])
}

function explainMisses(row, ordered, method) {
  const rankByNumber = new Map(ordered.map((item, index) => [item.number, index + 1]))
  const picks = new Set(ordered.slice(0, 5).map(item => item.number))
  return row.actual.filter(number => !picks.has(number)).map(number => {
    const evidence = row.evidence.find(item => item.number === number)
    const rank = rankByNumber.get(number) || null
    if (!evidence) return { number, rank, reason: 'No puzzle evidence found in this draw snapshot.' }
    if (method === 'pattern' && evidence.patternSeeds === 0) {
      return { number, rank, reason: 'No neighbor arithmetic proof for this number.' }
    }
    if (method === 'seed-step' && evidence.stepSeeds === 0) {
      return { number, rank, reason: 'No adjacent s-count proof for this number.' }
    }
    if (rank && rank > 5) {
      return {
        number, rank,
        reason: `Evidence exists but ranked below top 5 (pattern ${evidence.patternSeeds}, step ${evidence.stepSeeds}, puzzle ${evidence.puzzleSeeds}).`,
      }
    }
    return {
      number, rank,
      reason: `Low-weight evidence only (pattern ${evidence.patternSeeds}, step ${evidence.stepSeeds}, puzzle ${evidence.puzzleSeeds}).`,
    }
  })
}

function selectMethod(rows, maxNumber = 45) {
  if (rows.length < MIN_TRAINING_DRAWS) return null
  const methods = METHODS.map(method => {
    const evaluations = rows.map(row => evaluate(row.evidence, row.actual, method, maxNumber))
    return {
      method,
      hits: evaluations.reduce((sum, row) => sum + row.hits.length, 0),
      expected: evaluations.reduce((sum, row) => sum + row.expected, 0),
    }
  })
  methods.sort((a, b) => (b.hits - b.expected) - (a.hits - a.expected) ||
    METHODS.indexOf(a.method) - METHODS.indexOf(b.method))
  return methods[0]
}

export function analyzePuzzleBrain(draws, { windowSize = 100, directions, maxNumber = 45, buildBoxes } = {}) {
  if (!Array.isArray(draws) || draws.some(draw => !Array.isArray(draw) || draw.length !== 5 ||
    new Set(draw).size !== 5 || draw.some(n => !Number.isInteger(n) || n < 1 || n > maxNumber))) {
    throw new Error(`Puzzle brain requires draws of five distinct numbers from 1 to ${maxNumber}.`)
  }
  if (windowSize !== 'ALL' && (!Number.isInteger(windowSize) || windowSize < 1)) {
    throw new Error('Puzzle brain requires a positive window size or ALL.')
  }
  const duplicateTail = repeatedTailLength(draws)
  if (!directions || !Object.values(directions).some(Boolean)) {
    return { status: 'no-directions', duplicateTail, test: [], ranked: [] }
  }

  const start = Math.max(1, draws.length - TRAINING_DRAWS - TEST_DRAWS)
  const rows = []
  for (let i = start; i < draws.length; i++) {
    rows.push({
      drawNum: i + 1,
      evidence: puzzleBrainEvidence(draws.slice(0, i), { windowSize, directions, maxNumber, buildBoxes }),
      actual: draws[i],
    })
  }
  const test = []
  for (let index = Math.max(0, rows.length - TEST_DRAWS); index < rows.length; index++) {
    const training = rows.slice(Math.max(0, index - TRAINING_DRAWS), index)
    const selected = selectMethod(training, maxNumber)
    if (!selected) continue
    const row = rows[index]
    const ordered = orderEvidenceByMethod(row.evidence, selected.method)
    const picks = ordered.slice(0, 5).map(item => item.number)
    const hitsForRow = picks.filter(number => row.actual.includes(number))
    test.push({
      drawNum: row.drawNum,
      actual: row.actual,
      method: selected.method,
      picks,
      hits: hitsForRow,
      expected: picks.length * 5 / maxNumber,
      missed: explainMisses(row, ordered, selected.method),
    })
  }
  const training = rows.slice(-TRAINING_DRAWS)
  const selected = selectMethod(training, maxNumber)
  const boxes = asOfPuzzleBoxes(draws, windowSize, directions, buildBoxes)
  const evidence = analyzePuzzleBoxes(boxes, { maxNumber })
  const learnedRanking = selected ? rank(evidence, selected.method) : []
  const stepEvidence = rankStepEvidence(evidence)
  const patternEvidence = rankPatternEvidence(evidence)
  const countEvidence = evidence.filter(item => item.countSeeds > 0)
    .sort((a, b) => b.countSeeds - a.countSeeds || a.number - b.number)
  const hits = test.reduce((sum, row) => sum + row.hits.length, 0)
  const expected = test.reduce((sum, row) => sum + row.expected, 0)
  const supported = selected && learnedRanking.length >= 5 && selected.hits > selected.expected &&
    test.length === TEST_DRAWS && hits > expected
  const status = duplicateTail ? 'duplicate-data' : supported ? 'experimental' : 'insufficient-evidence'
  const rankingMethod = status === 'experimental' ? selected.method : 'pattern'
  const ranked = rankingMethod === 'pattern' ? filterImmediateRanked(patternEvidence) : stepEvidence
  return {
    status, duplicateTail, test, ranked, rankingMethod, boxes, stepEvidence, patternEvidence, countEvidence, selected,
    trainingDraws: training.length,
    testHits: hits,
    testExpected: expected,
  }
}
