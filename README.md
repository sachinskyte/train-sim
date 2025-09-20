# Bangalore-Mysore Train Simulation

A smooth, offline-capable train simulation web app built with Leaflet.js that animates trains moving along railway tracks between Bangalore and Mysore.

## Features

- 🗺️ **Offline Map Support**: Uses local tile files (`/tiles/{z}/{x}/{y}.png`)
- 🚂 **Smooth Train Animation**: Realistic train movement along railway tracks
- ⚡ **Interactive Controls**: Speed slider, play/pause/reset buttons
- 🚉 **Station Dwell Times**: Trains stop at stations for realistic dwell periods
- 📊 **Real-time Status**: Progress tracking and station information
- 🔧 **Extensible Design**: Hooks for multi-train and scheduling features

## Quick Start

1. **Setup Map Tiles**: Place your offline map tiles in `/tiles/{z}/{x}/{y}.png` format
2. **Open the App**: Open `index.html` in your web browser
3. **Start Simulation**: Use the control panel to play the train animation

## File Structure

```
├── index.html                          # Main application file
├── bangalore_mysore_tracks.geojson     # Railway track data
├── bangalore_mysore_stations.geojson    # Station data
├── overpass_to_geojson.py              # Data conversion script
└── tiles/                              # Offline map tiles directory
    └── {z}/{x}/{y}.png
```

## Data Sources

The app uses two types of GeoJSON data:

### Tracks Data (`bangalore_mysore_tracks.geojson`)
Contains railway track LineString features for train path animation.

### Stations Data (`bangalore_mysore_stations.geojson`)
Contains railway station Point features with metadata like dwell times.

## Converting Overpass Data

If you have Overpass API railway data, use the provided Python script to convert it:

```bash
python overpass_to_geojson.py your_overpass_data.json
```

This will generate clean GeoJSON files optimized for the simulation.

## Controls

- **Speed Slider**: Adjust train speed from 10-200 km/h
- **Play Button**: Start the train animation
- **Pause Button**: Pause the current animation
- **Reset Button**: Return train to starting position

## Customization

### Adding More Stations
Edit `bangalore_mysore_stations.geojson` to add more stations along the route.

### Modifying Dwell Times
Update the `dwell_time` property in station features (in seconds).

### Changing Track Path
Modify `bangalore_mysore_tracks.geojson` to update the railway route.

## Future Extensions

The code includes hooks for advanced features:

- **Multi-Train Support**: Run multiple trains simultaneously
- **Scheduling Optimization**: MILP-based schedule optimization
- **Random Delays**: Inject realistic delays at specific points
- **Real-time Updates**: Live data integration

## Technical Details

- **Framework**: Leaflet.js for mapping
- **Animation**: RequestAnimationFrame for smooth 60fps animation
- **Coordinate System**: WGS84 (EPSG:4326)
- **Distance Calculations**: Haversine formula for accurate positioning

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## License

This project is open source. Railway data is sourced from OpenStreetMap under ODbL license.

