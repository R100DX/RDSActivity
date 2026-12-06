<img width="1173" height="830" alt="web2" src="https://github.com/user-attachments/assets/5a8a73d3-93be-486b-8c28-9163a886ffc9" />

# RDS Activity Plugin for FM-DX Webserver

A plugin for [FM-DX Webserver](https://github.com/NoobishSVK/fm-dx-webserver) that visualizes RDS and stereo activity directly on the signal chart - inspired by the behavior of [xdr-gtk](https://github.com/kkonradpl/xdr-gtk).

## Features

- **Colored fill on the signal chart** - appears when a station is broadcasting RDS data
- **Darker fill** - appears when a station is broadcasting in stereo (without RDS)
- **RDS icon** next to the stereo indicator - lights up when RDS is detected
- **Sync Chart Colors** - automatically matches the signal chart colors to the active webserver theme. If disabled, the chart will revert to its default green colors. This can be toggled on or off in the Settings panel.
- **Adjustable signal smoothing** - control how smooth or sharp the signal line looks on the chart
- **Chart edge fix** - prevents flickering on the left edge of the signal chart

This makes it immediately clear from the signal chart when a station is transmitting RDS and stereo, without having to look at separate indicators.

## Configuration options

At the top of `RDSActivity/frontend.js` there are five options:

```javascript
const SHOW_RDS_ICON    = true;   // RDS icon next to stereo indicator (true/false)
const SHOW_STEREO_FILL = true;   // stereo fill on the chart (true/false)
const USE_THEME_COLOR  = true;   // default for Sync Chart Colors, until changed in Settings (true/false)
const BUFFER_SIZE = 1;           // Number of samples used to average the signal value on the chart.
                                 // 1 = raw (no averaging), higher values produce a smoother line.
                                 // null = disabled (use default averaging from main.js).
const FIX_MAX_POINTS = true;     // Prevents flickering on the left edge of the signal chart.
                                 // true  = keep more points than the default limit (recommended).
                                 // false = keep the original hardcoded limit of 400.
```

**`USE_THEME_COLOR`** - sets whether Sync Chart Colors is on by default. Once you switch it in Settings, your choice is remembered in the browser. With Sync Chart Colors off, these colors are used:

```javascript
const COLOR_STEREO_FILL_DEFAULT = 'rgba(0, 130, 70, 0.35)';
const COLOR_RDS_FILL_DEFAULT    = 'rgba(0, 210, 120, 0.30)';
```
## Changelog

**1.3.1**
- Fixed the RDS and stereo fill getting out of line with the signal line in some cases
- Sync Chart Colors now reacts to theme changes even if it was turned on after the page loaded
- The signal smoothing is reset after changing the frequency
- Removed the black dot that appeared on the signal line under the mouse cursor
- The plugin no longer stops working when the browser blocks site data (e.g. private mode)
- The RDS icon is also added to stereo indicators that appear later

## Requirements

- [FM-DX Webserver](https://github.com/NoobishSVK/fm-dx-webserver) v1.4 or later

## Installation

1. Copy the files into your FM-DX Webserver `plugins/` directory:

```
plugins/
├── RDSActivity.js
└── RDSActivity/
    ├── frontend.js
    └── frontend_server.js
```

2. Restart the webserver, go to Settings -> Plugins and enable RDS Activity.
3. Restart the webserver again.

> **Note:** This plugin's code was developed with the assistance of AI.
