# Chalo Karachi · چلو کراچی

A 3D driving game through the real map of Karachi, in your browser. Pick a bike or a car and head from Sea View up through Clifton and Saddar to Mazar-e-Quaid, past W-11 and W-25 buses, wall chalking, billboards and a lot of khaday.

**[Play it in your browser](https://usamaabdulmannan.github.io/Jeep-Game/)**, on a computer or a phone.

[![Chalo Karachi](public/cover.jpg)](https://usamaabdulmannan.github.io/Jeep-Game/)

## Play

- **Rally**: twelve timed checkpoints. Follow the red line on the map. Your best time is saved for the bike and the car.
- **Free ride**: no clock. Find the landmarks, ride on the beach, and collect 24 hidden cups of chai.

| | Keyboard | Gamepad |
|---|---|---|
| Go | W or ↑ | Right trigger |
| Steer | A D or ← → | Left stick |
| **Stop dead** | **Space** | A |
| Go backward | S or ↓ | Left trigger |
| **Next song** | **M** | D-pad up |
| Weather | B | |
| Horn | H | X |
| **Get off or on** | **F** | |
| Walk | WASD or arrows | Left stick |
| **Run** | Tap **Shift** to switch on or off, or hold it | Hold A |
| Punch, kick | Z, X | |
| Go into a shop, order | E, then 1 to 6 | |
| Map, camera, recover | Q, V, R | Back, Y, B |
| Bike or car, time of day | C, T | |
| Sound: all, music only, off | N | |
| Pause | Esc | Start |

Phones and tablets get a steering pad and Race, Brake, Rev and Horn buttons, and a joystick with Punch, Kick and Run on foot, in portrait or landscape. Drag anywhere else to look around.

## The city

- **Roads and coast** come from OpenStreetMap at a quarter of true scale: about 40 km of main roads and 30 km of secondary roads. Lanes, shops and ordinary buildings are invented.
- **Landmarks**: Mazar-e-Quaid, Teen Talwar, Do Talwar, Frere Hall, Empress Market, the KMC Building, Merewether Tower, Habib Bank Plaza, Mohatta Palace, Abdullah Shah Ghazi's shrine, Masjid-e-Tooba, the National Stadium and more. They are simplified models.
- **Roads outside Clifton and DHA** have potholes, cracks, patches and gutka stains, and you will feel them.
- **Weather**: clear, cloudy, light rain, heavy rain, dust storm and fog. Only heavy rain floods the streets.
- **People** walk, chat, smoke, spit gutka and shout at you if you hit them. Punch someone and he may well hit back. Knock a bike hard and its riders come off.
- **Shops** that sell food, medicine and groceries are open: walk in, order at the counter, and it restores your health and energy. Rally stops and chai cups earn rupees.
- **Traffic** includes CD 70s, electric scooties, rickshaws, W-11 and W-25 coaches, the red and pink Peoples Buses, trucks and Chhipa ambulances.

## Run it locally

Needs Node 20 or newer.

```
npm install
npm run dev      # http://localhost:5199
npm run build    # writes the site to docs/
```

| Where | What |
|---|---|
| `src/places.js`, `src/city.js` | Landmarks, districts and checkpoints |
| `src/world/` | Terrain, roads, buildings, landmarks, ads, weather, sky and sea |
| `src/vehicles/`, `src/people/` | Vehicles, physics and traffic; the crowd and its animation |
| `src/ui/` | Maps, input, sound and radio |
| `tools/build-map.mjs` | Turns OpenStreetMap data into `src/data/karachi.json` |
| `tools/build-vehicles.mjs`, `tools/build-people.mjs` | Sculpt and pack the 3D models |
| `tools/paint-ads.html`, `tools/compose.html` | Paint the billboards and posters; compose the songs (dev server only) |
| `test/autopilot.js` | Drives the whole rally without rendering, for testing changes |

The map data is the result of this [Overpass](https://overpass-api.de) query:

```
[out:json][timeout:50];
(
 way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"](24.77,66.94,24.93,67.12);
 way["natural"="coastline"](24.74,66.88,24.93,67.16);
 way["railway"="rail"](24.80,66.96,24.93,67.12);
);
out geom tags;
```

## Credits and licences

- **Map data** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). `src/data/karachi.json` is derived from it and stays under the ODbL.
- **People** start from the CC0 [MakeHuman](http://www.makehumancommunity.org) base mesh.
- **Surface photos** (asphalt, plaster, stone, sand, grass) are CC0, from [Poly Haven](https://polyhaven.com).
- **Shouts and crash sounds** are CC0 recordings. Engines, horns, rain and thunder are synthesised, and the radio is original music.
- **Fonts**: Lalezar, Baloo Bhaijaan 2, Noto Nastaliq Urdu, Montserrat, Bebas Neue and Pacifico, under the SIL Open Font License.
- Built with [three.js](https://threejs.org). Inspired by [Dune Rover](https://hitesh-munwani.github.io/dune-rover) by Hitesh Munwani.

This is a free fan project. Brand, party and hospital names on billboards belong to their owners, who have not endorsed it. The portraits of public figures are drawn illustrations and imply no support for or by anyone.

The code is released under the [MIT License](LICENSE).
