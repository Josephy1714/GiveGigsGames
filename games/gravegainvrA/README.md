# GraveGain vrA

Open `games/gravegainvrA/index.html` through the repository's static server for desktop testing. Run `npm run serve` from the repository root and use the **Play on screen** button. For Quest 2, serve the same path over HTTPS, open it in Meta Quest Browser, and select **Enter VR**.

- **Quest** — Each trigger fires that hand's gun. Hold each shield in a bolt's path. Tap that hand's grip just before contact and angle the shield toward the attacker to return the bolt.
- **Desktop** — Aim with the pointer and fire with left click (every gun fires). Hold right click or Space to guard every shield. Move the pointer toward the shooter to angle the shields.
- **Arsenal** — Any weapon in any hand, picked in the menu: Pistol (11 fast light rounds), Revolver (6 slow heavy rounds), Buckler (small, hard returns), Kite Shield (large, soft returns).
- **Mobile** — Drag across the arena to move the reticle; hold Fire to keep shooting at that aim point, or tap the arena to aim and fire once. Hold Shield with one thumb while aiming with the other. Raise it just before impact to reflect.
- **Stationary comfort mode** disables forward motion while keeping combat and timing intact.

The pistol reloads automatically after eight shots. Before a run, open **Run modifiers** to combine options and preview their score multiplier. God Mode and One-Hit Death are mutually exclusive. Each combination has its own local best score.

Enable **Shield practice** before entering VR or playing on screen. Aim your shield toward the central guard and wait for **DEFLECT NOW**. The drill ends after three timed deflections and keeps scored records intact.

Use **Pause**, **P**, or **Escape** on screen. Switching away from the page also pauses play. In VR, interruptions that hide or blur the immersive session pause the run. Return to the game and pull the right trigger to resume.

Flankers have spiked armor and step sideways before firing fast bolts. Bulwarks have wide, teal-lit chest plates and emit a low charge tone before firing. The Warden switches to paired shots at half health.

The descent runs through five chambers. The Ossuary Crossing introduces simultaneous spawns, and the Ashen Choir mixes Flankers and Bulwarks before the Warden encounter. The longer route has its own score records.
Use **Route** to practice any single chamber with your selected equipment and modifiers. Chamber practice shows the usual combat breakdown and leaves the full-descent records intact.

Under **Timing adjustment**, start the tap test, listen to the two low count-in clicks, then tap with the high clicks. Seven matched taps set the saved offset. You can also adjust it by hand.

In a full descent, clearing a chamber saves a local checkpoint for the next room. Select **Continue at …** to restore the run and its original equipment and modifiers. A completed or failed descent clears the checkpoint. Practice runs leave it available.

The included Babylon.js bundle can be rebuilt with `@babylonjs/core@9.37.0` and `esbuild@0.25.12` installed, using this command from the repository root:

```sh
npx esbuild games/gravegainvrA/vendor/engine.entry.js --bundle --minify --format=esm --target=es2020 --outfile=games/gravegainvrA/vendor/engine.mjs
```
