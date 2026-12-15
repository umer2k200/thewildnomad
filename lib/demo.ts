import { siteSchema, type Media, type Point } from './model'
export const photo = (key: string, alt: string, mobile = 50, caption?: string): Media => ({
  id: key,
  kind: 'image',
  src: '/demo/' + key + '.webp',
  alt,
  mobile,
  caption,
})
const north = {
  ...photo(
    'north',
    'Sunlight on a bend above a glacial river',
    14,
    'A road at the edge of a valley',
  ),
  focus: 17,
}
export const poster = photo('hero', 'A motorcycle parked above a mountain road at sunset', 81)
const green = photo('green', 'A misty road through green mountain pastures', 75, 'After the rain')
const bridge = photo(
  'bridge',
  'A rider’s view across a suspension bridge',
  50,
  'The view from the handlebars',
)
const bike = photo('garage', 'Illustrative studio view of a black GS 150')
const common = { published: true, bikeId: 'gs150', body: '' }
// Independent, synthetic test segments. No claimed itinerary or GPS measurements.
function sample(x: number, y: number, h: number): Point[] {
  return Array.from({ length: 90 }, (_, i) => [
    x + (i - 45) * 0.0055 + Math.sin(i * 0.36) * 0.021,
    y + (i - 45) * 0.002 + Math.sin(i * 0.16) * 0.047,
    h + i * 2 + Math.round(55 * Math.sin(i * 0.12)),
  ])
}
export const demoSite = siteSchema.parse({
  bikes: [{ id: 'gs150', name: '2015 Suzuki GS 150', cover: bike }],
  rides: [
    {
      ...common,
      id: 'north',
      slug: 'northern-expedition',
      title: 'The Northern Expedition',
      region: 'Gilgit-Baltistan',
      cover: north,
      body: 'Fifteen days on my Suzuki GS 150. Three places from the ride through northern Pakistan, told in photographs and field notes.',
      start: '2025-06-01',
      end: '2025-06-15',
      days: 15,
      track: {
        id: 'illustration',
        segments: [
          sample(74.64, 36.32, 2100),
          sample(75.63, 35.3, 2250),
          sample(75.42, 36.85, 4480),
        ],
      },
      chapters: [
        {
          id: 'hunza',
          slug: 'hunza',
          title: 'Hunza',
          body: 'A thin strip of tarmac. A river, far below. In a wide photograph the motorcycle almost disappears. That’s the scale I want to keep in this journal.',
          media: [north],
          stop: { id: 's1', place: { id: 'hunza', name: 'Hunza', lon: 74.64, lat: 36.32 } },
        },
        {
          id: 'skardu',
          slug: 'skardu',
          title: 'Skardu',
          body: 'From above, the river splits into silver threads. I want a moment here for the light to change before the next photograph.',
          media: [photo('river', 'The braided river at dusk', 55, 'A study in blue hour light')],
          stop: { id: 's2', place: { id: 'skardu', name: 'Skardu', lon: 75.63, lat: 35.3 } },
        },
        {
          id: 'pass',
          slug: 'khunjerab',
          title: 'Khunjerab',
          body: 'The road to the pass is part of my fifteen-day ride. I’m keeping this page open for the original frames and the track from the climb.',
          media: [
            photo(
              'pass',
              'An empty road between snowy mountains',
              50,
              'Mountain study · illustrative frame',
            ),
          ],
          stop: {
            id: 's3',
            place: { id: 'khunjerab', name: 'Khunjerab', lon: 75.42, lat: 36.85, pass: true },
          },
        },
      ],
      expenses: [
        { id: 'a', category: 'Fuel', mine: 6200, group: 12400 },
        { id: 'b', category: 'Stays', mine: 8000, group: 16000 },
        { id: 'c', category: 'Food', mine: 4500, group: 9000 },
        { id: 'd', category: 'Other', mine: 1100, group: 2200 },
      ],
      litres: 24,
      closing:
        'The line on the map only tells part of it. I want to keep the time spent off the bike here, too.',
    },
    {
      ...common,
      id: 'hills',
      slug: 'green-ridges',
      title: 'The Green Ridges',
      region: 'Kashmir',
      cover: green,
      body: 'A study in green. A single frame for a shorter ride through the hills.',
      start: '2024-08-14',
      end: '2024-08-14',
      track: { id: 'illustration-2', segments: [sample(73.51, 34.38, 1620)] },
      chapters: [
        {
          id: 'ridge',
          slug: 'ridge',
          title: 'The ridge',
          body: 'I like how the road disappears into the mist at the far edge of this frame.',
          media: [green],
          stop: { id: 's4', place: { id: 'ridge', name: 'Ridge study', lon: 73.51, lat: 34.38 } },
        },
      ],
      expenses: [],
    },
  ],
  stories: [
    {
      ...common,
      id: 'bridge',
      slug: 'the-bridge',
      title: 'I was supposed to just cross it.',
      category: 'Essay',
      cover: bridge,
      storyboard: true,
      media: [
        bridge,
        photo('park', 'Parked at the edge of the bridge', 30),
        photo('crossing', 'A rider crossing the bridge above a mountain river'),
      ],
      body: 'I notice the bridge from the saddle. I park the bike.\n\nFor a moment the camera stays with the motorcycle. Then it looks down, past the edge of the bridge.\n\nI get back on and cross.',
    },
    {
      ...common,
      id: 'frame',
      slug: 'finding-the-bike',
      title: 'Find the motorcycle',
      category: 'Motorcycle notes',
      cover: north,
      rideId: 'north',
      chapterId: 'hunza',
      body: 'Look at the bend in the bottom left of the photograph. The motorcycle is barely bigger than a full stop.\n\nI like that distance. It leaves room for the road, the river below it and the snow above.\n\n## Two ways to look\n\nUp close, I’m interested in the things I carry. In the wide shot, I want to see how small the entire load looks against a mountain.',
      media: [{ ...poster, caption: 'Study for the cover of my journal' }],
    },
    {
      ...common,
      published: false,
      id: 'cost',
      slug: 'cost-to-ride-north',
      title: 'What it cost to ride north for 15 days',
      category: 'Travel costs',
      media: [],
    },
  ],
  entries: [
    {
      ...common,
      id: 'rack',
      slug: 'luggage',
      title: 'Rear carrier',
      kind: 'Luggage',
      cover: poster,
      x: 19,
      y: 34,
      rideId: 'north',
      body: 'A roll bag across the carrier, with a pannier on each side.',
      reason: 'Keep the weight low and the everyday essentials within reach.',
    },
    {
      ...common,
      id: 'motor',
      slug: 'engine',
      title: 'The engine',
      kind: 'Motorcycle',
      x: 54,
      y: 62,
      cover: bike,
      body: 'The heart of my 2015 Suzuki GS 150.',
    },
    {
      ...common,
      id: 'tyres',
      slug: 'tyres',
      title: 'Front wheel',
      kind: 'Tyres',
      x: 82,
      y: 69,
      cover: bike,
      body: 'A closer look at the spoked front wheel.',
    },
  ],
  plans: [
    {
      ...common,
      id: 'valley',
      slug: 'upper-valley',
      title: 'Upper valley',
      cover: green,
      place: { id: 'valley', name: 'Upper valley', lon: 74.76, lat: 35.58 },
      body: 'I’d like to photograph the last bend before the tree line.',
      season: 'Autumn',
    },
  ],
})
