# Warszawa Punk

**Live: [halilcansoran.com/warszawa-punk](https://halilcansoran.com/warszawa-punk/)** · Made by [Halil Can Soran](https://halilcansoran.com/)

Warsaw as an interactive open-data map (static site, Polish UI with English toggle). Data visualizer, not a game.

    python3 -m pipeline all      # download (cached in cache/), build web/data, check
    python3 -m pipeline check    # fails on missing sources or out-of-city coordinates
    python3 -m pipeline serve    # http://127.0.0.1:8765
    python3 -m pipeline art      # rescan web/art after adding owner art

Python 3.9+ standard library only. Sources, licences and gaps: web/sources.html.
Origin: pipeline layout from pol-civ (Jarek Tkaczyk) and usaciv (Andrej Karpathy), MIT, see LICENSE.
Optional art slots: web/art/README.txt.
