import type { Trip } from './types'

const DAY = 86_400_000

export function createSampleTrip(): Trip {
  const now = Date.now()
  const ids = {
    rohan: 'm-rohan',
    priya: 'm-priya',
    arjun: 'm-arjun',
    meera: 'm-meera',
  }
  const all = Object.values(ids)

  return {
    id: 'sample',
    name: 'Manali Weekend – 4 Friends',
    isSample: true,
    members: [
      { id: ids.rohan, name: 'Rohan' },
      { id: ids.priya, name: 'Priya' },
      { id: ids.arjun, name: 'Arjun' },
      { id: ids.meera, name: 'Meera' },
    ],
    expenses: [
      {
        id: 'e1',
        title: 'Homestay in Old Manali (2 nights)',
        amount: 12000,
        paidBy: ids.rohan,
        mode: 'UPI',
        split: { type: 'equal', participants: all },
        createdAt: now - 3 * DAY,
      },
      {
        id: 'e2',
        title: 'Tempo traveller from Delhi',
        amount: 6800,
        paidBy: ids.priya,
        mode: 'UPI',
        split: { type: 'equal', participants: all },
        createdAt: now - 3 * DAY + 3_600_000,
      },
      {
        id: 'e3',
        title: "Breakfast at Johnson's Cafe",
        amount: 1450,
        paidBy: ids.rohan,
        mode: 'Cash',
        split: {
          type: 'exact',
          shares: {
            [ids.rohan]: 400,
            [ids.priya]: 350,
            [ids.arjun]: 450,
            [ids.meera]: 250,
          },
        },
        createdAt: now - 2 * DAY,
      },
      {
        id: 'e4',
        title: 'Beers at the riverside shack',
        amount: 1800,
        paidBy: ids.arjun,
        mode: 'Cash',
        split: {
          type: 'equal',
          participants: [ids.rohan, ids.priya, ids.arjun],
        },
        createdAt: now - 2 * DAY + 7_200_000,
      },
      {
        id: 'e5',
        title: 'Solang Valley activities',
        amount: 3200,
        paidBy: ids.meera,
        mode: 'UPI',
        split: { type: 'equal', participants: all },
        createdAt: now - 1 * DAY,
      },
      {
        id: 'e6',
        title: 'Dinner at Cafe 1947',
        amount: 2340,
        paidBy: ids.arjun,
        mode: 'Card',
        split: { type: 'equal', participants: all },
        createdAt: now - 1 * DAY + 5_400_000,
      },
    ],
    settlements: [],
  }
}

export function createEmptyTrip(): Trip {
  return {
    id: `trip-${Date.now()}`,
    name: 'New Trip',
    members: [],
    expenses: [],
    settlements: [],
  }
}
