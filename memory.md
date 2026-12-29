# Christopher Tutor’s portfolio handoff

This is a local handoff for the next Codex chat. Check the current files and Git status before making changes. Keep this note out of the public portfolio deployment.

## Workspaces and preview

- Portfolio checkout is `/Users/christophertutor/Projects/portfolio/ctutor99.github.io`. The working branch was `portfolio-dungeon` when this was written. The branch has existing local edits and untracked files.
- Lab 13 source is `/Users/christophertutor/ClassRepos/ctutor-380/Lab 13`. It is the continuous showcase built from Video Game Programming Labs 9–12. Use this folder for game changes.
- This conversation’s workspace was `/Users/christophertutor/Desktop/Job hunt folder`. Open the portfolio checkout itself as the workspace for portfolio edits. The separate Lab 13 source may still need its own workspace or a one-time approval.
- The dungeon preview is `http://127.0.0.1:8733/dungeon.html#games`. If the server has stopped, run the following from the portfolio checkout.

```sh
python3 -m http.server 8733 --bind 127.0.0.1
```

## Portfolio

- The dungeon uses HTML, CSS, and Canvas 2D with original pixel art. It starts in Game Projects, with Lab 13 on the left, This Site in the center, and Crescendoze on the right. In the hub, Experience is west, About Me is east, and the secret Baking room is south.
- Controls are WASD to move and E to interact. W + S reproduces the Undertale-inspired wall animation behavior. Keep the design simple, with a white page and standard HTML typography around the game.
- `dungeon/rooms.js` defines room connections and interactables. `dungeon/main.js` renders the dungeon and launches the Lab 13 dialog. `dungeon/panel.js` fetches each linked HTML page for the side panel and provides the new-tab link. Edit the project’s HTML when changing its write-up.
- `games/portfolio/index.html` is This Site. `games/lab-13/index.html` is the Lab 13 write-up. Its latest copy uses three first-person paragraphs and no bullets. They cover the course and tech stack, 3D collision and movement in Lab 9, and portal transforms shown by the pellet in Lab 10.
- `games/crescendoze/index.html` covers the Unity/C# game made with Open Alpha, a team project. Christopher worked with the puzzle team, primarily on the tetromino minigame. He also worked on the matching minigame and implemented the item ID system that maps items to their actions.
- In `experience.html`, the Sina Weibo internship is followed by Open Alpha and Code the Change. The Code the Change entry covers work with Food Access Los Angeles, the nonprofit partner whose project Christopher contributed code to.

## Lab 13

- `LevelLoader.cpp` stitches Labs 9–12 into one continuous level. `Assets/Showcase/*.json` contains the portfolio subtitles, triggers, and several door placements. The underlying level geometry is in `Assets/Lab09.json`, `Assets/Lab10.json`, and the other lab and level JSON files.
- The portal gun pickup shares a chamber with Lab 10’s opening pellet puzzle. The freestanding door was removed. The wall-mounted exit remains, and its narration opens it when the subtitle sequence finishes.
- The browser controls are left-click for blue and right-click for orange. Control-click and E also fire orange. `WebShell.html` starts the game automatically. A click inside the canvas captures the mouse, and Esc releases it.
- The current local site serves `games/lab-13/play/build-20c47f0fdb31/`. The **Play Lab 13** link in the write-up and the legacy redirect at `games/lab-13/play/Lab13.html` both point there. The build stays in the dungeon’s dialog, and closing it returns focus to the project panel.
- To update the playable game, build the Lab 13 source with CMake and Emscripten. Put the four generated files together in a fresh versioned subfolder of `games/lab-13/play/` and point both launch links there. Changing only the player HTML URL previously left Chrome free to reuse old JavaScript, WebAssembly, and level data.
- A previously used temporary Emscripten SDK and build tree were under `/private/tmp/chris-lab13-web.SVGjiS`. The build tree points to a staged copy of the source, so check or sync the source before relying on that build tree. `CMakeLists.txt`, `WebDependencies.cmake`, and `WebShell.html` are the authoritative build inputs in the real Lab 13 source.
- The versioned build was checked through the actual dungeon with caching enabled. The loaded map had no floating door in the Lab 10 pellet chamber, right-click placed orange with mouse capture on and off, and the game started automatically. These were targeted browser checks.
- This is a local preview. The compiled bundle includes course assets, so check their public distribution permissions before publishing it.

## Working preferences

- Christopher wants direct, concrete explanations with enough context for a recruiter who has never heard of the game or club.
- Keep requested copy edits focused. Preserve wording outside the requested passage. Explain a project or organization before describing Christopher’s contribution. Use straight paragraphs when requested.
- For small fixes, use targeted checks. Verify the actual entry point the user opens, especially when an older browser cache could give a misleading result.
