# A Letter Closer • What are we celebrating?

Luna can’t fly home for Mira’s birthday. In this 63.4-second promo she sends a letter about a missed bus, a sunset and a day they both remember. A sealed envelope opens after the chat to introduce the site with a “Meet A Letter Closer” card. The film follows Mira’s reply with three quick postcards and a letter scheduled for New Year’s Day.

## Play the film

- **What are we celebrating.mp4** includes GEHLEE’s vocals, music and sound effects. Open this file directly to watch offline. The filename and media title keep the brand a surprise. **A Letter Closer.mp4** contains the identical edit under the project’s original filename.
- **Watch with Closer.cmd** opens the chapter player on Windows. Tap the gold seal on the cover to start. The Reveal chapter replays the introduction. The player shows the name, site icon and link after the invitation appears. The [local preview](http://127.0.0.1:4198/) has a clickable end card linking to the website on port 4175.
- **A Letter Closer - instrumental.mp4** uses a separate instrumental score slowed to fit the edit.
- **A Letter Closer - effects only.mp4** keeps the effects alone.
- **Cover.jpg** is the closed-envelope artwork for the player.

## Edit notes

The default MP4 uses a continuous passage from the supplied GEHLEE recording, from 01:29.450 through 02:32.850. The last chorus starts around the wax seal scene. The music runs at the original speed through the last vocal. There are short fades at the edges, with separate typing, paper and stamp effects mixed underneath. Playback stops at the end.

The editor, stationery, gift picker, preview and scheduling screens come from the actual site in an isolated local test session. The chat, color swatches, bus tickets, postcards, phone, wax seals and envelope opening are animated for the film. The ad skips the setup and confirmation steps. Luna and Mira are fictional. The site artwork and typography are local. Sound provided the effects and alternate instrumental. Built-in ImageGen created [the beach photo](sunset.png) from [this prompt](image-prompt.txt).

The master is 1920 × 1080, 30 fps, 1,902 frames, H.264 with stereo AAC.

## Rebuild

From the repository root, use the installed Node.js project and Python 3.11. The current dist build, MP3 in Downloads and local studio/cache files are needed for rendering. The preceding 61-second cut and its source files are under cache/edition4.

    node promo/studio/assets.mjs
    node promo/studio/walkthrough.mjs
    python promo/studio/film.py
    python promo/studio/mix.py

For just the chat scene use `python promo/studio/film.py 0`, then run the mix command. The mix command replaces the MP4 exports and cover in the promo folder.

