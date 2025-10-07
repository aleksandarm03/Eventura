import { useState, useEffect } from "react"
import { View, Text, FlatList, TouchableOpacity } from "react-native"
import { getKnjige } from "../services/KnjigeService"
import { useFocusEffect } from "@react-navigation/native"
import { useCallback } from "react"
import Dugme from "../components/Dugme"

export default function HomeScreen({navigation}) {
    const [knjige, setKnjige] = useState([])

    useEffect(() => {
        fetchKnjige()
    }, [])

    useFocusEffect(
        useCallback(() => {
            fetchKnjige()
        }, [])
    )

    const fetchKnjige = async () => {
        try {
            const data = await getKnjige()
            setKnjige(data.filter(knjiga => knjiga != undefined && knjiga != null))
        } catch (error) {
            console.error("Greska prilikom dohvatanja knjiga:", error)
        }
    }

    return (
        <View style={{flex: 1, padding: 16}}>
            <Dugme 
                title="Dodaj novu knjigu"
                onPress={() => navigation.navigate("DodajKnjigu")}
            />
            <FlatList 
                data={knjige}
                keyExtractor={(knjiga) => knjiga.id}
                // MORA DA PISE ITEM DOLE JER JE TO STANDARD, NE MOZE KNJIGA KAO STO SI POKUSAO JER NE RADI.
                renderItem={({ item }) => (
                    <TouchableOpacity 
                        onPress={() => navigation.navigate("DetaljiKnjige", {knjiga: item})}
                    >
                        <View style={{marginBottom: 12}}>
                            <Text style={{fontSize: 18}}>{item.naslov}</Text>
                            <Text>{item.autor} ({item.godina})</Text>
                        </View>
                    </TouchableOpacity>
                )}
            />
        </View>
    )
}