import { NavigationContainer } from "@react-navigation/native"
import { createNativeStackNavigator } from "@react-navigation/native-stack"
import HomeScreen from "../screens/HomeScreen"
import DodajKnjiguScreen from "../screens/DodajKnjiguScreen";
import DetaljiKnjigeScreen from "../screens/DetaljiKnjigeScreen";
import IzmeniKnjiguScreen from "../screens/IzmeniKnjiguScreen";

const Stack = createNativeStackNavigator();

export default function StackNavigator() {
    return (
        <NavigationContainer>
            <Stack.Navigator>
                <Stack.Screen name="Home" component={HomeScreen} options={{title: 'Lista knjiga'}} />
                <Stack.Screen name="DodajKnjigu" component={DodajKnjiguScreen} options={{title: "Dodaj novu knjigu"}} />
                <Stack.Screen name="DetaljiKnjige" component={DetaljiKnjigeScreen}
                options={{title: "Detalji knjige"}} />
                <Stack.Screen name="IzmeniKnjigu" component={IzmeniKnjiguScreen}
                options={{title: "Izmeni knjigu"}} />
                {/* Dodacu ostale ekrane kasnije */}
            </Stack.Navigator>
        </NavigationContainer>
    )
}