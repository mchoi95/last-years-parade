# Last Year’s Parade

A deck-building game for one, playable in a phone browser: **https://mchoi95.github.io/last-years-parade/**

[Watch the trailer](https://mchoi95.github.io/last-years-parade/trailer.mp4) (79 seconds, with sound; it has fast flashing around 0:37–0:41).

![A line of antlered, winged and flowering animals marching past a poster at night](assets/icons/share.jpg)

It is New Year’s Eve. You lead a midnight parade of strange animals towards the clock tower, past everything the old year left lying about: the Unpaid Bill, the Sulk, the Thing You Said. The last thing in the way is the parade you led last year.

- **Cards grow the way you use them.** March first and they sprout antlers. The middle grows eyes, the back grows wings, and being held back brings on blossom. Each animal can grow twice and every growth does something different on every animal: 24 animals, 96 forms.
- **The final boss is your last run’s deck,** with the growths you gave it, standing where you used to stand it. Win or lose, this year’s parade becomes the next one.
- **Noise multiplies, Encores repeat.** Encores can set off Encores.
- **Nothing is hidden.** The forecast under the parade is worked out by the same code that then plays the march.

Progress is saved on the device after every march. Settings has a save code for moving it to another one. After the first visit the game works offline; on a phone, *Add to Home Screen* gives it the full screen and makes the browser less likely to clear the save.

## Running it

There is no build step.

```bash
node tools/serve.mjs 8123
```

Then open http://localhost:8123.

| | |
|---|---|
| `src/engine.js` | the march: a pure function from a line-up to what happens |
| `src/run.js` | a year: map, meetings, rewards, last year’s parade |
| `src/data.js` | every animal, growth, trinket, foe and event |
| `src/stage.js`, `gl.js`, `puppet.js`, `paint.js` | the street, in WebGL 2 |
| `src/battle.js`, `ui.js`, `main.js` | everything you touch |
| `src/sound.js` | the music in layers, and the sound effects |
| `tools/sim.mjs` | bots that play whole years, for balance: `node tools/sim.mjs 200 1` |
| `tools/fuzz.mjs` | checks that every forecast matches what then happens |
| `tools/pack.mjs` | rewrites `sw.js`; run it after changing any file the game loads |

## Credits

**Pictures.** Cut out, hand-coloured and rearranged from works in The Metropolitan Museum of Art’s Open Access collection, all public domain (CC0):

- the animals and most of the people: J. J. Grandville, wood engravings from 1842
- the city: Wenceslaus Hollar’s *Antwerp Cathedral* and *Proclamation of the Treaty of Munster*, the *Nuremberg Chronicle* (1493), and façade drawings by Franz Speth and an unknown German draughtsman
- wings and antlers: Wenceslaus Hollar
- flowers: Johanna Helena Herolt (poppy) and Pierre-Joseph Redouté (gloriosa)

**Sound.** The score is *Auld Lang Syne*, taken apart and hidden in every piece until midnight. It is played on the Versilian Studios [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) orchestra (organ sampled by Simon Dalzell and Ivy Audio) and the [VCSL](https://github.com/sgossner/VCSL) library, both CC0.

**Type.** Sancreek, Ultra, IM Fell Double Pica and Alegreya Sans, under the SIL Open Font License.
