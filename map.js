// map.js - FINAL, COMPLETE, ERROR-FREE VERSION
document.addEventListener('DOMContentLoaded', function() {
    
    // --- 1. SETUP MAP ---
    var astuCenter = [8.5644743, 39.29208];
    var map = L.map('map').setView(astuCenter, 16);

    // Satellite Imagery Layer
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: 'Tiles © Esri — Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, swisstopo, and the GIS User Community'
    }).addTo(map);

    // Custom Red Icon for Destination 
    var destinationIcon = L.icon({
        iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    // --- 2. DATA (ASTU BUILDINGS & GATES) ---
    var astuBuildings = [
        { name: "ICT-CENTER", lat: 8.561437, lon: 39.288782, desc: "Main Classrooms" },
        { name: "CSE-DEPARTMENT", lat: 8.564117, lon: 39.289433, desc: "DEPARTMENT OFFICE" },
        { name: "REGESTRAL", lat: 8.561266, lon: 39.290296, desc: "MAIN BUILDING" },
        { name: "FEMALE STUDENT LIBRARY", lat: 8.563322, lon: 39.291925, desc: "STUDENT LIBRARY" },
        { name: "ENGINEERING AND CENTRAL LIBRARY", lat: 8.561396, lon: 39.291422, desc: "Student LIBRARY" },
        { name: "GEDA INTERANCE", lat: 8.557133, lon: 39.291128, desc: "MAIN GATE" },
        { name: "DIYASBORA INTERANCE", lat: 8.559117, lon: 39.285721, desc: "MAIN GATE" },
        { name: "KERYO INTERANCE", lat: 8.562340, lon: 39.284928, desc: "MAIN GATE" },
    ];

    var astuGates = [
        { name: "Gate 1 (GEDA INTERANCE)", lat: 8.557133, lon: 39.291128 }, 
        { name: "Gate 2 (DIYASBORA INTERANCE)", lat: 8.559117, lon: 39.285721}, 
        { name: "Gate 3 (KERYO INTERANCE)", lat: 8.562340, lon: 39.284928 }, 
    ];


    // --- 3. MARKERS & SEARCH LAYER ---
    var markersLayer = new L.FeatureGroup();

    astuBuildings.forEach(function(building) {
        var marker = L.marker([building.lat, building.lon], {
            name: building.name 
        }).bindPopup("<b>" + building.name + "</b><br>" + building.desc);
        
        markersLayer.addLayer(marker);
    });

    map.addLayer(markersLayer);

    // --- 4. VARIABLES TO STORE NAVIGATION STATE ---
    var userLat = null;
    var userLon = null;
    var targetLat = null;
    var targetLon = null;
    var watchId = null; 
    var routeControl = null; 
    var deviceHeading = 0; 
    var firstLocationFix = false; 
    var routeUpdateTimeout; 


    // --- 5. SEARCH CONTROL ---
var searchControl = new L.Control.Search({
    layer: markersLayer,
    propertyName: 'name',
    position: 'topleft',
    // Set a very high default zoom for the search result
    zoom: 16, 
    marker: false,
    moveToLocation: function(latlng, title, map) {
        
        // CRITICAL CHECK: Ensure we received valid coordinates
        if (!latlng || typeof latlng.lat !== 'number' || typeof latlng.lng !== 'number') {
            console.error("Search failed to return valid coordinates.");
            alert("Error: Invalid location selected. Please try a different search term.");
            return; // Abort if coordinates are bad
        }
        
        // Find the marker object so we can open the popup for visual feedback
        var selectedMarker = markersLayer.getLayers().find(
            m => m.options.name === title
        );
        
        // 1. Zoom and fly to the location
        map.flyTo(latlng, 16); 

        // 2. Open the popup for immediate visual confirmation
        if (selectedMarker) {
            selectedMarker.openPopup();
        }

        // Set the global target variables
        targetLat = latlng.lat;
        targetLon = latlng.lng; // Ensure this is latlng.lng, not just latlng.lon

        // Check if navigation can proceed
        if (targetLat !== null) {
            startNavigation();
            document.getElementById('nav-panel').style.display = 'block';
        }
    }
});
map.addControl(searchControl);
// --- 5. SEARCH CONTROL ---
// ...
    //moveToLocation: function(latlng, title, map) {
        // ... (existing code to set targetLat/targetLon)
        
        // **CRITICAL CHANGE: Remove the direct call to startNavigation()**
        // startNavigation(); 
        
        //document.getElementById('nav-panel').style.display = 'block';

        // NEW: Call a function that attempts to start the route
       // tryRouteStart(); 
    //}
//});
//map.addControl(searchControl);

    // --- 6. USER LOCATION TRACKING ---
    // User marker initialization with rotation property
    var userMarker = L.marker([0, 0], { 
        icon: L.divIcon({className: 'user-icon'}),
        rotationAngle: 0, // CRITICAL: This property activates the rotation plugin
        interactive: false
    }).addTo(map).bindPopup("Your Location");

    if (navigator.geolocation) {
        watchId = navigator.geolocation.watchPosition(function(position) {
            // Success function
            if (position.coords) { 
                userLat = position.coords.latitude;
                userLon = position.coords.longitude;
                var accuracy = position.coords.accuracy;
                
                if (!firstLocationFix) {
                    map.flyTo([userLat, userLon], 18);
                    firstLocationFix = true;
                }
                
                // FIXED: Now inside DOMContentLoaded, so element should exist
                document.getElementById('bearing-display').innerHTML = `GPS Acc: ${accuracy.toFixed(1)} m | Heading: ${deviceHeading.toFixed(0)}°`;

                userMarker.setLatLng([userLat, userLon]);
                
                if(targetLat != null) {
                    updateRouteWaypoints(); 
                    updateNavigation();
                }
            }

        }, function(error) {
            // CRITICAL GPS ERROR DIAGNOSTIC BLOCK
            console.error("GPS Error Code:", error.code, "Message:", error.message); 
            
            if (error.code == error.PERMISSION_DENIED) {
                alert("CRITICAL GPS ERROR: Location permission denied. Please allow it in Edge settings.");
            } else if (error.code == error.POSITION_UNAVAILABLE) {
                alert("GPS ERROR: Location unavailable. Move to an open area (e.g., near a window).");
            } else if (error.code == error.TIMEOUT) {
                alert("GPS ERROR: Took too long to get location. Signal is very weak.");
            } else {
                alert("Unknown GPS Error: " + error.message);
            }
        }, {
            enableHighAccuracy: true,
            maximumAge: 5000,
            timeout: 15000 
        });
    }


    // --- 7. DEVICE ORIENTATION (COMPASS) TRACKING ---
    if (window.DeviceOrientationEvent) {
        window.addEventListener('deviceorientation', function(event) {
            var heading = event.alpha; 
            if (event.webkitCompassHeading) {
                heading = event.webkitCompassHeading; 
            }
            
            deviceHeading = heading;
            
            if(targetLat != null) {
                updateNavigation();
            }
            // FIX: setRotationAngle now works because the rotation plugin is included 
            // and the marker was initialized with rotationAngle: 0
            userMarker.setRotationAngle(360 - deviceHeading); 
        }, false);
    }


    // --- 8. ROUTING & NAVIGATION LOGIC ---

    function startNavigation() {
        if (routeControl) {
            map.removeControl(routeControl);
        }
        
        let finalStartLat;
        let finalStartLon;
        
        // Check if GPS has a stable fix
        if (userLat === null || (userLat === 0 && userLon === 0) || !firstLocationFix) { 
            // Fallback Coordinates (Adama Center)
            finalStartLat = 8.557133; 
            finalStartLon = 39.291128; 
            
            console.warn("GPS failed or not yet stable. Starting route from a neutral point for debugging.");
            alert("GPS location is not stable. Starting route from a neutral point near Adama for demonstration. Check permissions!");
            
            // Check if target is set, if not, stop.
            if (targetLat === null || targetLon === null) {
                console.error("Target coordinates missing, aborting navigation start.");
                resetNavigation();
                return;
            }
        } else {
            // Use actual GPS location
            finalStartLat = userLat;
            finalStartLon = userLon;
            
            // GEOFENCE CHECK (Commented out)
        }

        console.log(`LOG: Attempting route from [${finalStartLat.toFixed(6)}, ${finalStartLon.toFixed(6)}] to [${targetLat.toFixed(6)}, ${targetLon.toFixed(6)}]`);
        
        // 2. Create new routing control
        routeControl = L.Routing.control({
            waypoints: [
                L.latLng(finalStartLat, finalStartLon), 
                L.latLng(targetLat, targetLon)  
            ],
            router: L.Routing.osrmv1({
                // FIXED: Using a more stable routing service endpoint for foot/pedestrian traffic
                serviceUrl: 'https://routing.openstreetmap.de/routed-foot/route/v1' 
            }),
            lineOptions: {
                styles: [{ color: '#FF0000', opacity: 0.8, weight: 6 }] 
            },
            createMarker: function(i, wp) { 
                if (i === 1) { // Destination marker
                    
                    if (!wp.latLng) {
                        console.error("Waypoint latitude/longitude is missing. Skipping marker creation.");
                        return null;
                    }

                    // CRITICAL FIX: Compare coordinates using toFixed(6) to avoid floating point mismatch errors
                    const destName = astuBuildings.find(b => 
                        b.lat.toFixed(6) === wp.latLng.lat.toFixed(6) && 
                        b.lon.toFixed(6) === wp.latLng.lng.toFixed(6)
                    )?.name || "Destination";
                    
                    return L.marker(wp.latLng, { icon: destinationIcon, title: destName }).bindPopup("Destination: " + destName);
                }
                return null; 
            }, 
            show: false, 
            routeWhileDragging: true 
        }).addTo(map);

        // --- NEW FUNCTION: GPS Guarded Route Start ---
function tryRouteStart() {
    
    // Check if user location is stable (i.e., NOT the fallback condition)
    if (userLat !== null && userLat !== 0 && firstLocationFix === true) {
        
        console.log("LOG: GPS fix acquired. Starting route from actual location.");
        startNavigation();
        
    } else {
        
        document.getElementById('distance-display').innerHTML = "Waiting for GPS Lock...";
        document.getElementById('bearing-display').innerHTML = "Ensure Location Permission is allowed.";
        
        // **CRITICAL DELAY: Wait 5 seconds before making the fallback decision**
        setTimeout(() => { 
            // Check again after 5 seconds (was 3s before)
            if (userLat !== null && userLat !== 0) {
                 // Success: GPS locked in the meantime
                 console.log("LOG: GPS locked during timeout. Starting route.");
                 startNavigation(); 
            } else {
                 // Failure: Still no lock, use the REGESTRAL fallback.
                 console.warn("LOG: GPS lock failed after 5 seconds. Using REGESTRAL fallback.");
                 startNavigation(); // This calls the function using the fallback numbers
            }
        }, 5000); // 5 seconds (5000 ms)
    }
}
// --- END NEW FUNCTION ---

        // Listen for routes found 
        routeControl.on('routesfound', function(e) {
            console.log("LOG: Route Found Successfully!");

            var route = e.routes[0];
            var totalDistance = route.summary.totalDistance;
            
            document.getElementById('distance-display').innerHTML = (totalDistance / 1000).toFixed(2) + " km total distance";
            
            var walkingTimeMinutes = Math.round(totalDistance / (4000 / 60)); 
            document.getElementById('bearing-display').innerHTML += ` | Est. Walk: ${walkingTimeMinutes} min`;
            
            updateNavigation();
        });
        
        // Listen for routing errors 
        routeControl.on('routingerror', function(e) {
            console.error("CRITICAL LOG: Routing Error:", e.error.message);
            alert(`ROUTE FAILED: Could not calculate route. This may be due to an inaccessible location or a server issue. Error: ${e.error.message}`);
            resetNavigation();
        });
    }

    // Throttling route waypoint updates for performance
    function updateRouteWaypoints() {
        clearTimeout(routeUpdateTimeout);
        routeUpdateTimeout = setTimeout(() => {
            if (routeControl && userLat !== null && userLon !== null) {
                routeControl.setWaypoints([
                    L.latLng(userLat, userLon),
                    L.latLng(targetLat, targetLon)
                ]);
                document.getElementById('arrow-display').style.color = '#ff8800'; 
                setTimeout(() => {
                    document.getElementById('arrow-display').style.color = '#007bff';
                }, 500);
            }
        }, 3000); 
    }


    // --- 9. ARROW ROTATION LOGIC ---

    function updateNavigation() {
        if (userLat && targetLat) {
            var bearing = getBearing(userLat, userLon, targetLat, targetLon);
            var relativeAngle = bearing - deviceHeading;
            
            relativeAngle = (relativeAngle + 360) % 360; 
            if (relativeAngle > 180) {
                relativeAngle -= 360; 
            }
            
            document.getElementById('arrow-display').style.transform = `rotate(${relativeAngle}deg)`;
        }
    }


    // --- 10. RESET FUNCTIONALITY ---

    function resetNavigation() {
        targetLat = null;
        targetLon = null;
        document.getElementById('nav-panel').style.display = 'none';

        if (routeControl) {
            map.removeControl(routeControl);
            routeControl = null;
        }
        
        document.getElementById('distance-display').innerHTML = "Calculating...";
        document.getElementById('bearing-display').innerHTML = "Waiting for GPS...";
        document.getElementById('arrow-display').style.transform = `rotate(0deg)`;
        document.getElementById('arrow-display').style.color = '#007bff';
        
        clearTimeout(routeUpdateTimeout); 
        // In map.js, inside the resetNavigation function:

//function resetNavigation() {
    // ... (existing code: targetLat = null, map.removeControl(routeControl), etc.)

    // **NEW FIX: Re-add the destination marker to the static layer**
    //if (targetLat !== null) {
        // restoredMarker = L.marker([targetLat, targetLon], {
            //name: astuBuildings.find(b => b.lat === targetLat && b.lon === targetLon)?.name || "Destination"
        //}).bindPopup("<b>Restored Marker</b>"); 
        
        // Add it back to the markersLayer if it's not already there
        //if (!markersLayer.hasLayer(restoredMarker)) {
             //markersLayer.addLayer(restoredMarker);
        //}
    //}
    
    //targetLat = null; // IMPORTANT: Reset target after using the coords
    //targetLon = null; 
    
    // ... (rest of the reset function)
//}
    }

    document.getElementById('stop-nav-button').addEventListener('click', resetNavigation);


    // --- 11. HELPER MATH FUNCTIONS ---

    function isCloseToGate(userLat, userLon) {
        var PROXIMITY_THRESHOLD_METERS = 100;

        for (var i = 0; i < astuGates.length; i++) {
            var gate = astuGates[i];
            
            var distance = getDistanceFromLatLonInMeters(
                userLat, 
                userLon, 
                gate.lat, 
                gate.lon
            );

            if (distance <= PROXIMITY_THRESHOLD_METERS) {
                console.log(`LOG: Geofence Passed. Closest gate: ${gate.name} at ${distance.toFixed(1)}m`);
                return true;
            }
        }
        return false;
    }

    // Haversine Formula 
    function getDistanceFromLatLonInMeters(lat1, lon1, lat2, lon2) {
        var R = 6371000; 
        var dLat = deg2rad(lat2 - lat1);
        var dLon = deg2rad(lon2 - lon1);
        var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
        var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    // Bearing Formula 
    function getBearing(startLat, startLng, destLat, destLng) {
        startLat = deg2rad(startLat);
        startLng = deg2rad(startLng);
        destLat = deg2rad(destLat);
        destLng = deg2rad(destLng);

        y = Math.sin(destLng - startLng) * Math.cos(destLat);
        x = Math.cos(startLat) * Math.sin(destLat) -
            Math.sin(startLat) * Math.cos(destLat) * Math.cos(destLng - startLng);
        brng = Math.atan2(y, x);
        brng = brng * 180 / Math.PI;
        return (brng + 360) % 360;
    }

    // Helper: Convert Degrees to Radians
    function deg2rad(deg) {
        return deg * (Math.PI / 180);
    }

}); // Close the DOMContentLoaded listener