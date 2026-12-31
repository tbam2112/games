# Splat in the Park: spec sheet

Status: steps 1 and 2 of the build plan are done. The real game is in `ParkSplat/`; make changes there. The prototype is kept as
a reference and for its animation viewer. No phone app code exists yet.

Battleship with birds, for the iPhone Duo. You hide things in your park, then take turns sending birds to poop on
squares in the other park. Cover every square of something and you've **ruined its day**.

## Links and files

| What | Where |
|---|---|
| Working artifact (game + testing tools) | https://claude.ai/artifact/XU1y3RRhELTGdp6UHcAxJW |
| Shareable demo (game + view settings only) | https://claude.ai/artifact/RQw7Y7trYuZULrVegwxBXF |
| **The game** | `ParkSplat/web/`, tests in `ParkSplat/tests/` |
| Prototype: rules, board, layout | `prototypes/park-splat/index.html` |
| Prototype: birds and scenes | `prototypes/park-splat/anim.js` |
| Prototype demo builder | `prototypes/park-splat/make_demo.py`, writes `prototypes/park-splat-demo/` (never edit that by hand) |
| Branch | `claude/amazing-bell-uv1z6e` |

Both artifacts are updated separately. The demo only changes when it is rebuilt and updated on purpose.

## Screen layout (decided)

- Made for the Duo half folded like a laptop: one half upright, one half flat.
- **Flat half:** their park, all game, with the bird buttons under it. Every tap happens here. It never swaps between turns.
- **Upright half:** sky, message, your park as a smaller lettered grid, and silhouettes of what is still hiding in theirs.
- Your shots fall over the hinge onto the flat half. Their shots land on your grid on the upright half.
- Setup is the one exception: you place your things on the flat half, then "Open the park" moves your park up top.
- Same layout on every device. View settings: Laptop fold, Straight on, Fill screen.

## Rules (decided)

- Grid: 10 columns (A-J) by 6 rows (1-6). One shot per turn, then the other side goes. A hit does not earn another turn.
- Nothing is smaller than 2 squares. Things can be turned. First to ruin all five wins.

| Thing | Size |
|---|---|
| Picnic | 2x2 |
| Bench (three people) | 3x1 |
| Hot dog cart | 2x1 |
| Dog walker | 2x1 |
| Stroller | 2x1 |

| Bird | Droppings | Uses |
|---|---|---|
| Robin | 1, on the chosen square | Every turn |
| Geese | 3 in a V, can face four ways | 1 at the start |
| Pigeons | 3 at random in a 3x3 patch | 1 at the start |

- **Refill:** every 8 turns each, both sides get one more geese and one more pigeons. Unused ones are kept, no limit.
- Droppings that would land off the grid are lost.
- **A hit never says what was hit.** Only the splat shows: red burst for a hit, plain for a miss.
- The thing is revealed only when its last square is covered.

### Walking stroller (optional, off by default)

- Moves once per round, only while it has not been hit.
- Forward or backward: 1 or 2 squares in a straight line.
- Turning: one end stays put, the other swings to a connecting square.
- Never enters or crosses a square with poop on it, or another thing.

### Computer opponent

- After a hit it tries the squares next to it. Otherwise it picks at random in a checkerboard pattern.
- With no open hits it has a 30% chance each turn of using a flock it holds. There are no difficulty levels.

## Animation (decided)

- Order: birds fly, droppings land, splats show, and only then a day-ruined scene if something was finished. Tap to skip.
- No frozen dropping above the square and no close-up on an ordinary hit.
- Robin: flaps in bursts. Geese: goggles and red scarves, dive in formation, drop, climb away. Pigeons: flock in, hover,
  drop, scatter in random directions.
- **Scene lines never mention a bird.** They are only about the ruined day.

| Scene | What happens | First line | Leaving line |
|---|---|---|---|
| Picnic | Bundle up the blanket and go | Well, lunch is ruined. | Let's just go home. |
| Bench | Umbrella up, all three leave | Oh, for Pete's sake! | This park's a mess. I'm going home. |
| Hot dog cart | Tosses a hot dog, flips sign to CLOSED | Nobody's eating that. | That's it. We're closed. |
| Dog walk | Dog shakes it off onto the owner | You've got to be kidding me. | We're going home and you're taking a bath. |
| Stroller | Baby giggles ("Hee hee hee!"), hood goes up | My good hat! | Let's just go home and take a nap. |

Flights last 2.3 to 4.1 seconds, scenes 7 to 7.4. Style: flat cartoon with shading, sunny park, bird's-eye boards.

## Tried and dropped (don't bring back unasked)

- Seagull: too coastal. Replaced by the robin.
- Hawk scout that lit up a row or column.
- Slow-motion close-up on every hit: gave away what was hit.
- Aiming on the upright half, and swapping the flat half between turns.
- Single-square things. Geese with 5 droppings; pigeons with 6 in a 5x5 patch.

## Notes for the iPhone app

- Inner screen: 7.6 inches, 1878 x 2670 at 430 ppi (Apple's specs). Each half works out to about 1878 x 1335.
- Apple's hinge API (`DeviceHinge` in SwiftUI) needs iOS 27.1 or later. Replies on Apple's developer forum advise laying
  out around the fold with `GeometryProxy.reservedRegions(kind: .division)`, not the hinge angle. Check the current docs.
- .NET can reach the fold: the .NET 10 iOS 27.2 kit (`Microsoft.iOS.Ref.net10.0_27.2`) includes `UIHinge`,
  `UIHingeInteraction` and `UIView.GetReservedRegions`. Seen in the package, not yet run.
- In Safari 27.1 the web fold features are reported to be behind developer flags, so the website can't rely on them.

## Build plan (agreed; steps 1 and 2 done, step 3 next)

Platforms: iPhone, Android and web. **One web game, wrapped in a .NET MAUI app for the phones.**

- The game stays HTML/JS, so the approved animations and layout carry over as they are. The website is those files.
- A new MAUI app shows the same files, bundled for offline play, with `HybridWebView`. Small native parts tell the
  game where the fold is and handle vibration, saving and pausing.
- Separate app from `MobileGames`, so it can have its own name, icon and store page.
- Trade-off: rules stay in JavaScript, not C# in `GamesCore`, because the website has to run them too.

Steps:
1. **Done.** Split the page into rules, computer player, screen and animation files, with automated rules tests. Add saving a
   game in progress and a mute button. Same look and play.
2. **Done, not hosted yet.** Website version, installable and playable offline.
3. MAUI app for Android and iPhone running those files.
4. Duo support: lay out around the real fold; one-screen layout for ordinary phones.
5. Try on the iPhone Duo simulator and real devices, then polish sound, icon and store pages.

Two-player comes after this and needs its own design.

Building: the iPhone version needs a Mac with Xcode 27.1 or later (the user has a MacBook Air). GitHub's `xcode-27`
machines list Xcode 27.1 and an iPhone Duo simulator, so they can do automatic builds.

## Open

- [ ] Try it on a real iPhone Duo: reach, wobble, and whether the upright grid is big enough to read.
- [ ] Two-player: same room, online or both. Not designed.
- [ ] Where to host the website. It needs an https address; any plain file host works, also in a subfolder.
- [ ] On a wide full screen (Duo size) the sky art shows mostly trees. Fix with the Duo layout in step 4.
- [ ] Final name. "Splat in the Park" is a working title.
- [ ] More animation polish, from watching the motion. It was mostly checked as still frames.
- [ ] Sound is simple beeps. The game has a mute button; the shared demo doesn't until it is updated.
- [ ] Game length: computer-played test games mostly ran 25 to 40 turns each. Real players not measured.

## Checked so far

- Full games play through in Chromium at phone and desktop sizes.
- All six rows show in 630 combinations of window size, view and game stage in Chromium, and at 6 sizes in WebKit
  (Safari's engine).
- Stroller moves: 20,000 random boards, no illegal move. That test ran on the first version of the rules code, which
  has not changed since.

## Working on it

Files in `ParkSplat/web/js/`: `rules.js` (rules, no screen), `computer.js`, `store.js` (saving), `sound.js`, `art.js`
(pictures), `anim.js` (birds and scenes), `screen.js` (drawing), `main.js` (turns and taps), `install.js` (installing and
offline). Fonts are bundled (Figtree and Grandstander, Open Font License).

1. In `ParkSplat/`: `npm start` serves the game at http://localhost:8080, `npm test` runs the rules tests (Node 22, no
   installs). Opening `index.html` straight from disk won't work, because the page uses JavaScript modules.
2. A shot is worked out and saved before it is acted out, so closing the game mid-flight can't lose or replay a turn.
3. `Anim.sceneFrame(ctx, w, h, key, seconds, {})` draws any single scene frame. The prototype's "Watch an animation"
   buttons play its own copy of `anim.js`; copy changes across if you use it.
4. After changing anything in `web/`, run `npm run stamp`. It updates the offline copy's file list and version in
   `sw.js`; without it, players who already have the game keep the old one. `npm test` fails if you forget.
5. Players get a new version the second time they open the game after it is released.
6. Update the shared demo only when asked.
