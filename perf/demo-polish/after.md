Probe: 2026-11-30T14:05:27.903Z, http://localhost:8092, 1280x720, tier forced high (?q=2), median of 2 cold loads per zone.

| zone | playable | settled | bytes | reqs | script | heap | calls | tris | geos | texs | progs | lights lit (point/shadow) | meshes vis | casters vis | frame cpu med/p95 | anim/life |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| lobby | 4.80 s | 4.80 s | 49.2 MB | 190 | 2593 ms | 31.9 MB | 874 | 2480k | 949 | 194 | 64 | 17 (15/1) of 101 | 3237 | 1492 | 5.2/6.8 ms | 74/39 |
| pune | 3.82 s | 3.82 s | 53.2 MB | 199 | 2517 ms | 32.7 MB | 864 | 2734k | 903 | 130 | 45 | 13 (11/1) of 101 | 3771 | 2076 | 5.5/7.8 ms | 74/39 |
| airport | 3.83 s | 3.83 s | 65.9 MB | 187 | 2166 ms | 29.3 MB | 361 | 886k | 669 | 112 | 46 | 7 (5/1) of 101 | 2884 | 1149 | 4.2/6.4 ms | 74/39 |

Largest files (zone "lobby", bytes on the wire; script = V8 compile + evaluate on the main thread, plus background parse):

| file | bytes | script |
|---|---|---|
| assets/sprites/aarav.webp | 3621 KB |  |
| assets/sprites/saanvi.webp | 2775 KB |  |
| assets/sprites/riya.webp | 2713 KB |  |
| assets/sprites/mehta.webp | 2440 KB |  |
| assets/sprites/sudhanshu.webp | 2332 KB |  |
| assets/models/train-loco.glb | 1974 KB |  |
| assets/sprites/aditya.webp | 1705 KB |  |
| js/models/street-props.js | 1633 KB | 7 ms |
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
