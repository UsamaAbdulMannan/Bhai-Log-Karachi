# Bhai Log Karachi · بھائی لوگ کراچی

A 3D driving game through the real map of Karachi, in your browser. Pick a bike or a car and set off from a dug-up University Road in Gulshan, past Mazar-e-Quaid and through Saddar and Clifton to Sea View, with W-11 and W-25 buses, wall chalking, billboards, dacoits, police and a lot of khaday on the way.

**[Play it in your browser](https://usamaabdulmannan.github.io/Bhai-Log-Karachi/)**, on a computer or a phone.

[![Bhai Log Karachi](public/cover.jpg)](https://usamaabdulmannan.github.io/Bhai-Log-Karachi/)

## Play

- **Start Game: missions**. Three to begin with, told with a scene, a plan and a twist: *Nihari Express* (easy), *Mobile Nikaal* (medium) and *Seth ki Civic* (hard). Clear one to open the next. They mix deliveries, chases, police, a race and checkpoints; what to do now is always at the top of the screen, and J opens it. What you spend on a mission comes out of your own pocket.
- **Pick a maker, then a model**: Honda (CB 150F, CG 150, CB 125F, CG 125, Pridor, CD 70, Civic RS, City, HR-V), Suzuki (GD 110S, GS 150, GR 150, Alto, Cultus, Swift, Every), Toyota (Corolla, Yaris, Fortuner, Hilux Revo), BYD (Atto 3, Seal, Shark 6) and Haval (Jolion, H6). Every one is sold in Pakistan, and each reaches the top speed it is listed with. Press C to change while playing.
- **Traced from the makers' own photos**: each car and bike is a set of lines measured off official pictures (`src/data/autos/`, `src/data/bikes/`), sculpted and painted by code. No photo or logo file is used. The same cars fill the traffic.
- **Free Ride**: no missions and no clock. Roam, shop, find the landmarks, ride on the beach, and collect 24 hidden cups of chai.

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
| **Jump** (on foot) | **Space** | |
| Punch, kick, slap | Z, X, G | |
| Torch, once you buy one | L | |
| The mission: start again or leave | J, or tap it | |
| **Call a Bykea** (on foot) | **Y** | |
| Go into a shop, hand over phone and cash, pay a challan | E | |
| Buy from a menu, try first | 1 to 9, Shift + 1 to 9 | |
| Your pocket | I | |
| Map (drag to move, scroll or pinch to zoom), camera, recover | Q, V, R | Back, Y, B |
| Garage, time of day | C, T | |
| Sound: all, music only, off | N | |
| Pause | Esc | Start |

Phones and tablets get a steering pad and Race, Brake, Rev and Horn buttons, and a joystick with Punch, Kick, Slap, Run and Jump on foot. The game plays in landscape only: held upright, it asks you to turn the phone. Drag anywhere else to look around.

**Smooth on slower machines**: only what you can see nearby is drawn in full. If a device still cannot keep up, the game lowers the sharpness a step at a time, and raises it again when it can.

## The city

- **Roads and coast** come from OpenStreetMap at a quarter of true scale: about 40 km of main roads and 30 km of secondary roads. Lanes, shops and ordinary buildings are invented.
- **About 150 named places**: every famous building carries its name, is marked on the map, and is announced in the corner as you come near and when you arrive. Among them the National Museum, Sindh High Court, Karachi Port Trust, Port Grand, St. Patrick's Cathedral, Karachi Cantt Station, the zoo, the PAF and Maritime museums, Zainab Market, Tariq Road, the Dolmen, Atrium, Ocean, Forum, Millennium and Lucky One malls, the universities on University Road, and Jinnah International Airport. Their positions come from OpenStreetMap, moved to the nearest free plot; their shapes are simplified.
- **Gulistan-e-Johar**: Johar Mor, Johar Chowrangi, Kamran Chowrangi, Perfume Chowk and Pehlwan Goth on their real road lines, and on past Drigh Road to Star Gate and the airport, which stands nearer than the real one.
- **Sindhi Muslim Food Walk**: the car-free street that opened in SMCHS Block A in November 2026, with its winged sign, strung lights, benches and stalls. Twelve restaurants known in SMCHS line it; the order they stand in is invented.
- **Landmarks**: Mazar-e-Quaid, Teen Talwar, Do Talwar, Frere Hall, Empress Market, the KMC Building, Merewether Tower, HBL Plaza, Mohatta Palace, Abdullah Shah Ghazi's shrine, Masjid-e-Tooba, the National Stadium and more. They are simplified models.
- **Greenery** only where there is some: the parks, and parts of Shahrah-e-Faisal, Club Road and the sea front. Other medians are bare concrete and dust.
- **Roads outside Clifton and DHA** have potholes, cracks, patches and gutka stains. Hit a deep one fast and it costs you speed and knocks a bike off line. The worst stretches are dusty, with less grip, until it rains.
- **University Road** is dug up down the middle for the BRT Red Line, with barriers, diggers and half-built stations.
- **Weather**: clear, cloudy, light rain, heavy rain, dust storm and fog. Only heavy rain floods the streets.
- **People** walk, chat, smoke, chew and spit gutka, and shout at you if you hit them. A few bike riders smoke or spit as they go, and somebody passing will call them jahil for it. Punch, kick or slap someone, three ways each and never the same one twice running on the same person, and he may well hit back. Run into people and most of them answer back in their own words; some get up and come to settle it, one may blame the wrong man, and only a few ring 15. People looking on have plenty to say as well (`src/people/lines.js`). Knock a bike hard and its riders come off.
- **Muhammad Ali Society**: Yunus Tabba Circle, Systems Limited in Sumya Business Avenue, Marina Executive Tower with Paysys Labs on the sixth floor (take the lift), and some twenty of the real shops around them.
- **Neighbourhoods that look like themselves**: painted row homes, bungalows, yellow-stone portions, flats with rounded balconies, two-tone towers, plazas, godowns, schools and masjids, mixed differently in every area. Around the National Stadium stand the Aga Khan University Hospital, Liaquat National Hospital, PTV Karachi Centre, the Expo Centre and the Civic Centre, simplified and near their true places.
- **Shahrah-e-Faisal**: CDC House, Folio3, ibex, FTC, Caesar's Tower, Port Way, Fortune Tower and more, near their true places. The road runs on to the National Highway and the FAST campus, over a much shorter distance than the real one.
- **Other people's vehicles**: stand beside a slow or stopped bike or car and press F. The owner objects, somebody rings 15, and your own ride waits where you left it.
- **Five wanted stars**: each star brings another police mobile, four bring roadblocks, five bring the Rangers. Lose them, pay the challan, or at four stars spend a while in the thana.
- **Homes**: rest at your flat in Gulshan, or buy five more, to heal, move the clock on and save. Continue on the first screen brings you back.
- **Dine in or take away**: every food shop asks. Dine in and you sit at a table and eat what you ordered; take away goes in your pocket.
- **I.I. Chundrigar Road**: HBL Plaza, MCB Tower, UBL's head office, the State Bank, National Bank, Pakistan Stock Exchange, the old Chartered Bank, the GPO, Uni Tower, State Life and the City Station, simplified and mostly within about 40 m of their true places at the game's scale.
- **Handling**: bikes turn by leaning, cars share their tyres' grip between turning and braking, the weight moves on the springs, and traffic overtakes. `node test/handling.mjs` prints the numbers for any ride.
- **Your own songs**: open Music on the first screen and add song files from your phone or computer. They play on the radio with the rest, and stay in your browser: nothing is uploaded.
- **How to play**: a button on the first screen opens a chart of every control, for keyboard and phone.
- **Look up**: hold U, or drag the screen upwards, to see the tops of the towers and the clouds.
- **Dacoits** slap a rider before asking for the phone. Hand it over and you reach into your pocket, take out the phone and the cash, and he puts them in his.
- **Bykea**: on foot, press Y or tap Call Bykea. A rider in a green Bykea helmet comes to you; pick a place, pay, and ride behind him.
- **Public transport**: 78 bus stops with people waiting. Wave down a rickshaw, the red Peoples Bus, a W-11 or a W-25, pay the fare, pick a place, and get off anywhere or sleep till you arrive. The view can be from behind, the roof or the window. The places each one serves are made up for the game, not its real route.
- **Railway**: trains on the real lines. Where a line would run along a road at this scale, it passes underneath.
- **Traffic lights and traffic police** stand on the main roads only. Vehicles stop on red, and jumping a signal in front of an officer costs a Rs 200 challan.
- **The uneven city**: Lyari, Korangi, SITE and similar areas have kachra kundis, litter, tarpaulin huts and dusty air. DHA, Clifton, Cantt and Shahrah-e-Faisal have flower beds, benches and smooth roads.
- **Watch demo** plays a short tour by itself on the bike or car you picked: day, rain, sunset and night, famous places, and a stop to eat. Any key or tap ends it and hands you the controls. **Start at** lets you pick where to begin, from a list or anywhere on the map.
- **Opening scene**: a moving comic cover with a man spitting gutka, a camel at Sea View, dacoits, a laughing Chhipa sahab and a police officer asking a rider for chai pani, drawn for the game by `tools/paint-opening.html` and `tools/draw-people.mjs`. It moves in layers while the city loads. Each picture has its own sound (`tools/opening.js`): waves and camel bells, the pichkari, the dacoits' bike, a siren and a whistle, over the radio's own song, which plays on into the game.
- **Kababjees Fried Chicken**: three branches with the counter, menu and seating. Order at the counter.
- **Colours**: every bike and car comes in the colours its maker sells in Pakistan. Pick one on the start screen or after choosing a ride in the garage.
- **Money and shops**: you start with Rs 50,000, and missions, chai cups and bundles lost on the road add to it. Every shop is open, with real shelves full of its own goods. Food and medicine restore health and energy; you can also buy clothes, shoes, a haircut, a helmet or a new colour for your ride, and keep other things in your pocket. Press Try to test something before you pay.
- **Imtiaz, Chase Up and Kifayah**: walk the aisles, fill your trolley and pay at the tills. Leaving without paying brings the police.
- **Tuning garages**: drive in and fit an engine stage, exhaust, brakes, tyres, rims, rim colour, suspension, neon or a pressure horn. Try any part on your own ride first; each one changes how it looks, sounds or drives.
- **Lights and lamps**: vehicle lights are off by day and on from the evening, brake lights always work, and at night the street lights work on some stretches and are dead on others.
- **Dacoits** in masks ride CG 125s and rob people at gunpoint, sometimes you. Hand over your phone and cash, fight back or get away. Knock their bike down to take the money back.
- **Police** come with a siren when someone you ran into rings 15. Stop and pay the challan, or lose them.
- **Deadly hits**: run into a bike or a scooter at more than 60 km/h and its rider dies. The crowd closes in, the police arrest you, and a mission is failed.
- **Foodpanda riders** in the pink shirt and helmet, with the box on the back. Now and then one pulls up and hands somebody their food.
- **Talking**: lips move while people speak, in the mission scenes and on the street.
- **Damage**: a vehicle you hit is dented where you hit it, by how hard: a touch leaves a scratch, a fast crash folds the metal, puts out the lamps and can leave it steaming at the roadside.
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
| `src/world/stalls.js` | The stalls and boards at mission stops |
| `src/world/real.js`, `src/world/famous.js` | The real buildings, their plots and their names |
| `src/ui/` | Maps, input, sound, radio and your own songs |
| `tools/build-map.mjs` | Turns OpenStreetMap data into `src/data/karachi.json` |
| `tools/areas.js`, `src/areas.js` | Borders and names of Karachi's areas for the map: 55 areas with their blocks, phases and quarters, from OpenStreetMap places, landuse and administrative outlines (lat 24.765 to 24.955, lon 66.945 to 67.155) |
| `src/world/interior.js`, `src/world/bigrooms.js`, `src/world/stores.js` | Shop rooms, the supermarkets and garages, and where they stand |
| `src/data/autos/`, `src/vehicles/autobody.js`, `src/vehicles/autoskin.js` | The traced cars: outlines, body shape and paint |
| `tools/build-autos.mjs`, `tools/build-bikes.mjs`, `tools/build-vehicles.mjs`, `tools/build-gear.mjs`, `tools/build-people.mjs` | Sculpt and pack the 3D models |
| `tools/paint-ads.html`, `tools/paint-faces.html`, `tools/compose.html` | Paint the billboards, posters and faces; compose the songs (dev server only) |
| `tools/film.mjs` | Films "Watch demo" frame by frame into an .mp4, with the game's own sound |
| `tools/opening.html` | Makes the sound of the opening pictures, `public/title/opening.mp3` (dev server only) |
| `test/sweep.js` | Goes through every ride, shop, place, job and kind of weather looking for errors |
| `src/missions.js`, `src/story.js` | The missions, their scenes and screens; the steps they are made of |
| `test/missions.js` | Plays every mission from scene to last handshake with the real physics, traffic and police |

### Android app

`android/` wraps the built site in a small app that plays offline, full screen and in landscape, on Android 8 or newer. It needs a JDK and the Android SDK (build-tools 36.0.0, platform android-36), and no Gradle:

```
npm run build
JAVA_HOME=... ANDROID_HOME=... bash android/build.sh 1 1.0    # version code, version name
```

The first run makes a signing key in `android/keys`, which stays out of git. Keep it: an update installs over the old app only if it is signed with the same key.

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

The roads of Gulistan-e-Johar in `src/city.js` and the positions in `src/world/famous.js` were read from OpenStreetMap in the same way, as far as 24.965 N and 67.165 E.

## Credits and licences

- **Map data** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). `src/data/karachi.json` is derived from it and stays under the ODbL.
- **People** start from the CC0 [MakeHuman](http://www.makehumancommunity.org) base mesh, with its CC0 skins and hair. Beards, moustaches and eyebrows are painted on by `tools/paint-faces.html`.
- **Surface photos** (asphalt, plaster, stone, sand, grass) are CC0, from [Poly Haven](https://polyhaven.com).
- **Shouts** are CC0 recordings. Crashes (`src/ui/crash.js`), engines, horns, sirens, gunshots, rain and thunder are synthesised, and the radio is original music.
- **Fonts**: Lalezar, Baloo Bhaijaan 2, Noto Nastaliq Urdu, Montserrat, Bebas Neue and Pacifico, under the SIL Open Font License.
- Built with [three.js](https://threejs.org). Inspired by [Dune Rover](https://hitesh-munwani.github.io/dune-rover) by Hitesh Munwani.

This is a free fan project. Brand, party and hospital names on billboards belong to their owners, who have not endorsed it. The portraits of public figures are drawn illustrations and imply no support for or by anyone.

The code is released under the [MIT License](LICENSE).
