import { View, Text, StyleSheet, Alert, Platform } from "react-native";
import { obrisiKnjigu } from "../services/KnjigeService";
import Dugme from "../components/Dugme";

export default function DetaljiKnjigeScreen({ route, navigation }) {
  const { knjiga } = route.params;

  const handleBrisanje = () => {
    if(Platform.OS == "web") {
        const potvrda = window.confirm(`Da li ste sigurni da zelite da obrisete knjigu "${knjiga.naslov}"?`)
        if(potvrda) {
            obrisiAsyncFunkcija()
        }
    } else {
        Alert.alert(
            "Potvrda brisanja",
            `Da li ste sigurni da zelite da obrisete knjigu "${knjiga.naslov}"?`,
            [
                { text: "Otkazi", style: "cancel" },
                {
                    text: "Obrisi",
                    style: "destructive",
                    onPress: obrisiAsyncFunkcija,
                },
            ]
        )
    }
  }

  const obrisiAsyncFunkcija = async () => {
        try {
            await obrisiKnjigu(knjiga.id)
            Alert.alert("Knjiga je obrisana.")
            if (navigation.canGoBack()) {
                navigation.goBack()
            } else {
                navigation.navigate("Home")
            }
        } catch (error) {
            Alert.alert("Greska", "Nije moguce obrisati knjigu.")
            console.error(error)
        }
    }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{knjiga.naslov}</Text>
      <Text style={styles.author}>Autor: {knjiga.autor}</Text>
      <Text>Godina izdavanja: {knjiga.godina}</Text>
      
      <Dugme title="Obrisi knjigu" color="red" onPress={handleBrisanje} />
      <Dugme title="Izmeni knjigu" onPress={() => navigation.navigate("IzmeniKnjigu", { knjiga })} />

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 8 },
  author: { fontSize: 18, marginBottom: 4 },
});