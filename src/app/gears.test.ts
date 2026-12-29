import { expect, it } from 'vitest'
import { expectedGears, gearLabel } from './gears'

it('shows the gears of the owner as the scooter numbers them', () => {
  expect(expectedGears('T1XXXXXXXX')).toEqual([1, 2, 3])
  expect([1, 2, 3].map((gear) => gearLabel(gear, 'T1XXXXXXXX'))).toEqual(['1', '2', '3'])
  // Only the beginning of the name tells the model, the rest is a number.
  expect(expectedGears('T1XXTDEXXX')).toEqual([1, 2, 3])
})

it.each(['TDEXXXXXXX', 'TATXXXXXXX'])('counts from the second internal gear on a road-legal scooter (%s)', (name) => {
  expect(expectedGears(name)).toEqual([2, 3, 4])
  expect(expectedGears(name).map((gear) => gearLabel(gear, name))).toEqual(['1', '2', '3'])
})
