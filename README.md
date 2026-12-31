# Chalo Karachi · چلو کراچی

A 3D driving game through Karachi that runs in the browser. Take a rickshaw, a little hatchback, a 4x4 or a W-11 minibus from Sea View up through Clifton and Saddar to Mazar-e-Quaid, and back to the beach in time for chai.

**[Play it in your browser](https://usamaabdulmannan.github.io/Jeep-Game/)**

[![Chalo Karachi](public/cover.jpg)](https://usamaabdulmannan.github.io/Jeep-Game/)

## Play

- **Rally**: twelve timed checkpoints. Follow the red line on the map. Your best time is saved for each ride.
- **Free drive**: no clock. Find the landmarks, drive on the beach, and collect 24 hidden cups of chai.

| | Keyboard | Gamepad |
|---|---|---|
| Drive and steer | WASD or arrow keys | Triggers and left stick |
| Handbrake | Space | A |
| Horn | H | X |
| Map | M | Back |
| Camera | V | Y |
| Recover | R | B |
| Ride, time of day, sound | C, T, N | |
| Pause | Esc | Start |

Drag to look around. Phones and tablets get on-screen controls; landscape works best.

## The city

The map squeezes about 13 km of Karachi into 2.6 km, using real coordinates for the landmarks and the main roads. You'll find Mazar-e-Quaid, Teen Talwar, Do Talwar, Frere Hall, Empress Market, the KMC Building, Merewether Tower, Habib Bank Plaza, Mohatta Palace, Abdullah Shah Ghazi's shrine, Masjid-e-Tooba, the National Stadium, Native Jetty Bridge and the port at Keamari. Side streets, shops and ordinary buildings are invented, and landmark models are simplified.

Everything is generated in code when the page loads: buildings, vehicles, truck art, shop signs, sky, sea and sound. There are no image, model or audio files in the game.

## Run it locally

Needs Node 20 or newer.

```
npm install
npm run dev      # http://localhost:5199
npm run build    # writes the site to docs/
```

| Where | What |
|---|---|
| `src/city.js` | Roads, landmarks, districts and checkpoints |
| `src/world/` | Terrain, road network, buildings, landmarks, props, sky and sea |
| `src/vehicles/` | Vehicle models, driving physics and traffic |
| `src/ui/` | Maps, input and sound |
| `test/autopilot.js` | Drives the whole rally without rendering, for testing changes |

## Credits

Inspired by [Dune Rover](https://hitesh-munwani.github.io/dune-rover) by Hitesh Munwani. The code and artwork here are original. Built with [three.js](https://threejs.org), with the fonts [Lalezar](https://fonts.google.com/specimen/Lalezar) and [Baloo Bhaijaan 2](https://fonts.google.com/specimen/Baloo+Bhaijaan+2) (SIL Open Font License).

Released under the [MIT License](LICENSE).
