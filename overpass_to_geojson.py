#!/usr/bin/env python3
"""
Overpass to GeoJSON Converter for Bangalore-Mysore Train Simulation

This script converts Overpass API railway data into the GeoJSON format
required by the train simulation web app.

Usage:
    python overpass_to_geojson.py

Requirements:
    - requests library: pip install requests
    - Your Overpass JSON data file

The script will:
1. Load your Overpass JSON data
2. Extract railway tracks and stations
3. Generate clean GeoJSON files for the simulation
4. Create optimized track segments for smooth animation
"""

import json
import requests
import math
from typing import List, Dict, Any, Tuple
import argparse
import os

class OverpassToGeoJSONConverter:
    def __init__(self):
        self.tracks_data = []
        self.stations_data = []
        
    def load_overpass_data(self, file_path: str) -> Dict[str, Any]:
        """Load Overpass JSON data from file"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
            print(f"✓ Loaded Overpass data from {file_path}")
            return data
        except FileNotFoundError:
            print(f"❌ File not found: {file_path}")
            return None
        except json.JSONDecodeError as e:
            print(f"❌ Invalid JSON in file: {e}")
            return None
    
    def extract_railway_data(self, overpass_data: Dict[str, Any]) -> None:
        """Extract railway tracks and stations from Overpass data"""
        if not overpass_data or 'features' not in overpass_data:
            print("❌ Invalid Overpass data format")
            return
            
        print("🔍 Extracting railway data...")
        
        for feature in overpass_data['features']:
            if feature['type'] != 'Feature':
                continue
                
            properties = feature.get('properties', {})
            geometry = feature.get('geometry', {})
            
            # Extract railway tracks
            if geometry.get('type') == 'LineString' and properties.get('railway') == 'rail':
                self.tracks_data.append({
                    'coordinates': geometry['coordinates'],
                    'properties': {
                        'name': properties.get('name', 'Railway Track'),
                        'railway': properties.get('railway'),
                        'service': properties.get('service'),
                        'ref': properties.get('ref')
                    }
                })
            
            # Extract railway stations
            elif geometry.get('type') == 'Point' and properties.get('railway') == 'station':
                self.stations_data.append({
                    'coordinates': geometry['coordinates'],
                    'properties': {
                        'name': properties.get('name', 'Railway Station'),
                        'station_code': properties.get('ref', ''),
                        'platforms': properties.get('platforms', 1),
                        'dwell_time': 20  # Default dwell time in seconds
                    }
                })
        
        print(f"✓ Found {len(self.tracks_data)} railway track segments")
        print(f"✓ Found {len(self.stations_data)} railway stations")
    
    def optimize_track_segments(self) -> List[List[float]]:
        """Optimize track segments for smooth animation"""
        if not self.tracks_data:
            return []
            
        print("🔧 Optimizing track segments for animation...")
        
        # Combine all track segments into a single optimized path
        all_coordinates = []
        
        for track in self.tracks_data:
            coordinates = track['coordinates']
            
            # Simplify coordinates (remove redundant points)
            simplified_coords = self.simplify_coordinates(coordinates)
            all_coordinates.extend(simplified_coords)
        
        # Remove duplicate consecutive points
        optimized_coords = self.remove_duplicate_points(all_coordinates)
        
        print(f"✓ Optimized track to {len(optimized_coords)} points")
        return optimized_coords
    
    def simplify_coordinates(self, coordinates: List[List[float]], tolerance: float = 0.0001) -> List[List[float]]:
        """Simplify coordinate list using Douglas-Peucker algorithm"""
        if len(coordinates) <= 2:
            return coordinates
            
        # Simple distance-based simplification
        simplified = [coordinates[0]]
        
        for i in range(1, len(coordinates) - 1):
            prev_point = coordinates[i - 1]
            curr_point = coordinates[i]
            next_point = coordinates[i + 1]
            
            # Calculate distance from current point to line between prev and next
            distance = self.point_to_line_distance(curr_point, prev_point, next_point)
            
            if distance > tolerance:
                simplified.append(curr_point)
        
        simplified.append(coordinates[-1])
        return simplified
    
    def point_to_line_distance(self, point: List[float], line_start: List[float], line_end: List[float]) -> float:
        """Calculate distance from point to line segment"""
        x0, y0 = point
        x1, y1 = line_start
        x2, y2 = line_end
        
        # Convert to meters for more accurate calculations
        def deg_to_meters(lat, lon):
            lat_m = lat * 111320  # Approximate meters per degree latitude
            lon_m = lon * 111320 * math.cos(math.radians(lat))  # Approximate meters per degree longitude
            return lat_m, lon_m
        
        x0_m, y0_m = deg_to_meters(y0, x0)
        x1_m, y1_m = deg_to_meters(y1, x1)
        x2_m, y2_m = deg_to_meters(y2, x2)
        
        # Calculate distance using point-to-line formula
        A = x2_m - x1_m
        B = y2_m - y1_m
        C = x1_m - x0_m
        D = y1_m - y0_m
        
        dot = A * C + B * D
        len_sq = A * A + B * B
        
        if len_sq == 0:
            return math.sqrt(C * C + D * D)
        
        param = dot / len_sq
        
        if param < 0:
            xx, yy = x1_m, y1_m
        elif param > 1:
            xx, yy = x2_m, y2_m
        else:
            xx = x1_m + param * A
            yy = y1_m + param * B
        
        dx = x0_m - xx
        dy = y0_m - yy
        
        return math.sqrt(dx * dx + dy * dy)
    
    def remove_duplicate_points(self, coordinates: List[List[float]], threshold: float = 0.00001) -> List[List[float]]:
        """Remove duplicate or very close consecutive points"""
        if not coordinates:
            return []
            
        filtered = [coordinates[0]]
        
        for i in range(1, len(coordinates)):
            prev_point = filtered[-1]
            curr_point = coordinates[i]
            
            # Calculate distance between points
            distance = math.sqrt(
                (curr_point[0] - prev_point[0])**2 + 
                (curr_point[1] - prev_point[1])**2
            )
            
            if distance > threshold:
                filtered.append(curr_point)
        
        return filtered
    
    def create_tracks_geojson(self, optimized_coords: List[List[float]]) -> Dict[str, Any]:
        """Create tracks GeoJSON"""
        geojson = {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "geometry": {
                        "type": "LineString",
                        "coordinates": optimized_coords
                    },
                    "properties": {
                        "name": "Bangalore–Mysore Railway",
                        "description": "Optimized railway track for train simulation",
                        "total_segments": len(optimized_coords) - 1,
                        "source": "OpenStreetMap via Overpass API"
                    }
                }
            ]
        }
        
        return geojson
    
    def create_stations_geojson(self) -> Dict[str, Any]:
        """Create stations GeoJSON"""
        geojson = {
            "type": "FeatureCollection",
            "features": []
        }
        
        for station in self.stations_data:
            feature = {
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": station['coordinates']
                },
                "properties": station['properties']
            }
            geojson['features'].append(feature)
        
        return geojson
    
    def save_geojson(self, data: Dict[str, Any], filename: str) -> bool:
        """Save GeoJSON data to file"""
        try:
            with open(filename, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            print(f"✓ Saved {filename}")
            return True
        except Exception as e:
            print(f"❌ Error saving {filename}: {e}")
            return False
    
    def convert(self, input_file: str, output_dir: str = ".") -> bool:
        """Main conversion process"""
        print("🚂 Overpass to GeoJSON Converter")
        print("=" * 40)
        
        # Load Overpass data
        overpass_data = self.load_overpass_data(input_file)
        if not overpass_data:
            return False
        
        # Extract railway data
        self.extract_railway_data(overpass_data)
        
        if not self.tracks_data and not self.stations_data:
            print("❌ No railway data found in Overpass file")
            return False
        
        # Create output files
        success = True
        
        # Generate tracks GeoJSON
        if self.tracks_data:
            optimized_coords = self.optimize_track_segments()
            tracks_geojson = self.create_tracks_geojson(optimized_coords)
            success &= self.save_geojson(tracks_geojson, os.path.join(output_dir, "bangalore_mysore_tracks.geojson"))
        
        # Generate stations GeoJSON
        if self.stations_data:
            stations_geojson = self.create_stations_geojson()
            success &= self.save_geojson(stations_geojson, os.path.join(output_dir, "bangalore_mysore_stations.geojson"))
        
        if success:
            print("\n🎉 Conversion completed successfully!")
            print("📁 Generated files:")
            if self.tracks_data:
                print("   - bangalore_mysore_tracks.geojson")
            if self.stations_data:
                print("   - bangalore_mysore_stations.geojson")
            print("\n💡 You can now use these files with your train simulation!")
        
        return success

def main():
    parser = argparse.ArgumentParser(description="Convert Overpass railway data to GeoJSON for train simulation")
    parser.add_argument("input_file", help="Path to Overpass JSON file")
    parser.add_argument("-o", "--output", default=".", help="Output directory (default: current directory)")
    
    args = parser.parse_args()
    
    converter = OverpassToGeoJSONConverter()
    success = converter.convert(args.input_file, args.output)
    
    if not success:
        exit(1)

if __name__ == "__main__":
    main()

