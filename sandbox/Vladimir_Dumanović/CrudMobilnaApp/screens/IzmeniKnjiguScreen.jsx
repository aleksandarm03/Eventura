import { useState } from "react";
import { View, Text, TextInput, Alert, StyleSheet } from "react-native"
import { izmeniKnjigu } from "../services/KnjigeService"
import Dugme from "../components/Dugme";

export default function IzmeniKnjiguScreen({ route, navigation }) {
    const { knjiga } = route.params

    const [naslov, setNaslov] = useState(knjiga.naslov)
    const [autor, setAutor] = useState(knjiga.autor)
    const [godina, setGodina] = useState(knjiga.godina.toString()) // mozda treba knjiga.godina.toString()

    const handleIzmena = async () => {
        if(!naslov || !autor || !godina) {
            Alert.alert("Greska", "Molimo popunite sva polja.")
            return
        }

        try {
            await izmeniKnjigu(knjiga.id, {
                naslov,
                autor,
                godina: parseInt(godina),
            })
            Alert.alert("Knjiga uspesno izmenjena.")
            navigation.navigate("Home")
        } catch (error) {
            Alert.alert("Greska", "Doslo je do problema prilikom izmene knjige.")
            console.error(error)
        }
    }

    return (
        <View style={styles.container}>
            <Text style={styles.label}>Naslov:</Text>
            <TextInput 
                style={styles.input}
                value={naslov}
                onChangeText={setNaslov}
                placeholder="Unesite naslov knjige"
            />

            <Text style={styles.label}>Autor:</Text>
            <TextInput 
                style={styles.input}
                value={autor}
                onChangeText={setAutor}
                placeholder="Unesite autora knjige"
            />

            <Text style={styles.label}>Godina izdavanja:</Text>
            <TextInput 
                style={styles.input}
                value={godina}
                onChangeText={setGodina}
                placeholder="Unesite godinu izdavanja knjige"
                keyboardType="numeric"
            />

            <Dugme title="Sacuvaj izmene" onPress={handleIzmena} />
        </View>
    )
}

const styles = StyleSheet.create({
    container: {flex: 1, padding: 16},
    label: {fontSize: 16, marginTop: 12},
    input: {
        borderWidth: 1,
        borderColor: "#ccc",
        padding: 8,
        marginTop: 4,
        borderRadius: 4,
    },
})