// A tiny Leaflet page using free OpenStreetMap tiles (no API key).
// The host calls window.update({markers, route, follow}) to redraw.
export const MAP_HTML = `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
html,body,#map{height:100%;margin:0;background:#eef2ec}
.pin{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:17px;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.25);font-size:17px}
.leaflet-control-attribution{font-size:9px}
</style></head><body><div id="map"></div><script>
var map = L.map('map',{zoomControl:false}).setView([12.93,77.62],13);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
var layer = L.layerGroup().addTo(map), fitted = false, lastKey = '';
function icon(m){return L.divIcon({className:'',iconSize:[34,34],iconAnchor:[17,17],html:'<div class="pin" style="background:'+(m.color||'#1B8A5A')+'">'+(m.emoji||'')+'</div>'});}
window.update = function(d){
  layer.clearLayers();
  var pts = [];
  if (d.route && d.route.length) { L.polyline(d.route,{color:'#1B8A5A',weight:5,opacity:.85}).addTo(layer); }
  (d.markers||[]).forEach(function(m){ L.marker([m.lat,m.lng],{icon:icon(m)}).bindTooltip(m.label||'').addTo(layer); pts.push([m.lat,m.lng]); });
  var key = (d.fitKey||'') + pts.length;
  if (pts.length && (!fitted || key !== lastKey)) { map.fitBounds(L.latLngBounds(pts).pad(0.35),{maxZoom:16}); fitted = true; lastKey = key; }
};
if (window.__pending) window.update(window.__pending);
</script></body></html>`;
