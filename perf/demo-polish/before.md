Probe: 2026-11-30T12:29:24.167Z, http://localhost:8092, 1280x720, tier forced high (?q=2), median of 1 cold loads per zone.

| zone | playable | settled | bytes | reqs | script | heap | calls | tris | geos | texs | progs | lights lit (point/shadow) | meshes vis | casters vis | frame cpu med/p95 | anim/life |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| lobby | 7.17 s | 7.17 s | 48.9 MB | 189 | 4627 ms | 31.9 MB | 1122 | 2463k | 1059 | 191 | 60 | 17 (15/1) of 101 | 3541 | 1798 | 7.9/12.4 ms | 73/36 |
| pune | 4.59 s | 4.59 s | 52.7 MB | 197 | 3087 ms | 32.5 MB | 939 | 2736k | 905 | 127 | 44 | 13 (11/1) of 101 | 3808 | 2232 | 6.1/8.4 ms | 73/36 |
| airport | 4.17 s | 4.17 s | 65.8 MB | 186 | 2464 ms | 29.1 MB | 395 | 867k | 661 | 110 | 42 | 7 (5/1) of 101 | 2943 | 1327 | 4.4/7.2 ms | 73/36 |

Largest files (zone "lobby", bytes on the wire; script = V8 compile + evaluate on the main thread, plus background parse):

| file | bytes | script |
|---|---|---|
| assets/sprites/aarav.webp | 3621 KB |  |
| assets/sprites/saanvi.webp | 2775 KB |  |
| assets/sprites/riya.webp | 2713 KB |  |
| assets/sprites/mehta.webp | 2440 KB |  |
| assets/sprites/sudhanshu.webp | 2332 KB |  |
| assets/models/train-loco.glb | 1985 KB |  |
| assets/sprites/aditya.webp | 1705 KB |  |
| js/models/street-props.js | 1633 KB | 13 ms |
| assets/sprites/aarav.aux.webp | 1455 KB |  |
| assets/models/train-carriage.glb | 1393 KB |  |
| assets/sprites/sudhanshu.aux.webp | 1156 KB |  |
| assets/sprites/saanvi.aux.webp | 1123 KB |  |
| assets/sprites/gaurav.webp | 1094 KB |  |
| assets/sprites/riya.aux.webp | 1059 KB |  |
| assets/sprites/mehta.aux.webp | 993 KB |  |
| assets/sprites/jacintha.webp | 948 KB |  |
| assets/sprites/aditya.aux.webp | 935 KB |  |
| assets/sprites/rohit.webp | 902 KB |  |
| assets/sprites/murali.webp | 868 KB |  |
| assets/sprites/amit.webp | 867 KB |  |
| assets/sprites/salim.webp | 859 KB |  |
| assets/sprites/baljeet.webp | 855 KB |  |
| assets/sprites/rajiv.webp | 831 KB |  |
| assets/sprites/prakrit_ride_mehta.webp | 827 KB |  |
| assets/sprites/kartik.webp | 822 KB |  |
