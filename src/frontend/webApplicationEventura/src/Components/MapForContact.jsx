import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import markerIconPng from "leaflet/dist/images/marker-icon.png"
import markerShadowPng from "leaflet/dist/images/marker-shadow.png"

export default function MapForContact() {
    const position = [44.0175, 20.9072]

    const customIcon = new L.icon ({
        iconUrl: markerIconPng,
        shadowUrl: markerShadowPng,
        iconSize: [25, 41],
        iconAnchor: [12, 41],
    })

    return (
        <MapContainer 
            center={position} 
            zoom={17} 
            scrollWheelZoom={true} 
            style={{ height: "450px", width: "100%", borderRadius: "12px"}}
        >

            <TileLayer 
                attribution='&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={position} icon={customIcon}>
                <Popup>
                    Eventura d.o.o <br /> Radoja Domanovića 12, Kragujevac
                </Popup>
            </Marker>

        </MapContainer>
    )
}