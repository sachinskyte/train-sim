
    // Global variables
    let map;
    let trainMarker;
    let stationsLayer;
    let tracksLayer;
    let trainIcon;
    let trainData = {
        isPlaying: false,
        currentPosition: 0,
        speed: 50, // km/h
        currentStationIndex: 0,
        dwellTime: 20000, // 20 seconds in milliseconds
        isDwelling: false,
        animationId: null,
        lastPosition: null
    };
    
    // Enhanced railway track data with more realistic coordinates
    const sampleTracks = {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": {
                    "type": "LineString",
                    "coordinates": [
                        [77.5946, 12.9716],  // Bangalore City Junction
                        [77.5800, 12.9500],  // Bangalore Cantonment
                        [77.5600, 12.9200],  // Krishnarajapuram
                        [77.5200, 12.8800],  // Whitefield
                        [77.4800, 12.8400],  // Bangarpet
                        [77.4200, 12.7800],  // Kolar Gold Fields
                        [77.3600, 12.7200],  // Srinivaspur
                        [77.3000, 12.7000],  // Mandya Junction
                        [77.2400, 12.6600],  // Maddur
                        [77.1800, 12.6000],  // Channapatna
                        [77.1200, 12.5400],  // Ramanagara
                        [77.0600, 12.4800],  // Bidadi
                        [77.0000, 12.4200],  // Kengeri
                        [76.9400, 12.3600],  // Nayandahalli
                        [76.8800, 12.3200],  // Mysore Road
                        [76.8200, 12.3000],  // Mandya Road
                        [76.7600, 12.2800],  // Srirangapatna
                        [76.7000, 12.2600],  // Pandavapura
                        [76.6500, 12.3000]   // Mysore Junction
                    ]
                },
                "properties": {
                    "name": "Bangalore–Mysore Railway Line",
                    "gauge": "Broad Gauge",
                    "electrified": true
                }
            }
        ]
    };
    
    const sampleStations = {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": { "type": "Point", "coordinates": [77.5946, 12.9716] },
                "properties": { "name": "Bangalore City Junction", "id": "SBC", "station_code": "SBC" }
            },
            {
                "type": "Feature",
                "geometry": { "type": "Point", "coordinates": [77.5800, 12.9500] },
                "properties": { "name": "Bangalore Cantonment", "id": "BNC", "station_code": "BNC" }
            },
            {
                "type": "Feature",
                "geometry": { "type": "Point", "coordinates": [77.5600, 12.9200] },
                "properties": { "name": "Krishnarajapuram", "id": "KJM", "station_code": "KJM" }
            },
            {
                "type": "Feature",
                "geometry": { "type": "Point", "coordinates": [77.4800, 12.8400] },
                "properties": { "name": "Bangarpet", "id": "BWT", "station_code": "BWT" }
            },
            {
                "type": "Feature",
                "geometry": { "type": "Point", "coordinates": [77.3000, 12.7000] },
                "properties": { "name": "Mandya Junction", "id": "MYA", "station_code": "MYA" }
            },
            {
                "type": "Feature",
                "geometry": { "type": "Point", "coordinates": [77.1800, 12.6000] },
                "properties": { "name": "Channapatna", "id": "CPT", "station_code": "CPT" }
            },
            {
                "type": "Feature",
                "geometry": { "type": "Point", "coordinates": [77.1200, 12.5400] },
                "properties": { "name": "Ramanagara", "id": "RMG", "station_code": "RMG" }
            },
            {
                "type": "Feature",
                "geometry": { "type": "Point", "coordinates": [76.7600, 12.2800] },
                "properties": { "name": "Srirangapatna", "id": "SRPN", "station_code": "SRPN" }
            },
            {
                "type": "Feature",
                "geometry": { "type": "Point", "coordinates": [76.6500, 12.3000] },
                "properties": { "name": "Mysore Junction", "id": "MYS", "station_code": "MYS" }
            }
        ]
    };
    
    // Initialize the application
    async function init() {
        try {
            // Initialize map with offline tiles
            map = L.map('map', {
                center: [12.5, 77.1], // Centered between Bangalore and Mysore
                zoom: 9,
                zoomControl: true
            });
            
            // Add ONLINE basemap (no POIs) + labels overlay
            const baseNoLabels = L.tileLayer(
                'https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png',
                {
                    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
                    subdomains: 'abcd',
                    maxZoom: 19
                }
            );
            const labelsOnly = L.tileLayer(
                'https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png',
                {
                    attribution: '',
                    subdomains: 'abcd',
                    maxZoom: 19,
                    pane: 'overlayPane'
                }
            );
            baseNoLabels.addTo(map);
            labelsOnly.addTo(map);
            
            // Load railway data
            await loadRailwayData();
            
            // Setup event listeners
            setupEventListeners();
            
            // Hide loading indicator
            document.getElementById('loading').style.display = 'none';
            
            console.log('Train simulation initialized successfully');
            
        } catch (error) {
            console.error('Error initializing train simulation:', error);
            document.getElementById('loading').innerHTML = '<div>Error loading simulation. Check console for details.</div>';
        }
    }
    
    // Load railway data (tracks and stations)
    async function loadRailwayData() {
        try {
            // Try to load real GeoJSON files first, fallback to sample data
            let tracksData, stationsData;
            
            try {
                const tracksResponse = await fetch('bangalore_mysore_tracks.geojson');
                tracksData = await tracksResponse.json();
                console.log('Loaded real tracks data');
            } catch (error) {
                console.log('Using sample tracks data');
                tracksData = sampleTracks;
            }
            
            try {
                const stationsResponse = await fetch('bangalore_mysore_stations.geojson');
                stationsData = await stationsResponse.json();
                console.log('Loaded real stations data');
            } catch (error) {
                console.log('Using sample stations data');
                stationsData = sampleStations;
            }
            
            // Add tracks to map with railway-style visualization
            tracksLayer = L.geoJSON(tracksData, {
                style: {
                    color: '#2c3e50',
                    weight: 6,
                    opacity: 0.9,
                    dashArray: '10, 5'
                }
            }).addTo(map);
            
            // Add a second layer for railway ties effect
            const railwayTiesLayer = L.geoJSON(tracksData, {
                style: {
                    color: '#8b4513',
                    weight: 8,
                    opacity: 0.6,
                    dashArray: '2, 8'
                }
            }).addTo(map);
            
            // Add stations to map
            stationsLayer = L.geoJSON(stationsData, {
                pointToLayer: function(feature, latlng) {
                    return L.circleMarker(latlng, {
                        radius: 10,
                        fillColor: '#e74c3c',
                        color: '#ffffff',
                        weight: 2,
                        opacity: 1,
                        fillOpacity: 0.8
                    });
                },
                onEachFeature: function(feature, layer) {
                    const popupContent = `
                        <div style="font-family: Arial, sans-serif; min-width: 200px;">
                            <h4 style="margin: 0 0 10px 0; color: #2c3e50;">${feature.properties.name}</h4>
                            <p style="margin: 5px 0;"><strong>Station Code:</strong> ${feature.properties.station_code}</p>
                            <p style="margin: 5px 0;"><strong>Type:</strong> Railway Station</p>
                            <p style="margin: 5px 0;"><strong>Line:</strong> Bangalore-Mysore</p>
                        </div>
                    `;
                    layer.bindPopup(popupContent);

                    // Show richer info in side panel when station is clicked
                    layer.on('click', () => {
                        updateStationInfo(feature.properties);
                        // Center map on the station
                        map.panTo([layer.getLatLng().lat, layer.getLatLng().lng], {
                            animate: true,
                            duration: 0.5
                        });
                    });
                }
            }).addTo(map);
            
            // Initialize train marker at first station
            const firstStation = stationsData.features[0];
            const startCoords = firstStation.geometry.coordinates;
            
            // Create custom train arrow icon
            trainIcon = L.divIcon({
                html: '<div style="transform: rotate(0deg); font-size: 20px; color: #ff6b35;">🚂</div>',
                iconSize: [20, 20],
                iconAnchor: [10, 10],
                className: 'train-icon-custom'
            });
            
            trainMarker = L.marker([startCoords[1], startCoords[0]], {
                icon: trainIcon
            }).addTo(map);
            
            // Update status
            updateStatus();
            // Update station info panel for starting station
            updateStationInfo(firstStation.properties);
            
        } catch (error) {
            console.error('Error loading railway data:', error);
            throw error;
        }
    }
    
    // Setup event listeners for controls
    function setupEventListeners() {
        const speedSlider = document.getElementById('speedSlider');
        const playBtn = document.getElementById('playBtn');
        const pauseBtn = document.getElementById('pauseBtn');
        const resetBtn = document.getElementById('resetBtn');
        
        // Speed slider
        speedSlider.addEventListener('input', function() {
            trainData.speed = parseInt(this.value);
            document.getElementById('speedValue').textContent = trainData.speed;
        });
        
        // Play button
        playBtn.addEventListener('click', function() {
            if (!trainData.isPlaying) {
                startTrain();
            }
        });
        
        // Pause button
        pauseBtn.addEventListener('click', function() {
            if (trainData.isPlaying) {
                pauseTrain();
            }
        });
        
        // Reset button
        resetBtn.addEventListener('click', function() {
            resetTrain();
        });
    }
    
    // Start train animation
    function startTrain() {
        trainData.isPlaying = true;
        document.getElementById('playBtn').disabled = true;
        document.getElementById('pauseBtn').disabled = false;
        document.getElementById('status').textContent = 'Running';
        
        animateTrain();
    }
    
    // Pause train animation
    function pauseTrain() {
        trainData.isPlaying = false;
        document.getElementById('playBtn').disabled = false;
        document.getElementById('pauseBtn').disabled = true;
        document.getElementById('status').textContent = 'Paused';
        
        if (trainData.animationId) {
            cancelAnimationFrame(trainData.animationId);
            trainData.animationId = null;
        }
    }
    
    // Reset train to starting position
    function resetTrain() {
        pauseTrain();
        
        trainData.currentPosition = 0;
        trainData.currentStationIndex = 0;
        trainData.isDwelling = false;
        trainData.lastPosition = null;
        
        // Move train back to first station
        // Prefer current stations layer data if available
        let firstStation;
        if (stationsLayer) {
            const gj = stationsLayer.toGeoJSON();
            firstStation = (gj.features && gj.features[0]) || sampleStations.features[0];
        } else {
            firstStation = sampleStations.features[0];
        }
        const startCoords = firstStation.geometry.coordinates;
        trainMarker.setLatLng([startCoords[1], startCoords[0]]);
        
        // Reset train icon rotation
        const iconElement = trainMarker.getElement();
        if (iconElement) {
            const trainDiv = iconElement.querySelector('div');
            if (trainDiv) {
                trainDiv.style.transform = 'rotate(0deg)';
            }
        }
        
        updateStatus();
        updateStationInfo(firstStation.properties);
        document.getElementById('status').textContent = 'Ready';
    }
    
    // Rotate train icon based on movement direction
    function rotateTrainIcon(newPosition) {
        if (trainData.lastPosition) {
            const dx = newPosition[0] - trainData.lastPosition[0];
            const dy = newPosition[1] - trainData.lastPosition[1];
            const angle = Math.atan2(dy, dx) * (180 / Math.PI);
            
            // Update the train icon rotation
            const iconElement = trainMarker.getElement();
            if (iconElement) {
                const trainDiv = iconElement.querySelector('div');
                if (trainDiv) {
                    trainDiv.style.transform = `rotate(${angle}deg)`;
                }
            }
        }
        trainData.lastPosition = newPosition;
    }
    
    // Main animation loop
    function animateTrain() {
        if (!trainData.isPlaying) return;
        
        // Get the track coordinates
        const trackCoords = sampleTracks.features[0].geometry.coordinates;
        const stations = sampleStations.features;
        
        // Calculate progress along the track
        const totalDistance = calculateTrackDistance(trackCoords);
        const speedInMetersPerSecond = (trainData.speed * 1000) / 3600; // Convert km/h to m/s
        const deltaTime = 16; // ~60fps
        const distanceIncrement = speedInMetersPerSecond * (deltaTime / 1000);
        
        trainData.currentPosition += distanceIncrement;
        
        // Check if we've reached a station
        const currentStation = stations[trainData.currentStationIndex];
        if (currentStation && !trainData.isDwelling) {
            const stationCoords = currentStation.geometry.coordinates;
            const distanceToStation = calculateDistanceToPoint(trackCoords, stationCoords, trainData.currentPosition);
            
            if (distanceToStation < 200) { // Within 200 meters of station
                trainData.isDwelling = true;
                document.getElementById('status').textContent = `Dwelling at ${currentStation.properties.name}`;
                // Update station info panel when dwelling at a station
                updateStationInfo(currentStation.properties);
                
                // Show station popup
                const stationMarker = stationsLayer.getLayers().find(layer => 
                    layer.feature.properties.station_code === currentStation.properties.station_code
                );
                if (stationMarker) {
                    stationMarker.openPopup();
                }
                
                // Start dwell timer (reduced for better demo experience)
                setTimeout(() => {
                    trainData.isDwelling = false;
                    trainData.currentStationIndex++;
                    
                    // Close station popup
                    if (stationMarker) {
                        stationMarker.closePopup();
                    }
                    
                    if (trainData.currentStationIndex >= stations.length) {
                        // Reached end of line
                        pauseTrain();
                        document.getElementById('status').textContent = 'Journey Complete - Arrived at Mysore Junction';
                        return;
                    }
                    
                    document.getElementById('status').textContent = 'Running';
                }, 3000); // Reduced to 3 seconds for better demo
            }
        }
        
        // Update train position
        if (!trainData.isDwelling && trainData.currentPosition < totalDistance) {
            const newPosition = getPositionAlongTrack(trackCoords, trainData.currentPosition);
            trainMarker.setLatLng([newPosition[1], newPosition[0]]);
            
            // Rotate train icon based on movement direction
            rotateTrainIcon(newPosition);
            
            // Follow train on map (smooth pan) if enabled
            const followTrain = document.getElementById('followTrain').checked;
            if (followTrain) {
                map.panTo([newPosition[1], newPosition[0]], {
                    animate: true,
                    duration: 0.5
                });
            }
            
            updateStatus();
        }
        
        // Continue animation
        trainData.animationId = requestAnimationFrame(animateTrain);
    }
    
    // Calculate total distance of track
    function calculateTrackDistance(coordinates) {
        let totalDistance = 0;
        for (let i = 1; i < coordinates.length; i++) {
            totalDistance += calculateDistance(coordinates[i-1], coordinates[i]);
        }
        return totalDistance;
    }
    
    // Calculate distance between two points
    function calculateDistance(point1, point2) {
        const R = 6371000; // Earth's radius in meters
        const lat1 = point1[1] * Math.PI / 180;
        const lat2 = point2[1] * Math.PI / 180;
        const deltaLat = (point2[1] - point1[1]) * Math.PI / 180;
        const deltaLon = (point2[0] - point1[0]) * Math.PI / 180;
        
        const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
                  Math.cos(lat1) * Math.cos(lat2) *
                  Math.sin(deltaLon/2) * Math.sin(deltaLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        
        return R * c;
    }
    
    // Calculate distance to a specific point along the track
    function calculateDistanceToPoint(trackCoords, targetPoint, currentPosition) {
        let accumulatedDistance = 0;
        
        for (let i = 1; i < trackCoords.length; i++) {
            const segmentDistance = calculateDistance(trackCoords[i-1], trackCoords[i]);
            
            if (currentPosition <= accumulatedDistance + segmentDistance) {
                // Current position is in this segment
                const segmentProgress = (currentPosition - accumulatedDistance) / segmentDistance;
                const currentLat = trackCoords[i-1][1] + (trackCoords[i][1] - trackCoords[i-1][1]) * segmentProgress;
                const currentLon = trackCoords[i-1][0] + (trackCoords[i][0] - trackCoords[i-1][0]) * segmentProgress;
                
                return calculateDistance([currentLon, currentLat], targetPoint);
            }
            
            accumulatedDistance += segmentDistance;
        }
        
        return Infinity;
    }
    
    // Get position along track based on distance
    function getPositionAlongTrack(trackCoords, distance) {
        let accumulatedDistance = 0;
        
        for (let i = 1; i < trackCoords.length; i++) {
            const segmentDistance = calculateDistance(trackCoords[i-1], trackCoords[i]);
            
            if (distance <= accumulatedDistance + segmentDistance) {
                // Position is in this segment
                const segmentProgress = (distance - accumulatedDistance) / segmentDistance;
                const lat = trackCoords[i-1][1] + (trackCoords[i][1] - trackCoords[i-1][1]) * segmentProgress;
                const lon = trackCoords[i-1][0] + (trackCoords[i][0] - trackCoords[i-1][0]) * segmentProgress;
                
                return [lon, lat];
            }
            
            accumulatedDistance += segmentDistance;
        }
        
        // Return last point if distance exceeds track length
        return trackCoords[trackCoords.length - 1];
    }
    
    // Update status information
    function updateStatus() {
        const stations = sampleStations.features;
        const currentStation = stations[trainData.currentStationIndex];
        const nextStation = stations[trainData.currentStationIndex + 1];
        
        document.getElementById('currentStation').textContent = 
            currentStation ? currentStation.properties.name : '-';
        document.getElementById('nextStation').textContent = 
            nextStation ? nextStation.properties.name : '-';
        
        // Calculate progress percentage
        const trackCoords = sampleTracks.features[0].geometry.coordinates;
        const totalDistance = calculateTrackDistance(trackCoords);
        const progress = Math.min((trainData.currentPosition / totalDistance) * 100, 100);
        document.getElementById('progress').textContent = `${Math.round(progress)}%`;
    }

    // Update Station Info panel
    function updateStationInfo(props) {
        const panel = document.getElementById('stationInfo');
        if (!panel) return;
        panel.innerHTML = `
            <div>
                <div class="si-title">${props.name || '-'}</div>
                <div class="si-row"><span>Code</span><span>${props.station_code || '-'}</span></div>
                <div class="si-row"><span>Line</span><span>Bangalore-Mysore</span></div>
                <div class="si-row"><span>Electrified</span><span>Yes</span></div>
            </div>
        `;
    }
    
    // Future extension hooks (commented for now)
    
    /*
    // MULTI-TRAIN SUPPORT HOOKS
    class TrainManager {
        constructor() {
            this.trains = [];
            this.maxTrains = 5; // Configurable limit
        }
        
        addTrain(startStation, schedule) {
            if (this.trains.length < this.maxTrains) {
                const train = new Train(startStation, schedule);
                this.trains.push(train);
                return train;
            }
            return null;
        }
        
        removeTrain(trainId) {
            this.trains = this.trains.filter(train => train.id !== trainId);
        }
        
        updateAllTrains() {
            this.trains.forEach(train => train.update());
        }
    }
    
    // SCHEDULING OPTIMIZATION HOOKS
    class ScheduleOptimizer {
        constructor() {
            this.constraints = [];
            this.objectives = [];
        }
        
        addConstraint(constraint) {
            this.constraints.push(constraint);
        }
        
        optimize() {
            // MILP optimization logic would go here
            // This is a placeholder for future implementation
            return this.generateOptimalSchedule();
        }
        
        generateOptimalSchedule() {
            // Placeholder for schedule generation
            return [];
        }
    }
    
    // RANDOM DELAY INJECTION HOOKS
    class DelayManager {
        constructor() {
            this.delayPoints = [];
            this.delayProbabilities = {};
        }
        
        addDelayPoint(coordinates, probability) {
            this.delayPoints.push({ coordinates, probability });
        }
        
        checkForDelay(trainPosition) {
            // Check if train is at a delay point
            // Inject random delay based on probability
            return Math.random() < this.delayProbabilities[trainPosition] || false;
        }
    }
    */
    
    // Initialize the application when page loads
    document.addEventListener('DOMContentLoaded', init);
