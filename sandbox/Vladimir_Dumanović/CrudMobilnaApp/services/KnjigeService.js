import axios from "axios"

import { Platform } from "react-native"
// 192.168.1.17
const API_URL = Platform.OS == "web" ? "http://localhost:5000/api/knjiga" : "http://192.168.1.17:5000/api/knjiga" // ako popravim android emulator morao bih da promenim na http://10.0.2.2:5000/api/knjige

export const getKnjige = () => axios.get(API_URL).then(res => res.data)

export const dodajKnjigu = (novaKnjiga) => axios.post(API_URL, novaKnjiga)

export const obrisiKnjigu = (id) => axios.delete(`${API_URL}/${id}`)

export const izmeniKnjigu = (id, izmenjenaKnjiga) => axios.put(`${API_URL}/${id}`, izmenjenaKnjiga)