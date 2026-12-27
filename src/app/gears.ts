/** German road-legal units use internal gears 2..4 but show them as 1..3 on their own display. */
const isRoadLegal = (name: string) => /^(TDE|TAT)/.test(name)

/** The owner's scooter has three gears. Units with more still get a column for every gear they report. */
export const expectedGears = (name: string): number[] => (isRoadLegal(name) ? [2, 3, 4] : [1, 2, 3])

export const gearLabel = (gear: number, name: string): string => String(isRoadLegal(name) ? gear - 1 : gear)
